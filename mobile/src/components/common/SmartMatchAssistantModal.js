import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  TextInput,
  Platform,
  Linking,
  Keyboard,
  BackHandler,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../../constants/colors';
import { profilesApi } from '../../api/profiles';
import { useAuth } from '../../contexts/AuthContext';

const SUPPORTED_CITIES = [
  'Karachi',
  'Lahore',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
  'Hyderabad',
  'Gujranwala',
  'Sialkot',
  'Bahawalpur',
  'Sargodha',
  'Abbottabad',
  'Sukkur',
];

const POPULAR_CITIES = [
  'Karachi',
  'Lahore',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Hyderabad',
  'Sialkot',
];

const CITY_ALIASES = {
  khi: 'Karachi',
  lhr: 'Lahore',
  isb: 'Islamabad',
  isl: 'Islamabad',
  rwp: 'Rawalpindi',
  pindi: 'Rawalpindi',
  fsd: 'Faisalabad',
  psh: 'Peshawar',
  hyd: 'Hyderabad',
  overseas: 'Other',
  abroad: 'Other',
  dubai: 'Other',
  uae: 'Other',
  uk: 'Other',
  usa: 'Other',
  canada: 'Other',
  saudi: 'Other',
};

const AGE_PRESETS = [
  { label: '18 – 24 yrs', min: 18, max: 24 },
  { label: '25 – 30 yrs', min: 25, max: 30 },
  { label: '31 – 38 yrs', min: 31, max: 38 },
  { label: '39+ yrs', min: 39, max: 70 },
  { label: 'Any Age', min: '', max: '' },
];

const STARTER_CHIPS = [
  { id: 'start_match', label: '🔍 Find Rishta Matches (مفت تلاش)' },
  { id: 'faq_fees', label: '💰 Fees & Contact Unlock' },
  { id: 'faq_privacy', label: '🛡️ Privacy & CNIC Verification' },
  { id: 'faq_guides', label: '📖 Marriage Guides & Tips' },
  { id: 'faq_how', label: '✨ How RaabtaNow Works' },
  { id: 'human_chat', label: '💬 Talk to Human Support' },
];

function createWelcomeMessage() {
  return {
    id: `bot-welcome-${Date.now()}`,
    sender: 'bot',
    text: 'Assalam-o-Alaikum! Welcome to RaabtaNow Assistant.\n\nMain aapko yahan **bilkul free** me suitable rishta matches dhoondh kar de sakta hoon aur app/platform ki mukammal guidance bhi de sakta hoon.\n\nNeeche se koi option select karein ya apni requirement type karein (jaise: *"Lahore 25 female"* ya *"fees kitni hai"*).',
    chips: STARTER_CHIPS,
  };
}

function parseUserText(rawText) {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  const parsedCriteria = {};

  if (/\b(female|girl|girls|bride|bridal|woman|women|lady|ladies|larki|ladki|beti|behn|sister|dulhan)\b/i.test(lower)) {
    parsedCriteria.gender = 'female';
  } else if (/\b(male|boy|boys|groom|man|men|larka|ladka|beta|bhai|brother|dulha)\b/i.test(lower)) {
    parsedCriteria.gender = 'male';
  }

  const rangeMatch = lower.match(/\b(1[89]|[2-7]\d)\s*(?:-|to|se)\s*(1[89]|[2-7]\d)\b/i);
  if (rangeMatch) {
    const a = parseInt(rangeMatch[1], 10);
    const b = parseInt(rangeMatch[2], 10);
    parsedCriteria.min_age = Math.min(a, b);
    parsedCriteria.max_age = Math.max(a, b);
  } else {
    const singleAgeMatch = lower.match(/\b(1[89]|[2-6]\d)(?:\s*(?:yrs?|years?|saal|age))?\b/i);
    if (singleAgeMatch) {
      const ageNum = parseInt(singleAgeMatch[1], 10);
      if (!/\b(300|1000|1500|2500)\b/.test(lower) && ageNum >= 18 && ageNum <= 70) {
        parsedCriteria.min_age = Math.max(18, ageNum - 2);
        parsedCriteria.max_age = Math.min(80, ageNum + 2);
      }
    }
  }

  for (const city of SUPPORTED_CITIES) {
    if (lower.includes(city.toLowerCase())) {
      parsedCriteria.city = city;
      break;
    }
  }
  if (!parsedCriteria.city) {
    for (const [alias, fullCity] of Object.entries(CITY_ALIASES)) {
      if (new RegExp(`\\b${alias}\\b`, 'i').test(lower)) {
        parsedCriteria.city = fullCity;
        break;
      }
    }
  }

  if (/\b(doctor|mbbs|bds|medical|healthcare|nurse|pharma)\b/i.test(lower)) {
    parsedCriteria.profession = 'Medical / Healthcare';
  } else if (/\b(software|developer|programmer|it|computer|cs)\b/i.test(lower)) {
    parsedCriteria.profession = 'Software / IT';
  } else if (/\b(engineer|engineering|civil|electrical|mechanical)\b/i.test(lower)) {
    parsedCriteria.profession = 'Engineering';
  } else if (/\b(teacher|lecturer|professor|education)\b/i.test(lower)) {
    parsedCriteria.profession = 'Education';
  } else if (/\b(business|entrepreneur)\b/i.test(lower)) {
    parsedCriteria.profession = 'Business';
  } else if (/\b(bank|banker|finance|ca|acca)\b/i.test(lower)) {
    parsedCriteria.profession = 'Finance / Banking';
  }

  const hasMatchCriteria = Boolean(
    parsedCriteria.gender || parsedCriteria.city || parsedCriteria.min_age || parsedCriteria.profession
  );

  if (/\b(human|agent|support|admin|live chat|representative|insan|person|talk to someone)\b/i.test(lower)) {
    return { type: 'human_chat' };
  }

  if (hasMatchCriteria) {
    return { type: 'match_query', criteria: parsedCriteria };
  }

  if (/\b(fee|fees|price|pricing|cost|charge|charges|paisa|paise|paisay|1000|1500|2500|300|payment|jazzcash|easypaisa|free)\b/i.test(lower)) {
    return { type: 'faq_fees' };
  }
  if (/\b(privacy|private|photo|photos|pic|pics|tasveer|number|phone|safe|safety|security|cnic|verify|verification|scam|fake)\b/i.test(lower)) {
    return { type: 'faq_privacy' };
  }
  if (/\b(guide|guides|blog|article|articles|tips|question|questions|sawalat|meeting|mulaqat|biodata|nikah|mehr|sunnah)\b/i.test(lower)) {
    return { type: 'faq_guides' };
  }
  if (/\b(how|work|works|register|signup|sign up|create|account|profile|tareeqa|kaise|start|help|assist)\b/i.test(lower)) {
    return { type: 'faq_how' };
  }
  if (/\b(match|matches|rishta|rishtay|find|search|dhund|dhoond|proposal)\b/i.test(lower)) {
    return { type: 'start_match' };
  }

  return { type: 'fallback' };
}

function renderFormattedText(text, isUser) {
  const tokens = String(text || '').split(/(\*\*.*?\*\*|\*[^*\n]+?\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <Text key={idx} style={{ fontWeight: '800', color: Colors.text.primary }}>
          {token.slice(2, -2)}
        </Text>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      return (
        <Text
          key={idx}
          style={{
            fontStyle: 'italic',
            color: isUser ? Colors.white : Colors.slate[300],
          }}
        >
          {token.slice(1, -1)}
        </Text>
      );
    }
    return <Text key={idx}>{token}</Text>;
  });
}

export default function SmartMatchAssistantModal({
  visible,
  onClose,
  onOpenHumanChat,
  navigationRef,
}) {
  const insets = useSafeAreaInsets();
  const { authenticated, contactUnlockFee, contactUnlockOriginalFee } = useAuth();

  const [messages, setMessages] = useState([createWelcomeMessage()]);
  const [flowStep, setFlowStep] = useState('idle');
  const [draftCriteria, setDraftCriteria] = useState({
    gender: '',
    min_age: '',
    max_age: '',
    city: '',
    profession: '',
  });
  const [inputText, setInputText] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [availableHeight, setAvailableHeight] = useState(null);
  const baseScreenHeightRef = useRef(Dimensions.get('window').height);
  const scrollViewRef = useRef(null);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      const kbHeight = e?.endCoordinates?.height || 0;
      const kbScreenY = e?.endCoordinates?.screenY || 0;
      const winHeight = Math.max(baseScreenHeightRef.current, Dimensions.get('window').height);

      setKeyboardVisible(true);
      if (kbScreenY > 200 && kbScreenY < winHeight) {
        setAvailableHeight(kbScreenY);
      } else if (kbHeight > 0) {
        setAvailableHeight(winHeight - kbHeight);
      }
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 80);
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false);
      setAvailableHeight(null);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleCloseModal = () => {
    Keyboard.dismiss();
    onClose();
  };

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleCloseModal();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  useEffect(() => {
    if (visible) {
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [messages, isSearching, visible]);

  if (!visible) {
    return null;
  }

  const modalTopPadding = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 10 : 16
  );

  const appendMessage = (msg) => {
    setMessages((prev) => [
      ...prev,
      {
        ...msg,
        id: `${msg.sender}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      },
    ]);
  };

  const handleReset = () => {
    setDraftCriteria({ gender: '', min_age: '', max_age: '', city: '', profession: '' });
    setFlowStep('idle');
    setMessages([createWelcomeMessage()]);
  };

  const navigateInApp = (routeName, params = undefined) => {
    Keyboard.dismiss();
    onClose();
    try {
      if (navigationRef?.isReady?.()) {
        navigationRef.navigate(routeName, params);
      }
    } catch (e) {
      // ignore navigation errors cleanly
    }
  };

  const handleOpenLinkAction = (action) => {
    if (action.route) {
      navigateInApp(action.route, action.params);
    } else if (action.url) {
      Linking.openURL(action.url).catch(() => {});
    }
  };

  const executeMatchSearch = async (criteria) => {
    setIsSearching(true);
    setFlowStep('results');

    const cleanParams = { per_page: 5 };
    if (criteria.gender) cleanParams.gender = criteria.gender;
    if (criteria.min_age) cleanParams.min_age = criteria.min_age;
    if (criteria.max_age) cleanParams.max_age = criteria.max_age;
    if (criteria.city) cleanParams.city = criteria.city;
    if (criteria.profession) cleanParams.profession = criteria.profession;

    try {
      const [resProfiles, resListings] = await Promise.all([
        profilesApi.search(cleanParams),
        profilesApi.getAssistedListings(cleanParams).catch(() => ({ data: [], meta: { total: 0 } })),
      ]);

      const regular = (resProfiles?.data || []).map((item) => ({
        ...item,
        _type: 'profile',
        _code: item.profile_code,
      }));

      const assisted = (resListings?.data || []).map((item) => ({
        ...item,
        _type: 'assisted',
        _code: item.listing_code,
      }));

      const combined = [...regular, ...assisted].slice(0, 5);
      const totalCount =
        (resProfiles?.meta?.total ?? regular.length) +
        (resListings?.meta?.total ?? assisted.length);

      const summaryParts = [
        criteria.gender === 'female' ? 'Bride (Female)' : criteria.gender === 'male' ? 'Groom (Male)' : 'All Genders',
        criteria.min_age && criteria.max_age ? `Age ${criteria.min_age}–${criteria.max_age}` : criteria.min_age ? `Age ${criteria.min_age}+` : 'Any Age',
        criteria.city ? criteria.city : 'All Cities',
        criteria.profession ? criteria.profession : null,
      ].filter(Boolean);

      if (combined.length > 0) {
        appendMessage({
          sender: 'bot',
          text: `**${totalCount} compatible match${totalCount === 1 ? '' : 'es'}** found for **${summaryParts.join(' • ')}**.\n\nYahan top ${combined.length} verified profiles hain (tap kar ke full biodata dekhein):`,
          profiles: combined,
          totalCount,
          actions: [
            authenticated
              ? { label: 'Open Matches Tab', route: 'MainTabs', params: { screen: 'Matches' } }
              : { label: 'Browse All Matches', route: 'GuestMatches' },
          ],
          chips: [
            { id: 'start_match', label: '🔄 New Match Search' },
            { id: 'faq_how', label: '✨ Proposal Kaise Bhejein?' },
            { id: 'human_chat', label: '💬 Talk to Agent' },
          ],
        });
      } else {
        const retryChips = [];
        if (criteria.city) {
          retryChips.push({
            id: 'retry_any_city',
            label: '🌍 Try All Cities (تمام شہر)',
            payload: { ...criteria, city: '' },
          });
        }
        if (criteria.min_age || criteria.max_age || criteria.profession) {
          retryChips.push({
            id: 'retry_broad',
            label: '🔓 Widen Age & Filters',
            payload: { gender: criteria.gender, min_age: '', max_age: '', city: '', profession: '' },
          });
        }
        retryChips.push({ id: 'start_match', label: '🔄 New Search' });
        retryChips.push({ id: 'human_chat', label: '💬 Ask Matchmaker Agent' });

        appendMessage({
          sender: 'bot',
          text: `Is exact criteria (**${summaryParts.join(' • ')}**) par abhi active profiles kam hain ya nahi mile.\n\nAap city ya age range thori wide kar ke dobara check kar sakte hain, ya hamare matchmaker agent se direct help le sakte hain:`,
          chips: retryChips,
        });
      }
    } catch (err) {
      appendMessage({
        sender: 'bot',
        text: 'Maazrat, matches load karte waqt temporary network error aa gaya. Baraye meherbani dobara try karein ya Matches screen par browse karein.',
        actions: [
          authenticated
            ? { label: 'Open Matches Screen', route: 'MainTabs', params: { screen: 'Matches' } }
            : { label: 'Open Matches Screen', route: 'GuestMatches' },
        ],
        chips: [
          { id: 'start_match', label: '🔄 Try Again' },
          { id: 'human_chat', label: '💬 Live Support' },
        ],
      });
    } finally {
      setIsSearching(false);
    }
  };

  const askGenderStep = () => {
    setFlowStep('gender');
    appendMessage({
      sender: 'bot',
      text: '**Step 1 of 3:** Aap kiska rishta dhoondh rahe hain?',
      chips: [
        { id: 'gender_female', label: '👰 Bride / Girl (لڑکی کا رشتہ)' },
        { id: 'gender_male', label: '🤵 Groom / Boy (لڑکے کا رشتہ)' },
      ],
    });
  };

  const askAgeStep = (genderLabel) => {
    setFlowStep('age');
    appendMessage({
      sender: 'bot',
      text: `Great (${genderLabel})! **Step 2 of 3:** Pasandeeda **Age Range** select karein:`,
      chips: AGE_PRESETS.map((p, idx) => ({
        id: `age_preset_${idx}`,
        label: p.label,
        payload: p,
      })),
    });
  };

  const askCityStep = () => {
    setFlowStep('city');
    appendMessage({
      sender: 'bot',
      text: '**Step 3 of 3:** Kis **City (شہر)** me rishta chahiye? (Ya apna shehar type karein)',
      chips: [
        ...POPULAR_CITIES.map((city) => ({
          id: `city_${city}`,
          label: city,
          payload: city,
        })),
        { id: 'city_any', label: '🌍 Any City (تمام شہر)', payload: '' },
      ],
    });
  };

  const sendFaqResponse = (faqId) => {
    switch (faqId) {
      case 'faq_fees': {
        const feeNum = Math.round(Number(contactUnlockFee ?? 1000));
        const origNum = Math.round(Number(contactUnlockOriginalFee ?? 2500));
        const feeText = `Rs. ${feeNum.toLocaleString('en-US')} PKR${origNum > feeNum ? ` (Introductory Launch Offer — regular Rs. ${origNum.toLocaleString('en-US')})` : ''}`;
        appendMessage({
          sender: 'bot',
          text: `**RaabtaNow Transparent Pricing:**\n• **Account Registration, Search, Shortlist & Rishta Proposals:** 100% **FREE** (koi monthly subscription nahi).\n• **Private Photo Viewing:** Mutual consent & admin quality approval ke baad **100% FREE** (dynamic watermark & screenshot protection ke sath).\n• **Contact Unlock:** Sirf **${feeText}** one-time fee (ya eligible Unlock Credit) — aur woh bhi tab jab **dono families mutually accept** kar lein.`,
          actions: [{ label: 'View Pricing on Website', url: 'https://raabtanow.com/pricing' }],
          chips: [
            { id: 'start_match', label: '🔍 Find Free Matches' },
            { id: 'faq_privacy', label: '🛡️ Privacy & Verification' },
            { id: 'human_chat', label: '💬 Talk to Support' },
          ],
        });
        break;
      }

      case 'faq_privacy':
        appendMessage({
          sender: 'bot',
          text: '**100% Privacy-First Architecture:**\n• **No Public Photos:** Aapki koi photo Google ya public search me show nahi hoti. Approved private photos par dynamic watermark aur screenshot protection hoti hai.\n• **No Public Phone Numbers:** Contact numbers aur emails kabhi show nahi hote jab tak dono sides proposal accept kar ke SMS OTP verify na kar lein.\n• **CNIC Verification:** Fake profiles rokne ke liye NADRA CNIC aur live selfie audit mojood hai.',
          actions: [
            { label: 'Privacy Policy', url: 'https://raabtanow.com/privacy-policy' },
            { label: 'How It Works', url: 'https://raabtanow.com/how-it-works' },
          ],
          chips: [
            { id: 'start_match', label: '🔍 Browse Verified Profiles' },
            { id: 'faq_fees', label: '💰 Check Pricing' },
          ],
        });
        break;

      case 'faq_guides':
        appendMessage({
          sender: 'bot',
          text: '**Pakistani Marriage Guides & Advice:**\nHamare Knowledge Hub me parents aur candidates ke liye detailed articles mojood hain:\n• **First Rishta Meeting:** 25 zaroori sawalat aur red flags\n• **Biodata Creation:** Dignified & safe biodata format\n• **Islamic Guidelines:** Sunnah of Nikah & Haq Mehr',
          actions: [
            { label: 'Open Guides Hub (رہنمائی)', url: 'https://raabtanow.com/guides' },
            { label: '25 Meeting Questions', url: 'https://raabtanow.com/guides/first-rishta-meeting-questions-pakistan' },
          ],
          chips: [
            { id: 'start_match', label: '🔍 Find Matches Now' },
            { id: 'faq_how', label: '✨ How to Register' },
          ],
        });
        break;

      case 'faq_how':
        appendMessage({
          sender: 'bot',
          text: '**RaabtaNow par Rishta kaise dhoondhein (4 Asaan Steps):**\n1. **Free Register Karein** aur apna private biodata & partner preferences save karein.\n2. **Verified Profiles Search Karein** (Age, City, Education, Sect filters ke sath).\n3. **Formal Proposal Bhejein** — doosri family aapka biodata dekh kar accept ya politely decline kar sakti hai.\n4. **Mutual Contact Unlock** — dono ki razamandi aur SMS OTP verification ke baad phone numbers share hote hain.',
          actions: authenticated
            ? [{ label: 'Open My Profile', route: 'MainTabs', params: { screen: 'Profile' } }]
            : [{ label: 'Create Free Account', route: 'Register' }],
          chips: [
            { id: 'start_match', label: '🔍 Try Instant Match Search' },
            { id: 'human_chat', label: '💬 Ask a Question (Live Chat)' },
          ],
        });
        break;

      default:
        appendMessage({
          sender: 'bot',
          text: 'Main aapki kis tarah madad kar sakta hoon? Aap free matches search kar sakte hain ya kisi bhi topic par guidance le sakte hain:',
          chips: STARTER_CHIPS,
        });
    }
  };

  const handleChipClick = (chip) => {
    if (isSearching) return;

    appendMessage({ sender: 'user', text: chip.label });

    if (chip.id === 'human_chat') {
      Keyboard.dismiss();
      onClose();
      onOpenHumanChat();
      return;
    }

    if (chip.id === 'start_match') {
      setDraftCriteria({ gender: '', min_age: '', max_age: '', city: '', profession: '' });
      askGenderStep();
      return;
    }

    if (chip.id === 'gender_female' || chip.id === 'gender_male') {
      const gender = chip.id === 'gender_female' ? 'female' : 'male';
      const next = { ...draftCriteria, gender };
      setDraftCriteria(next);

      if (next.min_age || next.city) {
        executeMatchSearch(next);
      } else {
        askAgeStep(gender === 'female' ? 'Bride / Female' : 'Groom / Male');
      }
      return;
    }

    if (chip.id.startsWith('age_preset_')) {
      const { min, max } = chip.payload;
      const next = { ...draftCriteria, min_age: min, max_age: max };
      setDraftCriteria(next);
      askCityStep();
      return;
    }

    if (chip.id.startsWith('city_')) {
      const city = chip.payload || '';
      const next = { ...draftCriteria, city };
      setDraftCriteria(next);
      executeMatchSearch(next);
      return;
    }

    if ((chip.id === 'retry_any_city' || chip.id === 'retry_broad') && chip.payload) {
      setDraftCriteria(chip.payload);
      executeMatchSearch(chip.payload);
      return;
    }

    if (chip.id.startsWith('faq_')) {
      sendFaqResponse(chip.id);
    }
  };

  const handleSendText = () => {
    const trimmed = inputText.trim();
    if (!trimmed || isSearching) return;

    setInputText('');
    appendMessage({ sender: 'user', text: trimmed });

    if (flowStep === 'city') {
      const matchedCity =
        SUPPORTED_CITIES.find((c) => c.toLowerCase() === trimmed.toLowerCase()) ||
        CITY_ALIASES[trimmed.toLowerCase()];
      if (matchedCity) {
        const next = { ...draftCriteria, city: matchedCity };
        setDraftCriteria(next);
        executeMatchSearch(next);
        return;
      }
      if (/^(any|all|sab|koi bhi)$/i.test(trimmed)) {
        const next = { ...draftCriteria, city: '' };
        setDraftCriteria(next);
        executeMatchSearch(next);
        return;
      }
    }

    const intent = parseUserText(trimmed);

    if (intent.type === 'human_chat') {
      appendMessage({
        sender: 'bot',
        text: 'Zaroor! Neeche button par tap karein to hamara **Human Support Live Chat (Tawk.to)** open ho jayega:',
        chips: [{ id: 'human_chat', label: '💬 Open Human Live Chat Now' }],
      });
      return;
    }

    if (intent.type === 'match_query') {
      const merged = {
        ...draftCriteria,
        ...intent.criteria,
      };
      setDraftCriteria(merged);

      if (!merged.gender) {
        appendMessage({
          sender: 'bot',
          text: `Theek hai (${
            [merged.city, merged.min_age ? `Age ~${merged.min_age}-${merged.max_age}` : null, merged.profession]
              .filter(Boolean)
              .join(', ') || 'Requirement noted'
          })! Bas yeh batayein ke kiska rishta chahiye:`,
          chips: [
            { id: 'gender_female', label: '👰 Bride / Girl (لڑکی)' },
            { id: 'gender_male', label: '🤵 Groom / Boy (لڑکا)' },
          ],
        });
        setFlowStep('gender');
      } else {
        executeMatchSearch(merged);
      }
      return;
    }

    if (intent.type === 'start_match') {
      setDraftCriteria({ gender: '', min_age: '', max_age: '', city: '', profession: '' });
      askGenderStep();
      return;
    }

    if (intent.type.startsWith('faq_')) {
      sendFaqResponse(intent.type);
      return;
    }

    appendMessage({
      sender: 'bot',
      text: 'Main aapki baat poori tarah samajh nahi saka, lekin aap neeche buttons use kar sakte hain ya is tarah likh sakte hain: *"Lahore female 25"* ya *"fees aur privacy batao"*.',
      chips: STARTER_CHIPS,
    });
  };

  return (
    <View
      onLayout={(e) => {
        if (!keyboardVisible) {
          const h = e?.nativeEvent?.layout?.height;
          if (h && h > 400) {
            baseScreenHeightRef.current = h;
          }
        }
      }}
      style={[
        styles.fullScreenContainer,
        {
          paddingTop: modalTopPadding,
          paddingBottom: keyboardVisible ? 0 : Math.max(insets.bottom, 0),
        },
        keyboardVisible && availableHeight
          ? { height: availableHeight, bottom: undefined }
          : { bottom: 0 },
      ]}
    >
      <StatusBar barStyle="light-content" backgroundColor="#6B2F8F" />

      {/* Header */}
      <LinearGradient
        colors={['#6B2F8F', '#B4175A']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <View style={styles.headerLeft}>
          <View style={styles.sparkleBox}>
            <Ionicons name="sparkles" size={18} color={Colors.white} />
          </View>
          <View style={styles.titleContainer}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              RaabtaNow Assistant
            </Text>
            <View style={styles.subtitleRow}>
              <View style={styles.onlineDot} />
              <Text style={styles.headerSubtitle} numberOfLines={1}>
                Free Instant Match &amp; Guidance
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={handleReset}
            style={styles.headerIconBtn}
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            accessibilityLabel="Reset chat"
          >
            <Ionicons name="refresh" size={18} color={Colors.white} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              Keyboard.dismiss();
              onClose();
              onOpenHumanChat();
            }}
            style={styles.agentPillBtn}
            hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            accessibilityLabel="Switch to human live chat"
          >
            <Ionicons name="headset-outline" size={14} color={Colors.white} />
            <Text style={styles.agentPillText}>Agent</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleCloseModal}
            style={styles.headerIconBtn}
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 8 }}
            accessibilityLabel="Close assistant"
          >
            <Ionicons name="close" size={20} color={Colors.white} />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Scrollable Chat Feed */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';

          return (
            <View
              key={msg.id}
              style={[
                styles.messageGroup,
                isUser ? styles.alignEnd : styles.alignStart,
              ]}
            >
              {/* Bubble */}
              <View
                style={[
                  styles.bubble,
                  isUser ? styles.userBubble : styles.botBubble,
                ]}
              >
                <Text
                  style={[
                    styles.bubbleText,
                    isUser ? styles.userBubbleText : styles.botBubbleText,
                  ]}
                >
                  {isUser ? msg.text : renderFormattedText(msg.text, false)}
                </Text>
              </View>

              {/* Profile Result Cards */}
              {msg.profiles && msg.profiles.length > 0 && (
                <View style={styles.cardsWrap}>
                  {msg.profiles.map((prof) => (
                    <TouchableOpacity
                      key={`${prof._type}-${prof._code}`}
                      activeOpacity={0.85}
                      onPress={() => {
                        if (prof._type === 'assisted') {
                          navigateInApp('AssistedDetail', { listingCode: prof._code });
                        } else {
                          navigateInApp('CandidateDetail', { profileCode: prof._code });
                        }
                      }}
                      style={styles.profileCard}
                    >
                      <View style={styles.profileCardHeader}>
                        <View style={styles.profileCodeRow}>
                          <Text style={styles.profileCodeText}>#{prof._code}</Text>
                          {prof._type === 'assisted' ? (
                            <View style={styles.assistedBadge}>
                              <Text style={styles.assistedBadgeText}>Assisted</Text>
                            </View>
                          ) : prof.verifications?.identity_verified ? (
                            <View style={styles.verifiedBadge}>
                              <Ionicons name="shield-checkmark" size={11} color={Colors.emerald[300]} />
                              <Text style={styles.verifiedBadgeText}>ID Verified</Text>
                            </View>
                          ) : null}
                        </View>
                        <Ionicons name="arrow-forward" size={16} color={Colors.slate[400]} />
                      </View>

                      <Text style={styles.profileGenderLine}>
                        {prof.gender === 'male' ? 'Groom (Male)' : 'Bride (Female)'}
                        {prof.age ? ` • ${prof.age} yrs` : ''}
                        {prof.height_formatted ? ` • ${prof.height_formatted}` : ''}
                      </Text>

                      <View style={styles.metaGrid}>
                        {prof.city && (
                          <View style={styles.metaItem}>
                            <Ionicons name="location-outline" size={12} color={Colors.slate[400]} />
                            <Text style={styles.metaText} numberOfLines={1}>
                              {prof.city}
                            </Text>
                          </View>
                        )}
                        {prof.education && (
                          <View style={styles.metaItem}>
                            <Ionicons name="school-outline" size={12} color={Colors.slate[400]} />
                            <Text style={styles.metaText} numberOfLines={1}>
                              {prof.education}
                            </Text>
                          </View>
                        )}
                        {prof.profession && (
                          <View style={styles.metaItem}>
                            <Ionicons name="briefcase-outline" size={12} color={Colors.slate[400]} />
                            <Text style={styles.metaText} numberOfLines={1}>
                              {prof.profession}
                            </Text>
                          </View>
                        )}
                        {prof.religion && (
                          <View style={styles.metaItem}>
                            <Ionicons name="checkmark-circle-outline" size={12} color={Colors.slate[400]} />
                            <Text style={styles.metaText} numberOfLines={1}>
                              {prof.religion}
                              {prof.sect ? ` (${prof.sect})` : ''}
                            </Text>
                          </View>
                        )}
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* Direct Route / URL Action Buttons */}
              {msg.actions && msg.actions.length > 0 && (
                <View style={styles.actionsWrap}>
                  {msg.actions.map((act, idx) => (
                    <TouchableOpacity
                      key={idx}
                      activeOpacity={0.85}
                      onPress={() => handleOpenLinkAction(act)}
                      style={styles.actionPill}
                    >
                      <Text style={styles.actionPillText}>{act.label}</Text>
                      <Ionicons name="arrow-forward" size={13} color={Colors.purple[300]} />
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* Quick Reply Chips */}
              {msg.chips && msg.chips.length > 0 && (
                <View style={styles.chipsWrap}>
                  {msg.chips.map((chip) => (
                    <TouchableOpacity
                      key={chip.id}
                      disabled={isSearching}
                      activeOpacity={0.8}
                      onPress={() => handleChipClick(chip)}
                      style={[styles.chipBtn, isSearching && { opacity: 0.5 }]}
                    >
                      <Text style={styles.chipText}>{chip.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          );
        })}

        {isSearching && (
          <View style={[styles.messageGroup, styles.alignStart]}>
            <View style={[styles.bubble, styles.botBubble]}>
              <Text style={styles.searchingText}>
                Finding matching verified profiles...
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom Input Bar */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.textInput}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Type 'Lahore 25 female' or 'fees'..."
          placeholderTextColor={Colors.slate[500]}
          returnKeyType="send"
          onSubmitEditing={handleSendText}
          editable={!isSearching}
        />
        <TouchableOpacity
          activeOpacity={0.85}
          disabled={!inputText.trim() || isSearching}
          onPress={handleSendText}
          style={[
            styles.sendBtnWrap,
            (!inputText.trim() || isSearching) && { opacity: 0.45 },
          ]}
          accessibilityLabel="Send message"
        >
          <LinearGradient
            colors={['#E11D74', '#7C3AED']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.sendBtn}
          >
            <Ionicons name="send" size={16} color={Colors.white} />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fullScreenContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.navy[950],
    zIndex: 99999,
    elevation: 99999,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  sparkleBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleContainer: {
    flex: 1,
  },
  headerTitle: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#6EE7B7',
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 11,
    fontWeight: '500',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  agentPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  agentPillText: {
    color: Colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  scrollArea: {
    flex: 1,
    backgroundColor: Colors.navy[950],
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 20,
    gap: 14,
  },
  messageGroup: {
    width: '100%',
    gap: 8,
  },
  alignStart: {
    alignItems: 'flex-start',
  },
  alignEnd: {
    alignItems: 'flex-end',
  },
  bubble: {
    maxWidth: '90%',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  userBubble: {
    backgroundColor: Colors.magenta[600],
    borderBottomRightRadius: 4,
  },
  botBubble: {
    backgroundColor: Colors.navy[800],
    borderWidth: 1,
    borderColor: Colors.navy[750],
    borderBottomLeftRadius: 4,
  },
  bubbleText: {
    fontSize: 13,
    lineHeight: 19,
  },
  userBubbleText: {
    color: Colors.white,
    fontWeight: '600',
  },
  botBubbleText: {
    color: Colors.slate[200],
  },
  searchingText: {
    color: Colors.slate[300],
    fontSize: 12,
    fontStyle: 'italic',
  },
  cardsWrap: {
    width: '100%',
    gap: 8,
    marginTop: 2,
  },
  profileCard: {
    backgroundColor: Colors.navy[850],
    borderWidth: 1,
    borderColor: Colors.navy[750],
    borderRadius: 14,
    padding: 12,
  },
  profileCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  profileCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  profileCodeText: {
    color: Colors.brand.purpleDark,
    fontSize: 13.5,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  assistedBadge: {
    backgroundColor: 'rgba(245,158,11,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.35)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  assistedBadgeText: {
    color: Colors.amber[300],
    fontSize: 10,
    fontWeight: '700',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(16,185,129,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.35)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  verifiedBadgeText: {
    color: Colors.emerald[300],
    fontSize: 10,
    fontWeight: '700',
  },
  profileGenderLine: {
    color: Colors.magenta[300],
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    width: '47%',
  },
  metaText: {
    color: Colors.slate[300],
    fontSize: 11,
    flex: 1,
  },
  actionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surface.header,
    borderWidth: 1,
    borderColor: Colors.surface.iconBorder,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  actionPillText: {
    color: Colors.brand.purple,
    fontSize: 12,
    fontWeight: '700',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 2,
  },
  chipBtn: {
    backgroundColor: Colors.navy[800],
    borderWidth: 1,
    borderColor: Colors.navy[750],
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 12,
  },
  chipText: {
    color: Colors.slate[200],
    fontSize: 12,
    fontWeight: '600',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: Colors.navy[900],
    borderTopWidth: 1,
    borderTopColor: Colors.navy[800],
  },
  textInput: {
    flex: 1,
    backgroundColor: Colors.surface.canvas,
    borderWidth: 1.2,
    borderColor: Colors.surface.borderStrong,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    color: Colors.text.primary,
    fontSize: 13.5,
  },
  sendBtnWrap: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  sendBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
