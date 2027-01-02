import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { Colors } from '../../constants/colors';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import BackgroundShapes from '../../components/common/BackgroundShapes';
import { useAuth } from '../../contexts/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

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

const editDistance = (a, b) => {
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
};

const collapseRepeats = (str) => str.replace(/(.)\1+/g, '$1');

const validateEmail = (rawEmail) => {
  const trimmed = (rawEmail || '').trim().toLowerCase();
  const parts = trimmed.split('@');

  if (!trimmed || parts.length !== 2) {
    return 'Please enter a valid email address (e.g. yourname@gmail.com).';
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
    return 'Please enter a valid email address without spaces or invalid symbols.';
  }

  if (!domain || !domain.includes('.') || domain.startsWith('.') || domain.endsWith('.') || domain.includes('..')) {
    return 'Please enter a complete email domain (e.g. @gmail.com).';
  }

  const labels = domain.split('.');
  for (const label of labels) {
    if (!label || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)) {
      return 'Please check your email domain spelling (e.g. @gmail.com).';
    }
  }

  const lastTld = labels[labels.length - 1];
  if (!/^[a-z]{2,24}$/.test(lastTld)) {
    return `Email ending (.${lastTld}) is invalid. Please check your email address.`;
  }

  if (BLOCKED_PLACEHOLDER_DOMAINS.has(domain)) {
    return `Please enter your real personal email address (@${domain} cannot be used).`;
  }

  if (KNOWN_VALID_DOMAINS.has(domain)) {
    return null;
  }

  const exactMap = {
    'gmail.co': 'gmail.com', 'yahoo.co': 'yahoo.com', 'hotmail.co': 'hotmail.com',
    'outlook.co': 'outlook.com', 'icloud.co': 'icloud.com', 'live.co': 'live.com', 'ymail.co': 'ymail.com',
  };
  if (exactMap[domain]) {
    return `Did you mean ${local}@${exactMap[domain]}? Please check your email spelling.`;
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
      return `Did you mean ${local}@${fixedDomain}? Please check your email spelling.`;
    }
  }

  if (TYPO_TLDS[tld]) {
    return `Did you mean ${local}@${sld}.${TYPO_TLDS[tld]}? Please check your email spelling.`;
  }
  if (TYPO_TLDS[lastTld]) {
    const fixedLabels = [...labels.slice(0, -1), TYPO_TLDS[lastTld]];
    return `Did you mean ${local}@${fixedLabels.join('.')}? Please check your email spelling.`;
  }

  return null;
};

const validatePassword = (pwd) => {
  if (pwd.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  const hasLetter = /[a-zA-Z]/.test(pwd);
  const hasNumber = /[0-9]/.test(pwd);
  if (!hasLetter || !hasNumber) {
    return 'Password must contain both letters and numbers.';
  }
  return null;
};

const validatePhone = (rawPhone) => {
  const trimmed = rawPhone.trim();
  if (!trimmed) return null; // Optional
  const phoneRegex = /^[0-9+\-\s()]{7,25}$/;
  if (!phoneRegex.test(trimmed)) {
    return 'Please enter a valid phone number (digits and optional country code).';
  }
  return null;
};

export default function RegisterScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async () => {
    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (name.trim().length < 3) {
      setError('Full name must be at least 3 characters long.');
      return;
    }

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    const emailErr = validateEmail(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }

    const phoneErr = validatePhone(phone);
    if (phoneErr) {
      setError(phoneErr);
      return;
    }

    if (!password) {
      setError('Please enter a password.');
      return;
    }
    const pwdErr = validatePassword(password);
    if (pwdErr) {
      setError(pwdErr);
      return;
    }

    if (password !== passwordConfirmation) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await register({
        name: name.trim(),
        phone: phone.trim() ? phone.trim() : null,
        email: email.trim().toLowerCase(),
        password: password,
        password_confirmation: passwordConfirmation,
      });
      // Navigation is handled automatically by AuthContext
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat().join('\n')
        : 'Registration failed. Please check your details.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const screenTopPadding = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 6 : 12);

  return (
    <SafeAreaView style={[styles.container, { paddingTop: screenTopPadding }]}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.surface.canvas} />
      <BackgroundShapes variant="auth" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom + 40, 60) }]} keyboardShouldPersistTaps="handled">
          {/* Back button */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={20} color={Colors.text.primary} />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>

          {/* Heading with Crisp HD Emblem + Native Typography */}
          <View style={styles.header}>
            <View style={styles.brandHero}>
              <Image
                source={require('../../../assets/raabtanow-icon.png')}
                style={styles.brandEmblem}
                resizeMode="contain"
              />
              <Text style={styles.brandTitle}>
                Raabta<Text style={styles.brandTitleAccent}>Now</Text>
              </Text>
            </View>
            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.subtitle}>Free Registration • 100% Privacy Protected</Text>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color={Colors.rose[400]} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.form}>
            <Input
              label="Full Name / پورا نام *"
              placeholder="e.g. Muhammad Usman"
              value={name}
              onChangeText={setName}
            />

            <Input
              label="Phone Number / فون نمبر (Optional / اختیاری)"
              placeholder="+923XXXXXXXXX ya international"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />

            <Input
              label="Email Address / ای میل *"
              placeholder="name@domain.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Input
              label="Password / پاس ورڈ *"
              placeholder="Minimum 8 characters"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <Input
              label="Confirm Password / پاس ورڈ کی تصدیق *"
              placeholder="Re-enter password"
              value={passwordConfirmation}
              onChangeText={setPasswordConfirmation}
              secureTextEntry
            />

            <Button
              title="Register Free Profile"
              onPress={handleRegister}
              variant="gold"
              size="lg"
              loading={loading}
              style={{ marginTop: 8 }}
            />
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account?</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.loginLink}>Sign In Here</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface.canvas,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 0,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 40,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginBottom: 20,
  },
  backText: {
    color: Colors.text.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  header: {
    marginBottom: 22,
  },
  brandHero: {
    alignItems: 'center',
    marginBottom: 14,
  },
  brandEmblem: {
    width: 52,
    height: 52,
    borderRadius: 12,
    marginBottom: 6,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.text.primary,
    letterSpacing: -0.5,
  },
  brandTitleAccent: {
    color: Colors.brand.accent,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.text.primary,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.text.secondary,
    marginTop: 4,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.rose[100],
    borderWidth: 1,
    borderColor: Colors.rose[200],
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: Colors.rose[700],
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
    lineHeight: 18,
  },
  form: {
    backgroundColor: Colors.surface.card,
    borderWidth: 1,
    borderColor: Colors.surface.border,
    borderRadius: 18,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#6B2F8F',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  footerText: {
    color: Colors.text.secondary,
    fontSize: 13.5,
  },
  loginLink: {
    color: Colors.brand.link,
    fontSize: 13.5,
    fontWeight: '700',
  },
});
