<?php

namespace App\Services\Media;

use App\Models\RishtaRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Throwable;

class ProposalPhotoOptimizer
{
    /**
     * Optimize and store a newly uploaded proposal photo (max 1080px, ~120-200KB progressive JPEG).
     * Falls back safely to raw file storage if neither GD nor Imagick is enabled on PHP.
     */
    public static function storeOptimizedUploadedPhoto(
        UploadedFile $file,
        string $directory,
        string $baseFilenameWithoutExt,
        ?string $previousPath = null,
        int $maxDim = 1080,
        int $quality = 82
    ): string {
        $realPath = $file->getRealPath();
        $rawBytes = ($realPath && is_readable($realPath)) ? @file_get_contents($realPath) : null;

        $optimized = $rawBytes
            ? self::optimizeImageBytes($rawBytes, $realPath ?: null, $maxDim, $quality)
            : null;

        if ($optimized !== null) {
            $targetPath = trim($directory, '/') . '/' . $baseFilenameWithoutExt . '.jpg';
            Storage::disk('local')->put($targetPath, $optimized);
            self::deleteOldPhotoSafely($previousPath, $targetPath);
            return $targetPath;
        }

        $ext = strtolower($file->getClientOriginalExtension() ?: 'jpg');
        $filename = $baseFilenameWithoutExt . '.' . $ext;
        $storedPath = $file->storeAs(trim($directory, '/'), $filename, 'local');
        self::deleteOldPhotoSafely($previousPath, $storedPath);

        return $storedPath;
    }

    /**
     * Read an existing proposal photo from disk, and if it is an unoptimized heavy file (> 320 KB),
     * optimize it on the fly and persist the shrunk copy back to disk so future loads are instant.
     *
     * @param  array<int, string>  $fallbacks
     * @return array{bytes: string, mime: string, path: string}|null
     */
    public static function resolveAndOptimizeExistingPhoto(
        RishtaRequest $rishtaRequest,
        string $columnName,
        string $photoPath,
        array $fallbacks = [],
        int $maxDim = 1080,
        int $quality = 82
    ): ?array {
        $bytes = null;
        $mime = 'image/jpeg';
        $resolvedFilePath = null;
        $onLocalDisk = false;

        if (Storage::disk('local')->exists($photoPath)) {
            $bytes = Storage::disk('local')->get($photoPath);
            $mime = Storage::disk('local')->mimeType($photoPath) ?: 'image/jpeg';
            $resolvedFilePath = Storage::disk('local')->path($photoPath);
            $onLocalDisk = true;
        } else {
            foreach ($fallbacks as $fallback) {
                if (is_string($fallback) && file_exists($fallback)) {
                    $bytes = @file_get_contents($fallback);
                    $mime = @mime_content_type($fallback) ?: 'image/jpeg';
                    $resolvedFilePath = $fallback;
                    break;
                }
            }
        }

        if (!$bytes) {
            return null;
        }

        // If already compact (<= 320 KB), return directly with zero re-encoding overhead
        if (strlen($bytes) <= 320 * 1024) {
            return [
                'bytes' => $bytes,
                'mime' => $mime,
                'path' => $photoPath,
            ];
        }

        $optimized = self::optimizeImageBytes($bytes, $resolvedFilePath, $maxDim, $quality);

        if ($optimized === null || strlen($optimized) >= strlen($bytes)) {
            return [
                'bytes' => $bytes,
                'mime' => $mime,
                'path' => $photoPath,
            ];
        }

        // Persist the shrunk JPEG copy once so subsequent views take 0ms CPU and minimal disk space
        $newPath = preg_replace('/\.[a-zA-Z0-9]+$/', '', $photoPath) . '.jpg';
        try {
            Storage::disk('local')->put($newPath, $optimized);

            if ($newPath !== $photoPath && in_array($columnName, ['sender_photo_path', 'receiver_photo_path'], true)) {
                $rishtaRequest->forceFill([$columnName => $newPath])->saveQuietly();
                if ($onLocalDisk) {
                    self::deleteOldPhotoSafely($photoPath, $newPath);
                }
            }
        } catch (Throwable) {
            // Even if disk write fails, still serve the optimized bytes in-memory immediately
        }

        return [
            'bytes' => $optimized,
            'mime' => 'image/jpeg',
            'path' => $newPath,
        ];
    }

    /**
     * Resize & compress image bytes to crisp progressive JPEG using GD or Imagick.
     * Returns null if neither extension is available or decoding fails.
     */
    public static function optimizeImageBytes(
        string $rawBytes,
        ?string $exifSourceFile = null,
        int $maxDim = 1080,
        int $quality = 82
    ): ?string {
        $orientation = self::readExifOrientation($rawBytes, $exifSourceFile);

        if (function_exists('imagecreatefromstring') && function_exists('imagejpeg')) {
            return self::optimizeWithGd($rawBytes, $orientation, $maxDim, $quality);
        }

        if (extension_loaded('imagick') && class_exists(\Imagick::class)) {
            return self::optimizeWithImagick($rawBytes, $maxDim, $quality);
        }

        return null;
    }

    private static function optimizeWithGd(
        string $rawBytes,
        int $orientation,
        int $maxDim,
        int $quality
    ): ?string {
        $src = @imagecreatefromstring($rawBytes);
        if (!$src) {
            return null;
        }

        try {
            // Correct EXIF camera orientation before scaling so portrait selfies never rotate sideways
            if (in_array($orientation, [3, 6, 8], true) && function_exists('imagerotate')) {
                $angle = match ($orientation) {
                    3 => 180,
                    6 => -90,
                    8 => 90,
                    default => 0,
                };
                if ($angle !== 0) {
                    $rotated = @imagerotate($src, $angle, 0);
                    if ($rotated) {
                        imagedestroy($src);
                        $src = $rotated;
                    }
                }
            }

            $srcW = imagesx($src);
            $srcH = imagesy($src);
            if ($srcW <= 0 || $srcH <= 0) {
                imagedestroy($src);
                return null;
            }

            $dstW = $srcW;
            $dstH = $srcH;
            if ($srcW > $maxDim || $srcH > $maxDim) {
                if ($srcW >= $srcH) {
                    $dstW = $maxDim;
                    $dstH = max(1, (int) round(($srcH / $srcW) * $maxDim));
                } else {
                    $dstH = $maxDim;
                    $dstW = max(1, (int) round(($srcW / $srcH) * $maxDim));
                }
            }

            $dst = imagecreatetruecolor($dstW, $dstH);
            if (!$dst) {
                imagedestroy($src);
                return null;
            }

            // Fill solid white canvas so transparent PNG/WebP backgrounds don't turn black in JPEG
            $white = imagecolorallocate($dst, 255, 255, 255);
            imagefilledrectangle($dst, 0, 0, $dstW, $dstH, $white);
            imagecopyresampled($dst, $src, 0, 0, 0, 0, $dstW, $dstH, $srcW, $srcH);

            if (function_exists('imageinterlace')) {
                @imageinterlace($dst, true);
            }

            ob_start();
            $ok = imagejpeg($dst, null, max(50, min(95, $quality)));
            $jpeg = ob_get_clean();

            imagedestroy($dst);
            imagedestroy($src);

            return ($ok && is_string($jpeg) && strlen($jpeg) > 0) ? $jpeg : null;
        } catch (Throwable) {
            if (is_resource($src) || $src instanceof \GdImage) {
                @imagedestroy($src);
            }
            return null;
        }
    }

    private static function optimizeWithImagick(string $rawBytes, int $maxDim, int $quality): ?string
    {
        try {
            $imagick = new \Imagick();
            $imagick->readImageBlob($rawBytes);

            if (method_exists($imagick, 'autoOrient')) {
                $imagick->autoOrient();
            }

            $w = $imagick->getImageWidth();
            $h = $imagick->getImageHeight();
            if ($w > $maxDim || $h > $maxDim) {
                $imagick->thumbnailImage($maxDim, $maxDim, true, true);
            }

            $imagick->setImageBackgroundColor('white');
            $imagick->setImageAlphaChannel(\Imagick::ALPHACHANNEL_REMOVE);
            $imagick->stripImage();
            $imagick->setImageFormat('jpeg');
            $imagick->setImageCompression(\Imagick::COMPRESSION_JPEG);
            $imagick->setImageCompressionQuality(max(50, min(95, $quality)));
            $imagick->setInterlaceScheme(\Imagick::INTERLACE_PLANE);

            $blob = $imagick->getImageBlob();
            $imagick->clear();
            $imagick->destroy();

            return (is_string($blob) && strlen($blob) > 0) ? $blob : null;
        } catch (Throwable) {
            return null;
        }
    }

    private static function readExifOrientation(string $rawBytes, ?string $filePath = null): int
    {
        if (!function_exists('exif_read_data')) {
            return 1;
        }

        try {
            if ($filePath && is_readable($filePath)) {
                $exif = @exif_read_data($filePath);
                if (is_array($exif) && isset($exif['Orientation'])) {
                    return (int) $exif['Orientation'];
                }
            }

            // Fallback: read EXIF from memory stream for JPEG magic bytes (FF D8)
            if ( str_starts_with($rawBytes, "\xFF\xD8") ) {
                $stream = 'data://image/jpeg;base64,' . base64_encode(substr($rawBytes, 0, 65536));
                $exif = @exif_read_data($stream);
                if (is_array($exif) && isset($exif['Orientation'])) {
                    return (int) $exif['Orientation'];
                }
            }
        } catch (Throwable) {
            // Ignore malformed EXIF headers
        }

        return 1;
    }

    private static function deleteOldPhotoSafely(?string $oldPath, string $newPath): void
    {
        if (!$oldPath || $oldPath === $newPath) {
            return;
        }

        try {
            if (Storage::disk('local')->exists($oldPath)) {
                Storage::disk('local')->delete($oldPath);
            }
        } catch (Throwable) {
            // Ignore cleanup errors
        }
    }
}
