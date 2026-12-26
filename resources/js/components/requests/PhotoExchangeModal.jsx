import React, { useState, useEffect } from 'react';
import { Camera, Eye, Upload, ShieldCheck, AlertCircle, X, CheckCircle2, Lock, Clock, Sparkles } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import {
  uploadProposalPhoto,
  getMyProposalPhotoBlob,
  requestVerification,
} from '../../api/requests';
import SecurePhotoViewerModal from './SecurePhotoViewerModal';
import { useAuth } from '../../contexts/AuthContext';

export default function PhotoExchangeModal({ isOpen, onClose, request, onSuccess }) {
  const { user } = useAuth();

  // Photo upload states (for candidate uploading)
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);

  // My uploaded photo preview
  const [myPhotoBlobUrl, setMyPhotoBlobUrl] = useState(null);
  const [loadingMyPhoto, setLoadingMyPhoto] = useState(false);

  // Secure viewer state
  const [viewerOpen, setViewerOpen] = useState(false);
  const [requestingPhoto, setRequestingPhoto] = useState(false);
  const [decliningPhoto, setDecliningPhoto] = useState(false);

  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const handleRequestCandidatePhoto = async () => {
    setRequestingPhoto(true);
    setError(null);
    try {
      await requestVerification(request.request_code, 'photo');
      setSuccessMsg('Photo exchange requested! The candidate has been requested to share a photo.');
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to request photo from candidate.');
    } finally {
      setRequestingPhoto(false);
    }
  };

  const handleDeclinePhotoSharing = async () => {
    setDecliningPhoto(true);
    setError(null);
    try {
      const res = await requestVerification(request.request_code, 'decline_photo');
      setSuccessMsg(
        res?.message ||
          'Noted — the candidate will see that your family prefers to proceed without sharing photos.'
      );
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update photo preference.');
    } finally {
      setDecliningPhoto(false);
    }
  };

  useEffect(() => {
    if (isOpen && request?.my_photo_shared) {
      loadMyPhoto();
    }
    return () => {
      if (myPhotoBlobUrl) {
        URL.revokeObjectURL(myPhotoBlobUrl);
      }
    };
  }, [isOpen, request]);

  const loadMyPhoto = async () => {
    setLoadingMyPhoto(true);
    try {
      const blob = await getMyProposalPhotoBlob(request.request_code);
      const url = URL.createObjectURL(blob);
      setMyPhotoBlobUrl(url);
    } catch (err) {
      console.warn('Could not load own uploaded photo preview:', err);
    } finally {
      setLoadingMyPhoto(false);
    }
  };

  const compressWebPhotoFile = (sourceFile, maxDim = 1080, quality = 0.82) =>
    new Promise((resolve) => {
      try {
        if (!sourceFile || sourceFile.size <= 250 * 1024) {
          resolve(sourceFile);
          return;
        }
        const img = new window.Image();
        const objectUrl = URL.createObjectURL(sourceFile);
        img.onload = () => {
          URL.revokeObjectURL(objectUrl);
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (!w || !h) {
            resolve(sourceFile);
            return;
          }
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.max(1, Math.round((h / w) * maxDim));
              w = maxDim;
            } else {
              w = Math.max(1, Math.round((w / h) * maxDim));
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(sourceFile);
            return;
          }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          canvas.toBlob(
            (blob) => {
              if (!blob || blob.size >= sourceFile.size) {
                resolve(sourceFile);
                return;
              }
              const baseName = (sourceFile.name || 'proposal_photo').replace(/\.[a-zA-Z0-9]+$/, '');
              const optimizedFile = new File([blob], `${baseName}.jpg`, {
                type: 'image/jpeg',
                lastModified: Date.now(),
              });
              resolve(optimizedFile);
            },
            'image/jpeg',
            quality
          );
        };
        img.onerror = () => {
          URL.revokeObjectURL(objectUrl);
          resolve(sourceFile);
        };
        img.src = objectUrl;
      } catch (_) {
        resolve(sourceFile);
      }
    });

  const handleFileChange = async (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    if (!selected.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, WEBP).');
      return;
    }

    if (selected.size > 12 * 1024 * 1024) {
      setError('Photo size must be less than 12MB.');
      return;
    }

    setError(null);
    const optimized = await compressWebPhotoFile(selected, 1080, 0.82);
    if (optimized.size > 8 * 1024 * 1024) {
      setError('Photo size must be less than 8MB.');
      return;
    }
    setFile(optimized);
    setPreview(URL.createObjectURL(optimized));
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please choose a photo to upload.');
      return;
    }

    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append('photo', file);

    try {
      const res = await uploadProposalPhoto(request.request_code, formData);
      setSuccessMsg('Your photo has been uploaded and submitted for administrator quality review. Once approved, the candidate will be able to view it securely with watermark protection.');
      setFile(null);
      setPreview(null);
      if (onSuccess) {
        onSuccess(res.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload photo. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  if (!isOpen || !request) return null;

  const candidate = request.candidate_profile;
  const candidateModerationStatus = request.photo_moderation_status || 'none';
  const myModerationStatus = request.my_photo_moderation_status || 'none';

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={
          <div className="flex items-center gap-2 text-cyan-400 font-bold">
            <Camera className="w-5 h-5 text-cyan-400" />
            <span>Private Photo Exchange / باہمی تصویر کا تبادلہ</span>
          </div>
        }
        size="lg"
      >
        <div className="space-y-5">
          {/* Privacy Assurance Banner */}
          <div className="p-3 bg-gradient-to-r from-navy-900 to-navy-850 border border-cyan-500/30 rounded-xl text-xs text-cyan-200 flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Admin-Moderated &amp; Watermarked:</strong> تمام تصاویر پہلے ایڈمن سے منظور ہوتی ہیں اور دیکھنے والے کے شناختی واٹر مارک کے ساتھ بالکل مفت کھلتی ہیں۔ تصویر شیئر کرنا مکمل طور پر اختیاری (Optional) ہے۔
            </p>
          </div>

          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Section 1: Candidate's Photo Card */}
            <div className="p-4 bg-navy-950/70 border border-slate-750 rounded-2xl flex flex-col items-center justify-between text-center min-h-[260px]">
              <div className="w-full">
                <span className="text-xs font-bold text-slate-300 mb-2 block uppercase tracking-wide">
                  Candidate #{candidate?.profile_code} Photo
                </span>

                {request.candidate_photo_shared ? (
                  // Candidate has uploaded a photo
                  candidateModerationStatus === 'pending_review' ? (
                    <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300 text-xs flex flex-col items-center gap-2 my-4">
                      <Clock className="w-8 h-8 text-amber-400 animate-pulse" />
                      <span className="font-bold">Under Admin Quality Review</span>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        امیدوار نے تصویر اپلوڈ کر دی ہے اور وہ ایڈمن کے جائزے کے مرحلے میں ہے۔ ایڈمن کی منظوری کے بعد آپ اسے محفوظ واٹر مارک کے ساتھ دیکھ سکیں گے۔
                      </p>
                    </div>
                  ) : candidateModerationStatus === 'approved' ? (
                    // Admin has approved — free to view with watermark protection
                    <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs flex flex-col items-center gap-3 my-2">
                      <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                      <span className="font-bold">Verified Photo Ready to View</span>
                      <p className="text-[11px] text-slate-300">
                        تصویر ایڈمن سے تصدیق شدہ ہے۔ اپنے فون اور پروفائل واٹر مارک کے ساتھ دیکھنے کے لیے نیچے کلک کریں۔
                      </p>
                      <Button
                        variant="primary"
                        size="sm"
                        icon={Eye}
                        onClick={() => setViewerOpen(true)}
                        className="w-full sm:w-auto font-bold bg-gradient-to-r from-cyan-500 to-blue-600 shadow-md mt-1 justify-center"
                      >
                        View Photo / تصویر دیکھیں
                      </Button>
                    </div>
                  ) : (
                    // Photo was rejected by admin
                    <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex flex-col items-center gap-2 my-4">
                      <AlertCircle className="w-8 h-8 text-rose-400" />
                      <span className="font-bold">Candidate Photo Awaiting Revision</span>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        امیدوار کی اپلوڈ کردہ تصویر معیار پر پوری نہیں اتری، اور امیدوار سے واضح تصویر دوبارہ مانگی گئی ہے۔
                      </p>
                    </div>
                  )
                ) : (
                  // Candidate hasn't uploaded yet
                  request.photo_declined_by_candidate ? (
                    <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-200 text-xs flex flex-col items-center gap-2 my-4">
                      <ShieldCheck className="w-8 h-8 text-amber-400" />
                      <span className="font-bold">Family Prefers Not to Share Photos</span>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        امیدوار کی فیملی تصویر شیئر کرنے کے بجائے سوال و جواب اور باہمی رضا مندی کے بعد فون پر بات کرنے کو ترجیح دیتی ہے۔
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3 py-6 text-slate-400">
                      <Lock className="w-10 h-10 text-slate-500" />
                      <p className="text-xs max-w-[220px] text-slate-300">
                        {request.photo_requested_by_me
                          ? 'آپ تصویر مانگ چکے ہیں۔ امیدوار کے اپلوڈ کرنے کا انتظار ہے۔'
                          : 'امیدوار نے ابھی تک تصویر اپلوڈ نہیں کی۔ آپ درخواست بھیج سکتے ہیں۔'}
                      </p>
                      {!request.photo_requested_by_me && (
                        <Button
                          variant="primary"
                          size="sm"
                          icon={Camera}
                          loading={requestingPhoto}
                          onClick={handleRequestCandidatePhoto}
                          className="w-full sm:w-auto bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold mt-1 justify-center"
                        >
                          Request Photo / تصویر کی درخواست کریں
                        </Button>
                      )}
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Section 2: My Photo Upload Card */}
            <div className="p-4 bg-navy-950/70 border border-slate-750 rounded-2xl flex flex-col items-center justify-between text-center min-h-[260px]">
              <div className="w-full">
                <span className="text-xs font-bold text-slate-300 mb-2 block uppercase tracking-wide">
                  Your Uploaded Photo / آپ کی تصویر
                </span>

                {request.photo_requested_by_candidate && !request.my_photo_shared && (
                  <div className="p-2.5 bg-gradient-to-r from-magenta-500/15 to-purple-500/15 border border-magenta-500/40 rounded-xl text-xs text-magenta-300 mb-3 flex items-center gap-2 text-left">
                    <Sparkles className="w-4 h-4 text-magenta-400 shrink-0" />
                    <span className="leading-snug">امیدوار نے آپ سے تصویر اپلوڈ کرنے کی درخواست کی ہے۔</span>
                  </div>
                )}

                {request.my_photo_shared ? (
                  <div className="space-y-3 my-2">
                    {myModerationStatus === 'pending_review' ? (
                      <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300 text-xs flex flex-col items-center gap-1.5">
                        <Clock className="w-6 h-6 text-amber-400 animate-pulse" />
                        <span className="font-bold">Awaiting Admin Quality Audit</span>
                        <p className="text-[10px] text-slate-300">
                          ایڈمن کے جائزے کے بعد ہی یہ تصویر فریق ثانی کو واٹر مارک کے ساتھ دکھائی جائے گی۔
                        </p>
                      </div>
                    ) : myModerationStatus === 'approved' ? (
                      <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs flex flex-col items-center gap-1.5">
                        <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                        <span className="font-bold">Photo Approved by Admin!</span>
                        <p className="text-[10px] text-slate-300">
                          آپ کی تصویر تصدیق شدہ ہے اور فریق ثانی اسے محفوظ واٹر مارک کے ساتھ دیکھ سکتا ہے۔
                        </p>
                      </div>
                    ) : (
                      <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex flex-col items-center gap-1.5">
                        <AlertCircle className="w-6 h-6 text-rose-400" />
                        <span className="font-bold">Photo Needs Re-upload</span>
                        <p className="text-[10px] text-rose-200">
                          {request.my_photo_rejection_notes || request.photo_rejection_notes || 'Please upload a clear, direct facial photo.'}
                        </p>
                      </div>
                    )}

                    {myPhotoBlobUrl && (
                      <div className="relative group inline-block rounded-xl overflow-hidden border border-slate-700 shadow-md">
                        <img src={myPhotoBlobUrl} alt="My uploaded photo" className="w-24 h-28 object-cover rounded-xl" />
                      </div>
                    )}
                  </div>
                ) : preview ? (
                  <div className="flex flex-col items-center gap-2 my-2">
                    <img src={preview} alt="Preview" className="w-28 h-32 object-cover rounded-xl border border-slate-700 shadow" />
                    <button
                      type="button"
                      onClick={() => { setFile(null); setPreview(null); }}
                      className="text-[11px] text-rose-400 hover:underline inline-flex items-center gap-1"
                    >
                      <X className="w-3 h-3" /> Change Photo
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-700 hover:border-magenta-500/50 rounded-xl cursor-pointer transition-colors my-2">
                    <Camera className="w-8 h-8 text-slate-400 mb-1" />
                    <span className="text-xs font-semibold text-white">Choose a clear photo</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">JPG, PNG, or WEBP (Max 5MB)</span>
                    <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                  </label>
                )}
              </div>

              {!request.my_photo_shared && preview && (
                <Button
                  variant="primary"
                  size="sm"
                  icon={Upload}
                  loading={uploading}
                  onClick={handleUpload}
                  className="w-full mt-2 font-bold bg-gradient-to-r from-magenta-500 to-purple-600 justify-center"
                >
                  Upload for Admin Review
                </Button>
              )}

              {!request.my_photo_shared && !preview && (
                request.photo_declined_by_me ? (
                  <p className="text-[11px] text-amber-300/90 mt-2">
                    ✓ You chose not to share a photo (you can still upload anytime above).
                  </p>
                ) : (
                  <button
                    type="button"
                    disabled={decliningPhoto}
                    onClick={handleDeclinePhotoSharing}
                    className="mt-2 text-[11px] text-slate-400 hover:text-amber-300 underline transition cursor-pointer"
                  >
                    {decliningPhoto
                      ? 'Saving preference...'
                      : 'Prefer not to share photo / تصویر شیئر نہیں کرنا چاہتے'}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-slate-800">
            <Button variant="outline" size="sm" onClick={onClose} className="w-full sm:w-auto justify-center">
              Close
            </Button>
          </div>
        </div>
      </Modal>

      {/* Full-screen Hold-to-View Modal */}
      {viewerOpen && (
        <SecurePhotoViewerModal
          isOpen={viewerOpen}
          onClose={() => setViewerOpen(false)}
          requestCode={request.request_code}
          candidateCode={candidate?.profile_code}
          viewerProfileCode={user?.profile?.profile_code || user?.name}
          viewerPhone={user?.phone || user?.email}
          watermarkLevel={request?.photo_watermark_level || 'medium'}
          customWatermarkText={request?.photo_watermark_text}
        />
      )}
    </>
  );
}
