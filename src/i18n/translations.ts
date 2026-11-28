import type { LanguageCode, WorkCategory } from '../types/shramsetu';

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeName: string;
  shortLabel: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en-IN', name: 'English', nativeName: 'English', shortLabel: 'EN' },
  { code: 'hi-IN', name: 'Hindi', nativeName: 'हिन्दी', shortLabel: 'हि' },
  { code: 'kn-IN', name: 'Kannada', nativeName: 'ಕನ್ನಡ', shortLabel: 'ಕ' },
  { code: 'te-IN', name: 'Telugu', nativeName: 'తెలుగు', shortLabel: 'తె' },
  { code: 'ta-IN', name: 'Tamil', nativeName: 'தமிழ்', shortLabel: 'த' },
];

export const WORK_CATEGORIES: WorkCategory[] = [
  'Construction worker',
  'Electrician',
  'Plumber',
  'Painter',
  'Carpenter',
  'Domestic worker',
  'Other',
];

export interface UIStrings {
  tagline: string;
  heroTitle: string;
  heroDesc: string;
  getStarted: string;
  workerLogin: string;
  featuresHeading: string;
  howItWorksHeading: string;
  dashboard: string;
  voiceAssistant: string;
  recordJob: string;
  workdays: string;
  payments: string;
  wageSummary: string;
  workHistory: string;
  profile: string;
  expectedEarnings: string;
  receivedPayments: string;
  outstandingAmount: string;
  speakNow: string;
  tapToSpeak: string;
  listening: string;
  confirmAndSave: string;
  muteVoice: string;
  unmuteVoice: string;
}

export const TRANSLATIONS: Record<LanguageCode, UIStrings> = {
  'en-IN': {
    tagline: 'Your Work. Your Records. Your Rights.',
    heroTitle: 'Speak your work agreement. Track every rupee you earn.',
    heroDesc:
      'ShramSetu helps construction workers, electricians, plumbers, painters, carpenters, and domestic workers record daily wages, completed workdays, and payments using simple voice commands.',
    getStarted: 'Get Started',
    workerLogin: 'Worker Login',
    featuresHeading: 'Built for everyday workers, not office desks',
    howItWorksHeading: 'How ShramSetu works in four clear steps',
    dashboard: 'Dashboard',
    voiceAssistant: 'Voice Assistant',
    recordJob: 'Record Job',
    workdays: 'Workdays',
    payments: 'Payments',
    wageSummary: 'Wage Summary',
    workHistory: 'Work History',
    profile: 'Profile',
    expectedEarnings: 'Total Expected Earnings',
    receivedPayments: 'Total Received Payments',
    outstandingAmount: 'Outstanding Balance',
    speakNow: 'Speak Now',
    tapToSpeak: 'Tap Microphone to Speak',
    listening: 'Listening... Speak clearly',
    confirmAndSave: 'Confirm & Save Record',
    muteVoice: 'Voice On',
    unmuteVoice: 'Voice Muted',
  },
  'hi-IN': {
    tagline: 'आपका काम। आपका रिकॉर्ड। आपका अधिकार।',
    heroTitle: 'अपनी मजदूरी बोलकर दर्ज करें। हर रुपये का हिसाब रखें।',
    heroDesc:
      'श्रमसेतु निर्माण श्रमिकों, इलेक्ट्रीशियन, प्लंबर, पेंटर, बढ़ई और घरेलू कामगारों को आवाज से काम की शर्तें, पूरे किए गए दिन और भुगतान दर्ज करने में मदद करता है।',
    getStarted: 'शुरू करें',
    workerLogin: 'कामगार लॉगिन',
    featuresHeading: 'मेहनतकश कामगारों के लिए सरल और भरोसेमंद',
    howItWorksHeading: 'चार आसान चरणों में श्रमसेतु का उपयोग करें',
    dashboard: 'डैशबोर्ड',
    voiceAssistant: 'आवाज़ सहायक',
    recordJob: 'नया काम दर्ज करें',
    workdays: 'कार्य दिवस',
    payments: 'भुगतान',
    wageSummary: 'वेतन सारांश',
    workHistory: 'काम का इतिहास',
    profile: 'प्रोफ़ाइल',
    expectedEarnings: 'कुल अपेक्षित कमाई',
    receivedPayments: 'कुल प्राप्त भुगतान',
    outstandingAmount: 'बकाया राशि',
    speakNow: 'अभी बोलें',
    tapToSpeak: 'बोलने के लिए माइक दबाएं',
    listening: 'सुन रहा है... स्पष्ट बोलें',
    confirmAndSave: 'पुष्टि करें और सहेजें',
    muteVoice: 'आवाज़ चालू',
    unmuteVoice: 'आवाज़ बंद',
  },
  'kn-IN': {
    tagline: 'ನಿಮ್ಮ ಕೆಲಸ. ನಿಮ್ಮ ದಾಖಲೆ. ನಿಮ್ಮ ಹಕ್ಕು.',
    heroTitle: 'ನಿಮ್ಮ ಕೆಲಸದ ವಿವರಗಳನ್ನು ಮಾತಿನಲ್ಲೇ ದಾಖಲಿಸಿ. ಪ್ರತಿ ರೂಪಾಯಿ ಲೆಕ್ಕ ಇಡಿ.',
    heroDesc:
      'ಕಟ್ಟಡ ಕಾರ್ಮಿಕರು, ಎಲೆಕ್ಟ್ರಿಷಿಯನ್‌ಗಳು, ಪ್ಲಂಬರ್‌ಗಳು, ಪೇಂಟರ್‌ಗಳು, ಬಡಗಿಗಳು ಮತ್ತು ಮನೆಗೆಲಸದವರು ದಿನಗೂಲಿ, ಕೆಲಸದ ದಿನಗಳು ಮತ್ತು ಹಣದ ಲೆಕ್ಕವನ್ನು ಧ್ವನಿಯ ಮೂಲಕ ಸುಲಭವಾಗಿ ದಾಖಲಿಸಬಹುದು.',
    getStarted: 'ಪ್ರಾರಂಭಿಸಿ',
    workerLogin: 'ಕಾರ್ಮಿಕ ಲಾಗಿನ್',
    featuresHeading: 'ದೈನಂದಿನ ಕಾರ್ಮಿಕರಿಗಾಗಿ ಸರಳ ಮತ್ತು ಸ್ಪಷ್ಟ ವಿನ್ಯಾಸ',
    howItWorksHeading: 'ನಾಲ್ಕು ಸುಲಭ ಹಂತಗಳಲ್ಲಿ ಶ್ರಮಸೇತು ಬಳಸಿ',
    dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    voiceAssistant: 'ಧ್ವನಿ ಸಹಾಯಕ',
    recordJob: 'ಹೊಸ ಕೆಲಸ ದಾಖಲಿಸಿ',
    workdays: 'ಕೆಲಸದ ದಿನಗಳು',
    payments: 'ಪಾವತಿಗಳು',
    wageSummary: 'ವೇತನ ಸಾರಾಂಶ',
    workHistory: 'ಕೆಲಸದ ಇತಿಹಾಸ',
    profile: 'ಪ್ರೊಫೈಲ್',
    expectedEarnings: 'ಒಟ್ಟು ನಿರೀಕ್ಷಿತ ಗಳಿಕೆ',
    receivedPayments: 'ಒಟ್ಟು ಸ್ವೀಕರಿಸಿದ ಹಣ',
    outstandingAmount: 'ಬಾಕಿ ಮೊತ್ತ',
    speakNow: 'ಈಗ ಮಾತನಾಡಿ',
    tapToSpeak: 'ಮಾತನಾಡಲು ಮೈಕ್ ಒತ್ತಿ',
    listening: 'ಆಲಿಸುತ್ತಿದೆ... ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ',
    confirmAndSave: 'ಖಚಿತಪಡಿಸಿ ಮತ್ತು ಉಳಿಸಿ',
    muteVoice: 'ಧ್ವನಿ ಆನ್',
    unmuteVoice: 'ಧ್ವನಿ ಮ್ಯೂಟ್',
  },
  'te-IN': {
    tagline: 'మీ పని. మీ రికార్డులు. మీ హక్కులు.',
    heroTitle: 'మీ పని వివరాలను మాటతో నమోదు చేయండి. ప్రతి రూపాయి లెక్క ఉంచండి.',
    heroDesc:
      'నిర్మాణ కార్మికులు, ఎలక్ట్రీషియన్లు, ప్లంబర్లు, పెయింటర్లు, కార్పెంటర్లు మరియు గృహ కార్మికులు తమ రోజువారీ కూలీ, పని దినాలు మరియు చెల్లింపులను వాయిస్ ద్వారా సులభంగా నమోదు చేసుకోవచ్చు.',
    getStarted: 'ప్రారంభించండి',
    workerLogin: 'కార్మికుల లాగిన్',
    featuresHeading: 'రోజువారీ కార్మికుల కోసం సులభమైన సాధనం',
    howItWorksHeading: 'నాలుగు సులభ దశల్లో శ్రమసేతు పనిచేసే విధానం',
    dashboard: 'డ్యాష్‌బోర్డ్',
    voiceAssistant: 'వాయిస్ సహాయకుడు',
    recordJob: 'పని నమోదు',
    workdays: 'పని దినాలు',
    payments: 'చెల్లింపులు',
    wageSummary: 'వేతన సారాంశం',
    workHistory: 'పని చరిత్ర',
    profile: 'ప్రొఫైల్',
    expectedEarnings: 'మొత్తం ఆశించిన సంపాదన',
    receivedPayments: 'అందుకున్న చెల్లింపులు',
    outstandingAmount: 'బాకీ ఉన్న మొత్తం',
    speakNow: 'ఇప్పుడు మాట్లాడండి',
    tapToSpeak: 'మాట్లాడటానికి మైక్ నొక్కండి',
    listening: 'వింటోంది... స్పష్టంగా మాట్లాడండి',
    confirmAndSave: 'నిర్ధారించి సేవ్ చేయండి',
    muteVoice: 'వాయిస్ ఆన్',
    unmuteVoice: 'వాయిస్ మ్యూట్',
  },
  'ta-IN': {
    tagline: 'உங்கள் வேலை. உங்கள் பதிவுகள். உங்கள் உரிமைகள்.',
    heroTitle: 'உங்கள் வேலை விவரங்களைப் பேசி பதிவு செய்யுங்கள். ஒவ்வொரு ரூபாயையும் கணக்கிடுங்கள்.',
    heroDesc:
      'கட்டுமானத் தொழிலாளர்கள், எலக்ட்ரீஷியன்கள், பிளம்பர்கள், பெயிண்டர்கள், தச்சர்கள் மற்றும் வீட்டுப் பணியாளர்கள் தினக்கூலி, வேலை நாட்கள் மற்றும் பணப் பரிவர்த்தனைகளைக் குரல் மூலம் எளிதாகப் பதிவு செய்யலாம்.',
    getStarted: 'தொடங்குங்கள்',
    workerLogin: 'தொழிலாளர் உள்நுழைவு',
    featuresHeading: 'அன்றாடத் தொழிலாளர்களுக்காக எளிமையான வடிவமைப்பு',
    howItWorksHeading: 'நான்கு எளிய படிகளில் ஷரம்சேது செயல்படும் விதம்',
    dashboard: 'முகப்பு பலகை',
    voiceAssistant: 'குரல் உதவியாளர்',
    recordJob: 'வேலை பதிவு',
    workdays: 'வேலை நாட்கள்',
    payments: 'பணம் பெற்றவை',
    wageSummary: 'சம்பள விவரம்',
    workHistory: 'வேலை வரலாறு',
    profile: 'சுயவிவரம்',
    expectedEarnings: 'மொத்த எதிர்பார்க்கப்படும் வருமானம்',
    receivedPayments: 'பெற்ற மொத்த தொகை',
    outstandingAmount: 'நிலுவைத் தொகை',
    speakNow: 'இப்போது பேசுங்கள்',
    tapToSpeak: 'பேச மைக்கைத் தட்டவும்',
    listening: 'கேட்கிறது... தெளிவாகப் பேசுங்கள்',
    confirmAndSave: 'உறுதிசெய்து சேமிக்கவும்',
    muteVoice: 'குரல் இயக்கம்',
    unmuteVoice: 'குரல் நிறுத்தம்',
  },
};

export function formatRupees(amount: number | null | undefined): string {
  const safe = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  return `₹${safe.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}
