import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Alert from '../../components/ui/Alert';
import { HeartHandshake, ShieldCheck, UserPlus } from 'lucide-react';
import SEOHead from '../../components/seo/SEOHead';
import SectionDecorations from '../../components/ui/SectionDecorations';

const KNOWN_VALID_DOMAINS = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.uk', 'yahoo.co.in', 'yahoo.ca',
  'yahoo.com.au', 'yahoo.com.pk', 'yahoo.fr', 'yahoo.de', 'ymail.com', 'rocketmail.com',
  'hotmail.com', 'hotmail.co.uk', 'hotmail.fr', 'hotmail.de', 'outlook.com', 'outlook.co.uk',
  'outlook.com.au', 'live.com', 'live.co.uk', 'msn.com', 'icloud.com', 'me.com', 'mac.com',
  'aol.com', 'protonmail.com', 'proton.me', 'pm.me', 'zoho.com', 'gmx.com', 'mail.com', 'email.com',
]);

const BLOCKED_PLACEHOLDER_DOMAINS = new Set([
  'domain.com', 'yourdomain.com', 'mydomain.com', 'example.com', 'example.org', 'example.net',
  'test.com', 'testing.com', 'localhost', 'invalid', 'mailinator.com', 'tempmail.com',
  '10minutemail.com', 'guerrillamail.com', 'yopmail.com', 'trashmail.com',
]);

const TYPO_TLDS = {
  comi: 'com', comm: 'com', comn: 'com', como: 'com', coml: 'com', comk: 'com',
  comj: 'com', comu: 'com', coom: 'com', copm: 'com', con: 'com', cmo: 'com',
  ocm: 'com', vom: 'com', xom: 'com', cim: 'com', cpm: 'com', cm: 'com', om: 'com',
  neti: 'net', nett: 'net', orgi: 'org', orgg: 'org', 'edu.pki': 'edu.pk', 'com.pki': 'com.pk',
};

const MAJOR_PROVIDERS = {
  gmail: { canonical: 'gmail.com', allowedTlds: ['com'] },
  googlemail: { canonical: 'googlemail.com', allowedTlds: ['com'] },
  yahoo: { canonical: 'yahoo.com', allowedTlds: ['com', 'co.uk', 'co.in', 'ca', 'com.au', 'com.pk', 'fr', 'de', 'es', 'it', 'co.jp', 'com.br', 'com.sg', 'com.my'] },
  hotmail: { canonical: 'hotmail.com', allowedTlds: ['com', 'co.uk', 'fr', 'de', 'es', 'it', 'ca'] },
  outlook: { canonical: 'outlook.com', allowedTlds: ['com', 'co.uk', 'com.au', 'fr', 'de', 'es', 'it', 'ca', 'sa', 'ae'] },
  icloud: { canonical: 'icloud.com', allowedTlds: ['com'] },
  protonmail: { canonical: 'protonmail.com', allowedTlds: ['com', 'ch'] },
};

const PROTECTED_STEMS = new Set([
  'ymail', 'mail', 'email', 'gmx', 'live', 'msn', 'aol', 'zoho', 'me', 'mac', 'pm', 'proton', 'rocketmail',
]);

function editDistance(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function collapseRepeats(str) {
  return str.replace(/(.)\1+/g, '$1');
}

function validateClientEmail(rawEmail) {
  const email = (rawEmail || '').trim().toLowerCase();
  const parts = email.split('@');
  if (!email || parts.length !== 2) {
    return { error: 'Please enter a valid email address (e.g. yourname@gmail.com).' };
  }
  const [local, domain] = parts;
  if (
    !local ||
    local.length > 64 ||
    local.startsWith('.') ||
    local.endsWith('.') ||
    local.includes('..') ||
    !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local)
  ) {
    return { error: 'Please enter a valid email address without spaces or invalid symbols.' };
  }
  if (!domain || !domain.includes('.') || domain.startsWith('.') || domain.endsWith('.') || domain.includes('..')) {
    return { error: 'Please enter a complete email domain (e.g. @gmail.com).' };
  }
  const labels = domain.split('.');
  for (const label of labels) {
    if (!label || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)) {
      return { error: 'Please check your email domain spelling (e.g. @gmail.com).' };
    }
  }
  const lastTld = labels[labels.length - 1];
  if (!/^[a-z]{2,24}$/.test(lastTld)) {
    return { error: `Email ending (.${lastTld}) is invalid. Please check your email address.` };
  }
  if (BLOCKED_PLACEHOLDER_DOMAINS.has(domain)) {
    return { error: `Please enter your real personal email address (@${domain} cannot be used).` };
  }
  if (KNOWN_VALID_DOMAINS.has(domain)) {
    return { error: null };
  }

  const exactMap = {
    'gmail.co': 'gmail.com', 'yahoo.co': 'yahoo.com', 'hotmail.co': 'hotmail.com',
    'outlook.co': 'outlook.com', 'icloud.co': 'icloud.com', 'live.co': 'live.com', 'ymail.co': 'ymail.com',
  };
  if (exactMap[domain]) {
    const suggested = `${local}@${exactMap[domain]}`;
    return { error: `Did you mean ${suggested}? Please check your email spelling.`, suggested };
  }

  const firstDot = domain.indexOf('.');
  const sld = domain.slice(0, firstDot);
  const tld = domain.slice(firstDot + 1);

  let matchedProvider = MAJOR_PROVIDERS[sld] ? sld : null;
  if (!matchedProvider && !PROTECTED_STEMS.has(sld)) {
    const collapsedSld = collapseRepeats(sld);
    for (const provider of Object.keys(MAJOR_PROVIDERS)) {
      const collapsedProv = collapseRepeats(provider);
      if (collapsedSld === collapsedProv) {
        matchedProvider = provider;
        break;
      }
      const sameStart = sld[0] === provider[0];
      const transposedStart = sld.length >= 2 && sld[0] === provider[1] && sld[1] === provider[0];
      if (sameStart || transposedStart) {
        const dist = editDistance(sld, provider);
        const colDist = editDistance(collapsedSld, collapsedProv);
        if (provider.length === 5) {
          const isTransposition = dist === 2 && sld.split('').sort().join('') === provider.split('').sort().join('');
          if (dist <= 1 || colDist <= 1 || isTransposition) {
            matchedProvider = provider;
            break;
          }
        } else if (dist <= 2 || colDist <= 1) {
          matchedProvider = provider;
          break;
        }
      }
    }
  }

  if (matchedProvider) {
    const info = MAJOR_PROVIDERS[matchedProvider];
    if (sld !== matchedProvider || !info.allowedTlds.includes(tld)) {
      const fixedDomain = info.allowedTlds.includes(tld) ? `${matchedProvider}.${tld}` : info.canonical;
      const suggested = `${local}@${fixedDomain}`;
      return { error: `Did you mean ${suggested}? Please check your email spelling.`, suggested };
    }
  }

  if (TYPO_TLDS[tld]) {
    const suggested = `${local}@${sld}.${TYPO_TLDS[tld]}`;
    return { error: `Did you mean ${suggested}? Please check your email spelling.`, suggested };
  }
  if (TYPO_TLDS[lastTld]) {
    const fixedLabels = [...labels.slice(0, -1), TYPO_TLDS[lastTld]];
    const suggested = `${local}@${fixedLabels.join('.')}`;
    return { error: `Did you mean ${suggested}? Please check your email spelling.`, suggested };
  }

  return { error: null };
}

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    password_confirmation: '',
  });

  const [errors, setErrors] = useState({});
  const [emailSuggestion, setEmailSuggestion] = useState('');
  const [generalError, setGeneralError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === 'email') {
      setEmailSuggestion('');
    }
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (generalError) setGeneralError('');
  };

  const handleEmailBlur = () => {
    if (!formData.email.trim()) return;
    const check = validateClientEmail(formData.email);
    if (check.error) {
      setErrors((prev) => ({ ...prev, email: [check.error] }));
      setEmailSuggestion(check.suggested || '');
    } else {
      setEmailSuggestion('');
    }
  };

  const applyEmailSuggestion = () => {
    if (!emailSuggestion) return;
    setFormData((prev) => ({ ...prev, email: emailSuggestion }));
    setErrors((prev) => ({ ...prev, email: undefined }));
    setEmailSuggestion('');
    setGeneralError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setGeneralError('');

    const emailCheck = validateClientEmail(formData.email);
    if (emailCheck.error) {
      setErrors({ email: [emailCheck.error] });
      setEmailSuggestion(emailCheck.suggested || '');
      return;
    }

    setIsLoading(true);

    try {
      await register(formData);
      navigate('/verify-email', { replace: true });
    } catch (err) {
      if (err.response?.status === 422) {
        setErrors(err.response.data.errors || {});
        setGeneralError(err.response.data.message || 'Please fix the validation errors below.');
      } else if (err.response?.status === 429) {
        setGeneralError('Too many registration attempts. Please wait 60 seconds and try again.');
      } else {
        setGeneralError(err.response?.data?.message || 'Registration failed. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative isolate min-h-[75vh] flex items-center justify-center px-4 py-10 sm:py-12 sm:px-6 lg:px-8 overflow-hidden rounded-3xl">
      <SectionDecorations variant="trust" />
      <SEOHead
        title="Register Confidential Profile | RaabtaNow"
        isIndexable={false}
      />
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto w-14 h-14 rounded-2xl brand-logo-gradient flex items-center justify-center text-white shadow-xl shadow-[#E11D74]/20 border border-white/20">
            <HeartHandshake className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-[30px] sm:text-[34px] font-[750] tracking-tight text-[#29243A]">
            Create Free Account
          </h1>
          <p className="text-[15px] font-[450] text-[#514B5D]">
            Register to search or create private matrimonial profiles.
          </p>
        </div>

        <Card className="p-6 sm:p-8 bg-white border border-[#E7E0EE] shadow-[0_12px_36px_rgba(41,36,58,0.07)]">
          {/* Privacy Guarantee Pill */}
          <div className="mb-6 flex items-start gap-3 p-3.5 rounded-xl bg-[#F7F3FA] border border-[#E2D6EE] text-[13.5px] text-[#514B5D] leading-relaxed font-[450]">
            <ShieldCheck className="w-5 h-5 text-[#6941A5] shrink-0 mt-0.5" />
            <span>
              <strong className="text-[#30283D] font-semibold">Privacy Guaranteed:</strong> Phone numbers and personal contacts are never published publicly. Contact exchange requires mutual acceptance and verified OTP.
            </span>
          </div>

          {generalError && (
            <div className="mb-5">
              <Alert variant="danger" onClose={() => setGeneralError('')}>
                {generalError}
              </Alert>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Full Name or Guardian Name"
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              required
              placeholder="e.g. Fatima Tariq or Tariq Mahmood"
              value={formData.name}
              onChange={handleChange}
              error={errors.name?.[0]}
              helperText="Candidate name, or parent/guardian creating on their behalf."
            />

            <div>
              <Input
                label="Email Address"
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="e.g. fatima@gmail.com"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleEmailBlur}
                error={errors.email?.[0]}
                helperText="Used for login and secure identity verification."
              />
              {emailSuggestion && (
                <button
                  type="button"
                  onClick={applyEmailSuggestion}
                  className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-400/40 text-xs font-semibold text-amber-300 hover:bg-amber-500/25 transition-colors"
                >
                  Use {emailSuggestion} instead →
                </button>
              )}
            </div>

            <Input
              label="WhatsApp / Mobile Number (Optional)"
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="e.g. 03001234567 or +923001234567"
              value={formData.phone}
              onChange={handleChange}
              error={errors.phone?.[0]}
              helperText="Confidential: Visible only to support admin to assist you. Never shown to candidates."
            />

            <Input
              label="Create Password"
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              placeholder="Minimum 8 characters"
              value={formData.password}
              onChange={handleChange}
              error={errors.password?.[0]}
              helperText="Must have at least 8 characters with letters and numbers."
            />

            <Input
              label="Confirm Password"
              id="password_confirmation"
              name="password_confirmation"
              type="password"
              autoComplete="new-password"
              required
              placeholder="Re-enter the exact password"
              value={formData.password_confirmation}
              onChange={handleChange}
              error={errors.password_confirmation?.[0]}
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isLoading}
              icon={UserPlus}
              className="w-full justify-center mt-2"
            >
              Create &amp; Register Account
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#E7E0EE] flex flex-col sm:flex-row items-center justify-between gap-2 text-[14.5px] text-[#625B6E]">
            <span>Already registered?</span>
            <Link
              to="/login"
              className="font-semibold text-[#6941A5] hover:text-[#29243A] underline hover:no-underline transition-colors"
            >
              Sign In to Account →
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
