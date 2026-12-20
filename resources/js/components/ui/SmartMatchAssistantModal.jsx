import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  Send,
  Sparkles,
  Search,
  RotateCcw,
  ShieldCheck,
  MapPin,
  GraduationCap,
  Briefcase,
  ArrowRight,
  Headset,
  CheckCircle2,
} from 'lucide-react';
import { searchProfiles } from '../../api/discovery';
import { searchAssistedListings } from '../../api/listings';
import { useUnlockPricing } from '../../hooks/useUnlockPricing';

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

/**
 * Safely renders simple **bold** and *italic* markdown segments in React without dangerouslySetInnerHTML.
 */
function renderFormattedText(text) {
  const tokens = String(text || '').split(/(\*\*.*?\*\*|\*[^*\n]+?\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={idx} className="font-bold">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      return (
        <em key={idx} className="italic opacity-90">
          {token.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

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
    text: 'Assalam-o-Alaikum! Welcome to RaabtaNow Assistant.\n\nMain aapko yahan **bilkul free** me suitable rishta matches dhoondh kar de sakta hoon aur platform ki mukammal guidance bhi de sakta hoon.\n\nNeeche se koi option select karein ya apni requirement type karein (jaise: *"Lahore 25 female"* ya *"fees kitni hai"*).',
    chips: STARTER_CHIPS,
  };
}

/**
 * Lightweight natural-language parser for English & Roman Urdu queries.
 */
function parseUserText(rawText) {
  const text = rawText.trim();
  const lower = text.toLowerCase();

  // Check for FAQ / guidance intents first unless clear match criteria are provided
  const parsedCriteria = {};

  // Detect gender
  if (/\b(female|girl|girls|bride|bridal|woman|women|lady|ladies|larki|ladki|beti|behn|sister|dulhan)\b/i.test(lower)) {
    parsedCriteria.gender = 'female';
  } else if (/\b(male|boy|boys|groom|man|men|larka|ladka|beta|bhai|brother|dulha)\b/i.test(lower)) {
    parsedCriteria.gender = 'male';
  }

  // Detect age range e.g. "22-28" or "22 to 28"
  const rangeMatch = lower.match(/\b(1[89]|[2-7]\d)\s*(?:-|to|se)\s*(1[89]|[2-7]\d)\b/i);
  if (rangeMatch) {
    const a = parseInt(rangeMatch[1], 10);
    const b = parseInt(rangeMatch[2], 10);
    parsedCriteria.min_age = Math.min(a, b);
    parsedCriteria.max_age = Math.max(a, b);
  } else {
    // Detect single age e.g. "25" or "25 yrs" or "25 saal"
    const singleAgeMatch = lower.match(/\b(1[89]|[2-6]\d)(?:\s*(?:yrs?|years?|saal|age))?\b/i);
    if (singleAgeMatch) {
      const ageNum = parseInt(singleAgeMatch[1], 10);
      // Avoid confusing "300" or "2500" with age
      if (!/\b(300|1000|1500|2500)\b/.test(lower) && ageNum >= 18 && ageNum <= 70) {
        parsedCriteria.min_age = Math.max(18, ageNum - 2);
        parsedCriteria.max_age = Math.min(80, ageNum + 2);
      }
    }
  }

  // Detect city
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

  // Detect profession hint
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

  // Explicit human chat / agent request
  if (/\b(human|agent|support|admin|live chat|representative|insan|person|talk to someone)\b/i.test(lower)) {
    return { type: 'human_chat' };
  }

  if (hasMatchCriteria) {
    return { type: 'match_query', criteria: parsedCriteria };
  }

  // Guidance intents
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

export default function SmartMatchAssistantModal({ isOpen, onClose, onOpenHumanChat }) {
  const { feeLabel, originalFeeLabel, hasDiscount } = useUnlockPricing();
  const [messages, setMessages] = useState([createWelcomeMessage()]);
  const [flowStep, setFlowStep] = useState('idle'); // 'idle' | 'gender' | 'age' | 'city' | 'results'
  const [draftCriteria, setDraftCriteria] = useState({
    gender: '',
    min_age: '',
    max_age: '',
    city: '',
    profession: '',
  });
  const [inputText, setInputText] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll to latest message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isSearching, isOpen]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const appendMessage = (msg) => {
    setMessages((prev) => [...prev, { ...msg, id: `${msg.sender}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` }]);
  };

  const handleReset = () => {
    setDraftCriteria({ gender: '', min_age: '', max_age: '', city: '', profession: '' });
    setFlowStep('idle');
    setMessages([createWelcomeMessage()]);
  };

  const buildSearchPageUrl = (criteria) => {
    const params = new URLSearchParams();
    if (criteria.gender) params.set('gender', criteria.gender);
    if (criteria.min_age) params.set('min_age', String(criteria.min_age));
    if (criteria.max_age) params.set('max_age', String(criteria.max_age));
    if (criteria.city) params.set('city', criteria.city);
    if (criteria.profession) params.set('profession', criteria.profession);
    const qs = params.toString();
    return qs ? `/search?${qs}` : '/search';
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
        searchProfiles(cleanParams),
        searchAssistedListings(cleanParams).catch(() => ({ data: [], meta: { total: 0 } })),
      ]);

      const regular = (resProfiles?.data || []).map((item) => ({
        ...item,
        _type: 'profile',
        _code: item.profile_code,
        _link: `/profiles/${item.profile_code}`,
      }));

      const assisted = (resListings?.data || []).map((item) => ({
        ...item,
        _type: 'assisted',
        _code: item.listing_code,
        _link: `/listings/${item.listing_code}`,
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
          text: `**${totalCount} compatible match${totalCount === 1 ? '' : 'es'}** found for **${summaryParts.join(' • ')}**.\n\nYahan top ${combined.length} verified profiles hain (privacy ke liye naam, number aur photo hidden rakhi gayi hain):`,
          profiles: combined,
          searchUrl: buildSearchPageUrl(criteria),
          totalCount,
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
        text: 'Maazrat, matches load karte waqt temporary network error aa gaya. Baraye meherbani dobara try karein ya Search Page par browse karein.',
        links: [{ label: 'Open Search Page', to: buildSearchPageUrl(criteria) }],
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
      case 'faq_fees':
        appendMessage({
          sender: 'bot',
          text: `**RaabtaNow Transparent Pricing:**\n• **Account Registration, Search, Shortlist & Rishta Proposals:** 100% **FREE** (koi monthly subscription nahi).\n• **Private Photo Viewing:** Mutual consent & admin quality approval ke baad **100% FREE** (dynamic watermark & screenshot protection ke sath).\n• **Contact Unlock:** Sirf **${feeLabel} PKR**${hasDiscount ? ` (Introductory Launch Offer — regular ${originalFeeLabel})` : ''} one-time fee (ya eligible Unlock Credit) — aur woh bhi tab jab **dono families mutually accept** kar lein.`,
          links: [{ label: 'View Full Pricing Details', to: '/pricing' }],
          chips: [
            { id: 'start_match', label: '🔍 Find Free Matches' },
            { id: 'faq_privacy', label: '🛡️ Privacy & Verification' },
            { id: 'human_chat', label: '💬 Talk to Support' },
          ],
        });
        break;

      case 'faq_privacy':
        appendMessage({
          sender: 'bot',
          text: '**100% Privacy-First Architecture:**\n• **No Public Photos:** Aapki koi photo Google ya public search me show nahi hoti. Approved private photos par dynamic watermark aur screenshot protection hoti hai.\n• **No Public Phone Numbers:** Contact numbers aur emails kabhi show nahi hote jab tak dono sides proposal accept kar ke SMS OTP verify na kar lein.\n• **CNIC Verification:** Fake profiles rokne ke liye NADRA CNIC aur live selfie audit mojood hai.',
          links: [
            { label: 'Read Privacy Policy', to: '/privacy-policy' },
            { label: 'How It Works', to: '/how-it-works' },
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
          links: [
            { label: 'Open Guides Hub (رہنمائی)', to: '/guides' },
            { label: '25 First Rishta Meeting Questions', to: '/guides/first-rishta-meeting-questions-pakistan' },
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
          links: [
            { label: 'Create Free Account', to: '/register' },
            { label: 'Step-by-Step Visual Guide', to: '/how-it-works' },
          ],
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

    // Echo user's choice cleanly
    appendMessage({ sender: 'user', text: chip.label });

    if (chip.id === 'human_chat') {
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

      // If user already gave age & city earlier via free text, skip straight to search!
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

  const handleSendText = (e) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || isSearching) return;

    setInputText('');
    appendMessage({ sender: 'user', text: trimmed });

    // If user is currently on the City step and typed a city name directly
    if (flowStep === 'city') {
      const matchedCity = SUPPORTED_CITIES.find((c) => c.toLowerCase() === trimmed.toLowerCase()) ||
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
        text: 'Zaroor! Neeche button par click karein to hamara **Human Support Live Chat (Tawk.to)** open ho jayega:',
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
          text: `Theek hai (${[merged.city, merged.min_age ? `Age ~${merged.min_age}-${merged.max_age}` : null, merged.profession].filter(Boolean).join(', ') || 'Requirement noted'})! Bas yeh batayein ke kiska rishta chahiye:`,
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

    // Fallback helpful prompt
    appendMessage({
      sender: 'bot',
      text: 'Main aapki baat poori tarah samajh nahi saka, lekin aap neeche buttons use kar sakte hain ya is tarah likh sakte hain: *"Lahore female 25"* ya *"fees aur privacy batao"*.',
      chips: STARTER_CHIPS,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="RaabtaNow Smart Match and Guidance Assistant"
      className="fixed inset-2 sm:inset-auto sm:right-6 sm:bottom-6 z-50 sm:w-[400px] sm:max-w-[calc(100vw-3rem)] sm:h-[min(620px,calc(100dvh-3rem))] flex flex-col bg-navy-900 border border-slate-750 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden print:hidden"
    >
      {/* Top Gradient Header */}
      <div className="shrink-0 bg-gradient-to-r from-magenta-600 via-pink-600 to-purple-600 px-4 py-3.5 flex items-center justify-between gap-3 shadow-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-white" data-keep-white="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-white leading-tight truncate" data-keep-white="true">
              RaabtaNow Assistant
            </h2>
            <p className="text-[11px] text-white/90 truncate flex items-center gap-1" data-keep-white="true">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 inline-block shrink-0" />
              <span>Free Instant Match &amp; Guidance</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            title="Start New Search / Reset Chat"
            aria-label="Reset chat"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            data-keep-white="true"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenHumanChat();
            }}
            title="Switch to Live Human Support (Tawk.to)"
            aria-label="Open human live support chat"
            className="px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
            data-keep-white="true"
          >
            <Headset className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Agent</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Close Assistant"
            aria-label="Close assistant"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white transition-colors cursor-pointer"
            data-keep-white="true"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Chat Messages Area */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 sm:p-4 space-y-4 overscroll-contain bg-navy-950/60">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-2`}
            >
              {/* Message Bubble */}
              <div
                className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed whitespace-pre-line shadow-sm ${
                  isUser
                    ? 'bg-magenta-600 text-white rounded-br-sm font-medium'
                    : 'bg-navy-800 border border-slate-750 text-slate-200 rounded-bl-sm'
                }`}
                data-keep-white={isUser ? 'true' : undefined}
              >
                <span>{isUser ? msg.text : renderFormattedText(msg.text)}</span>
              </div>

              {/* Matched Profile Cards inside Chat */}
              {msg.profiles && msg.profiles.length > 0 && (
                <div className="w-full space-y-2 pt-0.5">
                  {msg.profiles.map((prof) => (
                    <Link
                      key={`${prof._type}-${prof._code}`}
                      to={prof._link}
                      onClick={onClose}
                      className="block bg-navy-800 hover:bg-navy-850 border border-slate-750 hover:border-magenta-500/60 rounded-xl p-3 transition-all shadow-sm group"
                    >
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-xs font-extrabold text-white">
                              #{prof._code}
                            </span>
                            {prof._type === 'assisted' ? (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                                Assisted
                              </span>
                            ) : prof.verifications?.identity_verified ? (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold">
                                <ShieldCheck className="w-3 h-3" />
                                <span>ID Verified</span>
                              </span>
                            ) : null}
                          </div>
                          <p className="text-xs font-semibold text-magenta-400 mt-0.5 capitalize">
                            {prof.gender === 'male' ? 'Groom (Male)' : 'Bride (Female)'}
                            {prof.age ? ` • ${prof.age} yrs` : ''}
                            {prof.height_formatted ? ` • ${prof.height_formatted}` : ''}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-magenta-400 group-hover:translate-x-0.5 transition-all shrink-0 mt-0.5" />
                      </div>

                      <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] text-slate-300">
                        {prof.city && (
                          <span className="inline-flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{prof.city}</span>
                          </span>
                        )}
                        {prof.education && (
                          <span className="inline-flex items-center gap-1 truncate">
                            <GraduationCap className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{prof.education}</span>
                          </span>
                        )}
                        {prof.profession && (
                          <span className="inline-flex items-center gap-1 truncate">
                            <Briefcase className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{prof.profession}</span>
                          </span>
                        )}
                        {prof.religion && (
                          <span className="inline-flex items-center gap-1 truncate">
                            <CheckCircle2 className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">
                              {prof.religion}{prof.sect ? ` (${prof.sect})` : ''}
                            </span>
                          </span>
                        )}
                      </div>
                    </Link>
                  ))}

                  {msg.searchUrl && (
                    <Link
                      to={msg.searchUrl}
                      onClick={onClose}
                      className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-gradient-to-r from-magenta-600 to-purple-600 text-white text-xs font-bold shadow-md hover:opacity-95 transition-opacity"
                      data-keep-white="true"
                    >
                      <Search className="w-3.5 h-3.5" />
                      <span>
                        See All {msg.totalCount > 5 ? `${msg.totalCount} ` : ''}Matches on Search Page
                      </span>
                    </Link>
                  )}
                </div>
              )}

              {/* Direct Page Links (Guides, Pricing, Register) */}
              {msg.links && msg.links.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {msg.links.map((lnk) => (
                    <Link
                      key={lnk.to}
                      to={lnk.to}
                      onClick={onClose}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-600/15 hover:bg-purple-600/25 border border-purple-500/35 text-purple-300 text-xs font-semibold transition-colors"
                    >
                      <span>{lnk.label}</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  ))}
                </div>
              )}

              {/* Clickable Quick Reply Chips */}
              {msg.chips && msg.chips.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5 max-w-full">
                  {msg.chips.map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      disabled={isSearching}
                      onClick={() => handleChipClick(chip)}
                      className="px-2.5 py-1.5 rounded-xl bg-navy-800 hover:bg-magenta-600/15 border border-slate-750 hover:border-magenta-500/50 text-slate-200 hover:text-magenta-300 text-[11px] sm:text-xs font-medium transition-all cursor-pointer disabled:opacity-50 text-left"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* Typing / Searching Indicator */}
        {isSearching && (
          <div className="flex items-start">
            <div className="bg-navy-800 border border-slate-750 rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs text-slate-300 inline-flex items-center gap-2">
              <span className="flex gap-1">
                <span className="w-1.5 h-1.5 bg-magenta-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 bg-magenta-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-magenta-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </span>
              <span>Finding matching verified profiles...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Input Bar */}
      <form
        onSubmit={handleSendText}
        className="shrink-0 p-2.5 sm:p-3 bg-navy-900 border-t border-slate-750 flex items-center gap-2"
      >
        <input
          ref={inputRef}
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Type e.g. 'Lahore 25 female' or 'fees'..."
          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-navy-800 border border-slate-750 text-white placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-magenta-500 transition-colors"
        />
        <button
          type="submit"
          disabled={!inputText.trim() || isSearching}
          aria-label="Send message"
          className="p-2.5 rounded-xl bg-gradient-to-r from-magenta-600 to-purple-600 text-white shadow-md disabled:opacity-40 hover:opacity-95 active:scale-95 transition-all shrink-0 cursor-pointer"
          data-keep-white="true"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
