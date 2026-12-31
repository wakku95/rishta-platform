import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import useAuth from '../../hooks/useAuth';
import { getProfile, saveProfile, getProfileOptions } from '../../api/profile';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Textarea from '../../components/ui/Textarea';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import LoadingState from '../../components/ui/LoadingState';
import { Save, ArrowLeft, Lock, ShieldCheck } from 'lucide-react';

// Canonical fallback options matching App\Constants\ProfileOptions
const FALLBACK_OPTIONS = {
  genders: [
    { value: 'male', label: 'Male' },
    { value: 'female', label: 'Female' },
  ],
  religions: [
    { value: 'Islam', label: 'Islam' },
    { value: 'Christianity', label: 'Christianity' },
    { value: 'Hinduism', label: 'Hinduism' },
    { value: 'Sikhism', label: 'Sikhism' },
    { value: 'Buddhism', label: 'Buddhism' },
    { value: 'Jainism', label: 'Jainism' },
    { value: 'Other', label: 'Other' },
    { value: 'No religion', label: 'No religion' },
    { value: 'Prefer not to say', label: 'Prefer not to say' },
  ],
  sects: [
    { value: 'Sunni', label: 'Sunni' },
    { value: 'Shia', label: 'Shia' },
    { value: 'Ahle-Hadith', label: 'Ahle-Hadith' },
    { value: 'Other', label: 'Other' },
    { value: 'Prefer not to say', label: 'Prefer not to say' },
  ],
  countries: [
    { value: 'Pakistan', label: 'Pakistan' },
    { value: 'United Kingdom', label: 'United Kingdom (UK)' },
    { value: 'United States', label: 'United States (USA)' },
    { value: 'Canada', label: 'Canada' },
    { value: 'United Arab Emirates', label: 'United Arab Emirates (UAE)' },
    { value: 'Saudi Arabia', label: 'Saudi Arabia (KSA)' },
    { value: 'Australia', label: 'Australia' },
    { value: 'Qatar', label: 'Qatar' },
    { value: 'Kuwait', label: 'Kuwait' },
    { value: 'Oman', label: 'Oman' },
    { value: 'Bahrain', label: 'Bahrain' },
    { value: 'Germany', label: 'Germany' },
    { value: 'Italy', label: 'Italy' },
    { value: 'Spain', label: 'Spain' },
    { value: 'France', label: 'France' },
    { value: 'Norway', label: 'Norway' },
    { value: 'Ireland', label: 'Ireland' },
    { value: 'Malaysia', label: 'Malaysia' },
    { value: 'Turkey', label: 'Turkey' },
    { value: 'South Africa', label: 'South Africa' },
    { value: 'New Zealand', label: 'New Zealand' },
    { value: 'Other Overseas', label: 'Other Overseas Country' },
  ],
  cities: [
    { value: 'Karachi', label: 'Karachi' },
    { value: 'Lahore', label: 'Lahore' },
    { value: 'Islamabad', label: 'Islamabad' },
    { value: 'Rawalpindi', label: 'Rawalpindi' },
    { value: 'Faisalabad', label: 'Faisalabad' },
    { value: 'Multan', label: 'Multan' },
    { value: 'Peshawar', label: 'Peshawar' },
    { value: 'Quetta', label: 'Quetta' },
    { value: 'Hyderabad', label: 'Hyderabad' },
    { value: 'Gujranwala', label: 'Gujranwala' },
    { value: 'Sialkot', label: 'Sialkot' },
    { value: 'Bahawalpur', label: 'Bahawalpur' },
    { value: 'Sargodha', label: 'Sargodha' },
    { value: 'Abbottabad', label: 'Abbottabad' },
    { value: 'Sukkur', label: 'Sukkur' },
    { value: 'Other', label: 'Other' },
  ],
  educations: [
    { value: 'Matric / O-Level', label: 'Matric / O-Level' },
    { value: 'Intermediate / A-Level', label: 'Intermediate / A-Level' },
    { value: 'Diploma', label: 'Diploma' },
    { value: "Bachelor's", label: "Bachelor's" },
    { value: "Master's", label: "Master's" },
    { value: 'MPhil', label: 'MPhil' },
    { value: 'PhD', label: 'PhD' },
    { value: 'Other', label: 'Other' },
  ],
  professions: [
    { value: 'Student', label: 'Student' },
    { value: 'Software / IT', label: 'Software / IT' },
    { value: 'Engineering', label: 'Engineering' },
    { value: 'Medical / Healthcare', label: 'Medical / Healthcare' },
    { value: 'Education', label: 'Education' },
    { value: 'Business', label: 'Business' },
    { value: 'Finance / Banking', label: 'Finance / Banking' },
    { value: 'Government', label: 'Government' },
    { value: 'Law', label: 'Law' },
    { value: 'Marketing / Sales', label: 'Marketing / Sales' },
    { value: 'Freelance / Self-employed', label: 'Freelance / Self-employed' },
    { value: 'Skilled Professional', label: 'Skilled Professional' },
    { value: 'Homemaker', label: 'Homemaker' },
    { value: 'Retired', label: 'Retired' },
    { value: 'Other', label: 'Other' },
  ],
  marital_statuses: [
    { value: 'never_married', label: 'Never Married' },
    { value: 'divorced', label: 'Divorced' },
    { value: 'widowed', label: 'Widowed' },
    { value: 'separated', label: 'Separated' },
    { value: 'married', label: 'Married (2nd / 3rd Marriage)' },
  ],
  managed_by: [
    { value: 'myself', label: 'Myself (Candidate)' },
    { value: 'parent', label: 'Parent (Father / Mother)' },
    { value: 'sibling', label: 'Brother / Sister' },
    { value: 'guardian', label: 'Guardian' },
    { value: 'family', label: 'Other Family Member' },
  ],
};

// Generates height options from 120 cm (3'11") to 220 cm (7'3")
const HEIGHT_OPTIONS = Array.from({ length: 101 }, (_, i) => {
  const cm = 120 + i;
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return {
    value: cm,
    label: `${feet}'${inches}" (${cm} cm)`,
  };
});

export default function EditProfilePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, refreshUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [errors, setErrors] = useState({});
  const [options, setOptions] = useState(FALLBACK_OPTIONS);
  const [isExistingProfile, setIsExistingProfile] = useState(false);
  const [isIdentityVerified, setIsIdentityVerified] = useState(false);
  const [isGuardianIdentityVerified, setIsGuardianIdentityVerified] = useState(false);
  const [isEducationVerified, setIsEducationVerified] = useState(false);

  const [formData, setFormData] = useState({
    gender: 'male',
    date_of_birth: '',
    religion: 'Islam',
    sect: 'Sunni',
    country: 'Pakistan',
    city: 'Lahore',
    education: "Bachelor's",
    profession: 'Software / IT',
    marital_status: 'never_married',
    height: 175,
    about: '',
    family_background: '',
    managed_by: 'myself',
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [optRes, profRes] = await Promise.allSettled([
          getProfileOptions(),
          getProfile(),
        ]);

        if (optRes.status === 'fulfilled' && optRes.value?.data) {
          setOptions((prev) => ({
            ...prev,
            ...optRes.value.data,
          }));
        }

        if (profRes.status === 'fulfilled' && profRes.value?.data) {
          const d = profRes.value.data;
          setIsExistingProfile(Boolean(d.id || d.profile_code));
          setIsIdentityVerified(Boolean(d.verifications?.identity_verified || d.identity_verified));
          setIsGuardianIdentityVerified(d.verifications?.identity_holder_type === 'guardian');
          setIsEducationVerified(Boolean(d.verifications?.education_verified || d.education_verified));
          setFormData({
            gender: d.gender || 'male',
            date_of_birth: d.date_of_birth || '',
            religion: d.religion || 'Islam',
            sect: (d.religion === 'Islam' || !d.religion) ? (d.sect || 'Sunni') : '',
            country: d.country || 'Pakistan',
            city: d.city || ((d.country && d.country !== 'Pakistan') ? '' : 'Lahore'),
            education: d.education || "Bachelor's",
            profession: d.profession || 'Software / IT',
            marital_status: d.marital_status || 'never_married',
            height: d.height || 175,
            about: d.about || '',
            family_background: d.family_background || '',
            managed_by: d.managed_by || 'myself',
          });
        }
      } catch (err) {
        setGeneralError('Could not load profile configuration.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updated = {
        ...prev,
        [name]: name === 'height' ? parseInt(value, 10) || '' : value,
      };
      if (name === 'religion' && value !== 'Islam') {
        updated.sect = '';
      }
      if (name === 'gender' && value !== 'male' && updated.marital_status === 'married') {
        updated.marital_status = 'never_married';
      }
      if (name === 'country') {
        const pkCityValues = new Set((options.cities || []).map((c) => c.value));
        if (value === 'Pakistan' && !pkCityValues.has(prev.city)) {
          updated.city = 'Lahore';
        } else if (value !== 'Pakistan' && pkCityValues.has(prev.city)) {
          updated.city = '';
        }
      }
      return updated;
    });
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});
    setGeneralError('');

    try {
      const payload = { ...formData };
      if (payload.religion !== 'Islam') {
        payload.sect = null;
      }
      await saveProfile(payload);
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      await refreshUser();
      navigate('/profile');
    } catch (err) {
      if (err.response?.status === 422) {
        setErrors(err.response.data.errors || {});
        setGeneralError(err.response.data.message || 'Please correct the highlighted errors.');
      } else {
        setGeneralError(err.response?.data?.message || 'Failed to save profile. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <LoadingState text="Loading matrimonial profile form..." />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Back button & page heading */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-750">
        <div>
          <Link
            to="/profile"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-magenta-400 hover:text-magenta-300 mb-1 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Profile
          </Link>
          <h1 className="font-serif text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Edit Matrimonial Profile
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 font-normal mt-1">
            Information is structured using standardized options to maintain privacy and searchability.
          </p>
        </div>
      </div>

      {generalError && (
        <Alert variant="danger" title="Validation Notice">
          {generalError}
        </Alert>
      )}


      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Privacy Notice Banner */}
        <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-magenta-950/30 border border-magenta-500/30 text-xs text-slate-300">
          <ShieldCheck className="w-5 h-5 text-magenta-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <strong className="text-white block font-semibold">Strict Matrimonial Privacy Rules Apply:</strong>
            <p className="leading-relaxed text-slate-400">
              RaabtaNow does not publish photos, exact house addresses, phone numbers, or email addresses publicly.
              Structured fields (age, height, city, education, profession) are visible to prospective matches.
              "About Candidate" and "Family Background" are reviewed and approved by Admin before public display. Never include phone numbers, exact house addresses, or private names.
            </p>
          </div>
        </div>

        {/* Card 1: Core Demographics */}
        <Card className="p-6 sm:p-8 bg-navy-800 border border-slate-750 shadow-md space-y-5">
          <h2 className="text-base font-serif font-extrabold text-white pb-2 border-b border-slate-750">
            1. Basic Demographics
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <Select
              label={isExistingProfile ? "Candidate Gender (Locked)" : "Candidate Gender"}
              name="gender"
              value={formData.gender}
              onChange={handleChange}
              error={errors.gender?.[0]}
              options={options.genders}
              disabled={isExistingProfile}
              helperText={
                isExistingProfile
                  ? "Gender is locked to prevent identity alterations. Please contact Support if an administrative correction is required."
                  : undefined
              }
              required
            />

            <Input
              label={isExistingProfile ? "Date of Birth (Locked)" : "Date of Birth"}
              name="date_of_birth"
              type="date"
              value={formData.date_of_birth}
              onChange={handleChange}
              error={errors.date_of_birth?.[0]}
              disabled={isExistingProfile}
              helperText={
                isExistingProfile
                  ? "🔒 Date of birth is locked once set to ensure proposal fairness. Contact Support if an administrative correction is required."
                  : "Candidate must be 18 to 80 years old. DOB is strictly private; only calculated age is shown to others (locked once saved)."
              }
              required
            />

            <Select
              label="Height"
              name="height"
              value={formData.height}
              onChange={handleChange}
              error={errors.height?.[0]}
              options={HEIGHT_OPTIONS}
              required
            />

            <Select
              label={isIdentityVerified ? "Marital Status (Locked)" : "Marital Status"}
              name="marital_status"
              value={formData.marital_status}
              onChange={handleChange}
              error={errors.marital_status?.[0]}
              disabled={isIdentityVerified}
              helperText={
                isIdentityVerified
                  ? "🔒 Marital status is verified and locked via CNIC identity document. Contact Support if administrative correction is required."
                  : undefined
              }
              options={
                formData.gender === 'male'
                  ? options.marital_statuses
                  : options.marital_statuses.filter((opt) => opt.value !== 'married')
              }
              required
            />
          </div>
        </Card>

        {/* Card 2: Location & Faith */}
        <Card className="p-6 sm:p-8 bg-navy-800 border border-slate-750 shadow-md space-y-5">
          <h2 className="text-base font-serif font-extrabold text-white pb-2 border-b border-slate-750">
            2. Location & Religious Background
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <Select
              label={isExistingProfile ? 'Country of Residence (Locked)' : 'Country of Residence'}
              name="country"
              value={formData.country || 'Pakistan'}
              onChange={handleChange}
              error={errors.country?.[0]}
              options={options.countries || FALLBACK_OPTIONS.countries}
              disabled={isExistingProfile}
              helperText={
                isExistingProfile
                  ? '🔒 Country of residence is locked once set. Contact RaabtaNow Support if an administrative update is required.'
                  : formData.country && formData.country !== 'Pakistan'
                  ? '🌍 Overseas Mode: Verify via NICOP/Passport and unlock contact using your international WhatsApp + Email OTP (or PK mobile SMS).'
                  : 'Select carefully — Country cannot be changed after saving without contacting Support.'
              }
              required
            />

            {(!formData.country || formData.country === 'Pakistan') ? (
              <Select
                label="Current City"
                name="city"
                value={formData.city}
                onChange={handleChange}
                error={errors.city?.[0]}
                options={options.cities}
                required
              />
            ) : (
              <Input
                label="Current City / State"
                name="city"
                type="text"
                maxLength={60}
                placeholder="e.g. London, Dubai, Riyadh, Toronto, Houston"
                value={formData.city}
                onChange={handleChange}
                error={errors.city?.[0]}
                helperText={`Enter the city where the candidate currently resides in ${formData.country}.`}
                required
              />
            )}

            <Select
              label="Religion"
              name="religion"
              value={formData.religion}
              onChange={handleChange}
              error={errors.religion?.[0]}
              options={options.religions}
              required
            />

            {formData.religion === 'Islam' && (
              <Select
                label="Sect / Branch"
                name="sect"
                value={formData.sect}
                onChange={handleChange}
                error={errors.sect?.[0]}
                options={options.sects}
                required
              />
            )}

            <Select
              label={isGuardianIdentityVerified ? "Profile Managed By (Parent / Guardian ID Active)" : "Profile Managed By"}
              name="managed_by"
              value={formData.managed_by}
              onChange={handleChange}
              error={errors.managed_by?.[0]}
              options={
                isGuardianIdentityVerified
                  ? options.managed_by.filter((opt) => opt.value !== 'myself')
                  : options.managed_by
              }
              helperText={
                isGuardianIdentityVerified
                  ? "🔒 Locked to Family/Guardian because this profile uses Parent/Guardian ID verification. Contact Support if the candidate wishes to submit their own ID."
                  : undefined
              }
              required
            />
          </div>
        </Card>

        {/* Card 3: Education & Profession */}
        <Card className="p-6 sm:p-8 bg-navy-800 border border-slate-750 shadow-md space-y-5">
          <h2 className="text-base font-serif font-extrabold text-white pb-2 border-b border-slate-750">
            3. Education & Career
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <Select
              label={isEducationVerified ? "Highest Qualification (Locked)" : "Highest Qualification"}
              name="education"
              value={formData.education}
              onChange={handleChange}
              error={errors.education?.[0]}
              options={options.educations}
              disabled={isEducationVerified}
              helperText={
                isEducationVerified
                  ? "🔒 Education degree/level is verified and locked via submitted degree document. Contact Support if administrative correction is required."
                  : undefined
              }
              required
            />

            <Select
              label="Profession / Field"
              name="profession"
              value={formData.profession}
              onChange={handleChange}
              error={errors.profession?.[0]}
              options={options.professions}
              required
            />
          </div>
        </Card>

        {/* Card 4: Private Information (Strictly Protected) */}
        <Card className="p-6 sm:p-8 bg-navy-800 border border-slate-750 shadow-md space-y-5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-750">
            <div className="flex items-center gap-2">
              <Lock className="w-5 h-5 text-magenta-400" />
              <h2 className="text-base font-serif font-extrabold text-white">
                4. About Candidate &amp; Family Background (Admin Reviewed)
              </h2>
            </div>
            <span className="text-xs font-bold text-emerald-300 bg-emerald-950/40 px-2.5 py-1 rounded-full border border-emerald-500/30 inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Moderated
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-magenta-950/30 border border-magenta-500/30 text-xs text-magenta-200 font-normal space-y-1">
            <p className="font-bold flex items-center gap-1.5 text-white">
              📢 Public Display After Admin Review
            </p>
            <p className="leading-relaxed text-slate-300">
              Both <strong>About Candidate</strong> and <strong>Family Background</strong> are shown on your profile only after Admin moderation review so prospective families can assess compatibility.
            </p>
            <p className="text-rose-400 font-bold pt-1">
              ⚠️ Strict Rule: Do NOT write phone numbers, WhatsApp, email addresses, social handles, or exact street/house addresses here.
            </p>
          </div>

          <div className="space-y-4">
            <Textarea
              label="About Candidate / Bio (Publicly Displayed / عوامی تعارف)"
              name="about"
              rows={4}
              maxLength={2000}
              value={formData.about}
              onChange={handleChange}
              error={errors.about?.[0]}
              placeholder="Describe personality, hobbies, life outlook, values, and religious practice..."
              helperText="📢 یہ معلومات (About Candidate) آپ کے پروفائل کارڈ پر عوامی طور پر تمام رشتہ تلاش کرنے والوں کو نظر آئے گی۔ ذاتی فون نمبر، پتہ یا سوشل میڈیا لنک یہاں مت لکھیں۔ (Max 2,000 characters)."
            />

            <Textarea
              label="Family Background / خاندانی پس منظر (Optional — Public After Admin Review)"
              name="family_background"
              rows={4}
              maxLength={2000}
              value={formData.family_background}
              onChange={handleChange}
              error={errors.family_background?.[0]}
              placeholder="Describe father/mother profession, siblings (married/studying), family values, and native origin..."
              helperText="📢 خاندانی پس منظر ایڈمن کی منظوری کے بعد آپ کے پروفائل پر عوامی طور پر دکھایا جائے گا۔ فون نمبر، گھر کا مکمل پتہ یا ذاتی نام یہاں مت لکھیں۔ (Max 2,000 characters)."
            />
          </div>
        </Card>

        {/* Action Buttons */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 pt-2">
          <Link to="/profile" className="w-full sm:w-auto">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="w-full sm:w-auto font-bold"
            >
              Cancel
            </Button>
          </Link>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            icon={Save}
            loading={submitting}
            className="w-full sm:w-auto font-bold px-8 shadow-lg shadow-magenta-500/25"
          >
            Save Profile
          </Button>
        </div>
      </form>
    </div>
  );
}
