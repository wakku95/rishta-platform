<?php

namespace App\Services\Moderation;

/**
 * Smart Contact Info & Bypass Detector for Proposal Q&A Messages.
 * Catches Pakistani/international phone numbers, spaced digits, Urdu numerals,
 * spelled-out English/Roman-Urdu digits (e.g. "zero three one three", "sifar teen ek"),
 * emails, and social handle bypass attempts so flagged messages route to Admin Review.
 */
class ContactInfoDetector
{
    /**
     * Inspect a message and determine if it contains potential contact/phone/social info.
     *
     * @return array{flagged: bool, reasons: array<string>, reason_summary: ?string}
     */
    public static function inspect(string $text): array
    {
        $reasons = [];

        // 1. Convert Urdu / Persian / Arabic-Indic numerals to ASCII digits
        $normalized = strtr($text, [
            '۰' => '0', '۱' => '1', '۲' => '2', '۳' => '3', '۴' => '4',
            '۵' => '5', '۶' => '6', '۷' => '7', '۸' => '8', '۹' => '9',
            '٠' => '0', '١' => '1', '٢' => '2', '٣' => '3', '٤' => '4',
            '٥' => '5', '٦' => '6', '٧' => '7', '٨' => '8', '٩' => '9',
        ]);

        $lower = mb_strtolower($normalized, 'UTF-8');

        // 2. Pakistani mobile prefix patterns even with separators (e.g. 0313, 0 3 0 3, 0.3.1.2, +92 3xx, 923)
        if (preg_match('/(?:\+|00)?\s*9\s*2\s*[-._*\/\s]*3\s*[-._*\/\s]*\d/u', $normalized)
            || preg_match('/(?<!\d)0\s*[-._*\/\s]*3\s*[-._*\/\s]*\d\s*[-._*\/\s]*\d(?!\d)/u', $normalized)
            || preg_match('/(?<!\d)03\d{2}/u', $normalized)
        ) {
            $reasons[] = 'Mobile code pattern (03xx / +92)';
        }

        // 3. Any sequence of 5+ digits (even separated by spaces/dashes/dots/slashes/brackets)
        // Allows normal 4-digit numbers like birth year 1998 or salary 8000? Wait: 5+ consecutive digits catches phone numbers & parts.
        if (preg_match('/(?:\d[\s\-._*\/()]*){5,}/u', $normalized)) {
            $reasons[] = '5+ digits detected';
        }

        // 4. Total digit count >= 7 scattered anywhere in one short message (e.g. "my code is 03 13 and then 456 78")
        $allDigits = preg_replace('/\D+/', '', $normalized) ?? '';
        if (strlen($allDigits) >= 7) {
            $reasons[] = 'Multiple digits (' . strlen($allDigits) . ') detected';
        }

        // 5. Spelled-out English number words (3+ occurrences in a message, e.g. "zero three one three", "o three double zero")
        $englishNumberWords = [
            'zero', 'oh', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
            'double', 'triple',
        ];
        preg_match_all('/\b(' . implode('|', $englishNumberWords) . ')\b/i', $lower, $enMatches);
        if (count($enMatches[0]) >= 3) {
            $reasons[] = 'Spelled-out English digits (' . implode(' ', array_slice($enMatches[0], 0, 4)) . ')';
        }

        // 6. Spelled-out Roman Urdu / Urdu number words (3+ occurrences, e.g. "sifar teen ek", "sifr teen do")
        $urduNumberWords = [
            'sifar', 'sifr', 'syfar', 'zero',
            'ek', 'aik', 'ik', 'do', 'doo', 'teen', 'tin', 'char', 'chaar',
            'panch', 'paanch', 'chay', 'chhe', 'che', 'chhay', 'saat', 'sat',
            'aath', 'ath', 'nau', 'noo', 'now',
            'صفر', 'ایک', 'دو', 'تین', 'چار', 'پانچ', 'چھ', 'سات', 'آٹھ', 'نو',
        ];
        preg_match_all('/(?<!\p{L})(' . implode('|', $urduNumberWords) . ')(?!\p{L})/iu', $lower, $urMatches);
        // Ignore lone "do" / "now" unless 3+ matches exist
        if (count($urMatches[0]) >= 3) {
            $reasons[] = 'Spelled-out Urdu/Roman digits (' . implode(' ', array_slice($urMatches[0], 0, 4)) . ')';
        }

        // 7. Email, URLs, or social media handles / contact bypass phrases
        if (preg_match('/@|\b(gmail|yahoo|hotmail|outlook|icloud|protonmail|dot\s*com|\.com|\.pk|\.net)\b/i', $lower)) {
            $reasons[] = 'Email or web domain detected';
        }

        if (preg_match('/\b(whatsapp|watsapp|whtsapp|whatsap|whats\s*app|wa\.me|insta|instagram|facebook|fb\.com|fb\s+id|snapchat|snap\s+id|tiktok|telegram|imo|viber|messenger)\b/i', $lower)) {
            $reasons[] = 'Social app / handle keyword detected';
        }

        if (preg_match('/\b(call\s+me|text\s+me|dm\s+me|inbox\s+me|contact\s+me\s+on|mera\s+number|apna\s+number|phone\s+number|mobile\s+number|whatsapp\s+number|rabta\s+number|num\s+le\s+len|no\s+de\s+den)\b/i', $lower)) {
            $reasons[] = 'Direct contact solicitation phrase detected';
        }

        $reasons = array_values(array_unique($reasons));

        return [
            'flagged' => count($reasons) > 0,
            'reasons' => $reasons,
            'reason_summary' => count($reasons) > 0 ? implode('; ', $reasons) : null,
        ];
    }
}
