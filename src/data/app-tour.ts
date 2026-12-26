import type { AppLanguage } from '@/i18n/translations';
import type { AppIconName } from '@/components/app-icon';

export interface TourStep {
  id: string;
  icon: AppIconName;
  tone: 'primary' | 'veg' | 'info' | 'egg';
  title: string;
  summary: string;
  highlight: string;
}

export interface TourStrings {
  badge: string;
  next: string;
  back: string;
  skip: string;
  finish: string;
  stepOf: (current: number, total: number) => string;
  steps: TourStep[];
}

const EN_TOUR: TourStrings = {
  badge: 'QUICK TOUR',
  next: 'Next',
  back: 'Back',
  skip: 'Skip Tour',
  finish: 'Start Using Nourish',
  stepOf: (current, total) => `Step ${current} of ${total}`,
  steps: [
    {
      id: 'home',
      icon: 'home',
      tone: 'primary',
      title: 'Your Calm Home Summary',
      summary:
        'See when the next feed is due right at the top. Track today’s milk totals, diaper counts, Vitamin D3 drops, and your daily water glasses.',
      highlight: 'Next feed status always sits front and center.',
    },
    {
      id: 'timer',
      icon: 'play',
      tone: 'primary',
      title: 'Background Nursing Timer',
      summary:
        'Start Left or Right side and lock your phone or open another app — the timer keeps counting accurately and shows a quiet reminder in your notification bar.',
      highlight: 'Includes clear labels for burping, spit-up, and mood.',
    },
    {
      id: 'diapers',
      icon: 'water',
      tone: 'info',
      title: 'Optional Diaper Checks & Guide',
      summary:
        'Count wet (pee) and dirty (poop) diapers to reassure yourself that baby is drinking enough milk. Turn diaper logs on or off anytime in Baby Settings.',
      highlight: 'Step-by-step “How to Change a Diaper” guide included.',
    },
    {
      id: 'meals',
      icon: 'meals',
      tone: 'veg',
      title: '0–4 Years Meal Plans & Photos',
      summary:
        'Explore South Indian, North Indian, Vegetarian, Egg, and Non-Veg meals with full vitamins and minerals. Check off each cooking step as you prepare.',
      highlight: 'Built-in interactive cooking checklist and timer.',
    },
    {
      id: 'assistant',
      icon: 'sparkles',
      tone: 'egg',
      title: 'Care Assistant & My Kitchen',
      summary:
        'Tap “Pick Kitchen Items” (or “Pantry” in chat) to choose vegetables, grains, or proteins at home and get age-safe recipes. Connect an optional free Gemini API key in Baby Settings.',
      highlight: 'Free Gemini key optional · Zero personal names sent.',
    },
    {
      id: 'settings',
      icon: 'moon',
      tone: 'info',
      title: 'Comfort Mode, Language & Backup',
      summary:
        'Switch to soft 3 AM Night mode for late feeds, pick your Indian language, enable gentle reminders, export backups, or replay this tour anytime.',
      highlight: '100% stored privately on your phone — no login needed.',
    },
  ],
};

const TA_TOUR: TourStrings = {
  badge: 'விரைவு வழிகாட்டி',
  next: 'அடுத்து',
  back: 'பின்புறம்',
  skip: 'தவிர்',
  finish: 'பயன்படுத்த தொடங்கு',
  stepOf: (current, total) => `படி ${current} / ${total}`,
  steps: [
    {
      id: 'home',
      icon: 'home',
      tone: 'primary',
      title: 'அமைதியான முகப்புத் திரை',
      summary:
        'அடுத்த பால் நேரம் எப்போது என்பதை முதலிடத்திலேயே பாருங்கள். இடது/வலது சமநிலை ஏன் முக்கியம் என்பதையும் உங்கள் தினசரி தண்ணீர் & ஓய்வு குறிப்புகளையும் இங்கே பார்க்கலாம்.',
      highlight: 'அடுத்த ஊட்ட நிலை எப்போதும் மேலேயே தெரியும்.',
    },
    {
      id: 'timer',
      icon: 'play',
      tone: 'primary',
      title: 'பின்னணியில் இயங்கும் டைமர்',
      summary:
        'இடது அல்லது வலது பக்கத்தைத் தொடங்கி போனை பூட்டினாலும் அல்லது வேறு செயலியைத் திறந்தாலும் டைமர் தொடர்ந்து ஓடும்; அறிவிப்புப் பட்டியிலும் காட்டும்.',
      highlight: 'ஏப்பம், பால் கக்குதல், மனநிலை எளிமையாகப் பதிவு செய்யலாம்.',
    },
    {
      id: 'diapers',
      icon: 'water',
      tone: 'info',
      title: 'விருப்ப டயப்பர் பதிவு & வழிகாட்டி',
      summary:
        'குழந்தை போதிய பால் குடிக்கிறதா என்பதை அறிய ஈர மற்றும் மல டயப்பர்களைக் கணக்கிடுங்கள். தேவையில்லை என்றால் அமைப்புகளில் இதை அணைத்து வைக்கலாம்.',
      highlight: 'டயப்பர் மாற்றுவது எப்படி என்ற முழு வழிகாட்டியும் உள்ளது.',
    },
    {
      id: 'meals',
      icon: 'meals',
      tone: 'veg',
      title: '0–4 வயது உணவுத் திட்டம் & படங்கள்',
      summary:
        'தென் இந்திய, வட இந்திய சைவ, முட்டை மற்றும் அசைவ உணவுகளை படங்கள் மற்றும் ஊட்டச்சத்துக்களுடன் பாருங்கள். சமையல் படிகளை ஒன்றொன்றாக டிக் செய்யலாம்.',
      highlight: 'சமையல் நேர டைமரும் உள்ளடக்கப்பட்டுள்ளது.',
    },
    {
      id: 'assistant',
      icon: 'sparkles',
      tone: 'egg',
      title: 'உதவியாளர் & என் சமையலறை',
      summary:
        'வீட்டில் உள்ள காய்கறிகள், தானியங்கள் அல்லது அசைவப் பொருட்களைத் தேர்ந்தெடுத்தால் குழந்தையின் வயதிற்கேற்ற சத்தான சமையல் குறிப்புகளை வழங்கும்.',
      highlight: 'தமிழில் மென்மையான, தெளிவான பதில்கள் கிடைக்கும்.',
    },
    {
      id: 'settings',
      icon: 'moon',
      tone: 'info',
      title: 'இரவு பயன்முறை, மொழி & காப்பு',
      summary:
        'இரவு ஊட்டத்திற்கு மென்மையான 3 AM இரவு பயன்முறையைப் பயன்படுத்துங்கள். மொழி மாற்றம், நினைவூட்டல்கள் மற்றும் இந்த வழிகாட்டியை எப்போது வேண்டுமானாலும் மீண்டும் பார்க்கலாம்.',
      highlight: 'அனைத்து தரவும் உங்கள் போனில் மட்டுமே பாதுகாப்பாக இருக்கும்.',
    },
  ],
};

function makeRegionalTour(
  badge: string,
  next: string,
  back: string,
  skip: string,
  finish: string,
  stepWord: string
): TourStrings {
  return {
    ...EN_TOUR,
    badge,
    next,
    back,
    skip,
    finish,
    stepOf: (c, total) => `${stepWord} ${c} / ${total}`,
  };
}

export const APP_TOUR_BY_LANG: Record<AppLanguage, TourStrings> = {
  en: EN_TOUR,
  ta: TA_TOUR,
  te: {
    ...makeRegionalTour('త్వరిత గైడ్', 'తరువాత', 'వెనుకకు', 'దాటవేయి', 'ప్రారంభించండి', 'దశ'),
    steps: [
      {
        ...EN_TOUR.steps[0],
        title: 'హోమ్ డాష్‌బోర్డ్',
        summary: 'తదుపరి పాలు ఎప్పుడు ఇవ్వాలో పైనే కనిపిస్తుంది. ఎడమ/కుడి సమతుల్యత మరియు మీ రోజువారీ నీరు, విశ్రాంతిని ట్రాక్ చేయండి.',
        highlight: 'తదుపరి పాలు ఎప్పుడూ పైనే కనిపిస్తాయి.',
      },
      {
        ...EN_TOUR.steps[1],
        title: 'బ్యాక్‌గ్రౌండ్ నర్సింగ్ టైమర్',
        summary: 'ఫోన్ లాక్ చేసినా టైమర్ ఆగకుండా పనిచేస్తుంది. తేనుపు, పాలు కక్కడము మరియు పాప మూడ్ సులభంగా నమోదు చేయండి.',
        highlight: 'స్పష్టమైన లేబుళ్ళతో సులభమైన లాగింగ్.',
      },
      {
        ...EN_TOUR.steps[2],
        title: 'డైపర్ లాగ్స్ & గైడ్',
        summary: 'తగినంత పాలు తాగుతున్నారో తెలుసుకోవడానికి తడి/మల డైపర్లను లెక్కించండి. కావాలంటే సెట్టింగుల్లో ఆఫ్ చేయవచ్చు.',
        highlight: 'డైపర్ మార్చే దశలవారీ గైడ్ ఉంది.',
      },
      {
        ...EN_TOUR.steps[3],
        title: '0–4 సం. ఆహార ప్రణాళిక',
        summary: 'దక్షిణ & ఉత్తర భారత శాకాహార, గుడ్డు, మాంసాహార వంటకాలను ఫోటోలు మరియు పోషకాలతో చూడండి.',
        highlight: 'వంట దశల చెక్‌లిస్ట్ & టైమర్.',
      },
      {
        ...EN_TOUR.steps[4],
        title: 'సంరక్షణ సహాయకుడు & నా వంటగది',
        summary: 'ఇంట్లో ఉన్న పదార్థాలను ఎంచుకుని వయస్సుకు తగిన వంటకాలను తెలుసుకోండి. ఉచిత Gemini కీ సెట్టింగ్స్‌లో జోడించవచ్చు.',
        highlight: 'ఉచిత Gemini కీ ఐచ్ఛికం · పేరు పంపబడదు.',
      },
      {
        ...EN_TOUR.steps[5],
        title: 'నైట్ మోడ్ & సెట్టింగులు',
        summary: 'రాత్రి ఫీడింగ్ కోసం 3 AM మోడ్, భాష, రిమైండర్లు మరియు ఈ టూర్‌ను ఎప్పుడైనా మళ్లీ చూడండి.',
        highlight: 'మొత్తం డేటా మీ ఫోన్‌లోనే సురక్షితంగా ఉంటుంది.',
      },
    ],
  },
  kn: {
    ...makeRegionalTour('ತ್ವರಿತ ಮಾರ್ಗದರ್ಶಿ', 'ಮುಂದೆ', 'ಹಿಂದೆ', 'ಬಿಟ್ಟುಬಿಡಿ', 'ಪ್ರಾರಂಭಿಸಿ', 'ಹಂತ'),
    steps: [
      { ...EN_TOUR.steps[0], title: 'ಮುಖಪುಟ ಸಾರಾಂಶ', summary: 'ಮುಂದಿನ ಹಾಲಿನ ಸಮಯವನ್ನು ಮೇಲ್ಭಾಗದಲ್ಲೇ ನೋಡಿ. ಎಡ/ಬಲ ಸಮತೋಲನ ಮತ್ತು ನಿಮ್ಮ ನೀರು/ವಿಶ್ರಾಂತಿಯನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ.', highlight: 'ಮುಂದಿನ ಹಾಲಿನ ಸಮಯ ಯಾವಾಗಲೂ ಮೇಲಿರುತ್ತದೆ.' },
      { ...EN_TOUR.steps[1], title: 'ಹಿನ್ನೆಲೆ ನರ್ಸಿಂಗ್ ಟೈಮರ್', summary: 'ಫೋನ್ ಲಾಕ್ ಮಾಡಿದರೂ ಟೈಮರ್ ನಡೆಯುತ್ತದೆ. ತೇಗು, ವಾಂತಿ ಮತ್ತು ಮಗುವಿನ ಮನಸ್ಥಿತಿಯನ್ನು ಸುಲಭವಾಗಿ ದಾಖಲಿಸಿ.', highlight: 'ಸ್ಪಷ್ಟ ಲೇಬಲ್‌ಗಳೊಂದಿಗೆ ಸುಲಭ ದಾಖಲೆ.' },
      { ...EN_TOUR.steps[2], title: 'ಡೈಪರ್ ದಾಖಲೆ ಮತ್ತು ಮಾರ್ಗದರ್ಶಿ', summary: 'ಸಾಕಷ್ಟು ಹಾಲು ಸಿಗುತ್ತಿದೆಯೇ ಎಂದು ತಿಳಿಯಲು ಒದ್ದೆ/ಮಲ ಡೈಪರ್‌ಗಳನ್ನು ಎಣಿಸಿ. ಸೆಟ್ಟಿಂಗ್ಸ್‌ನಲ್ಲಿ ಬೇಕಿದ್ದರೆ ಆಫ್ ಮಾಡಬಹುದು.', highlight: 'ಡೈಪರ್ ಬದಲಿಸುವ ಹಂತ ಹಂತದ ಮಾರ್ಗದರ್ಶಿ.' },
      { ...EN_TOUR.steps[3], title: '0–4 ವರ್ಷ ಆಹಾರ ಯೋಜನೆ', summary: 'ದಕ್ಷಿಣ ಮತ್ತು ಉತ್ತರ ಭಾರತದ ಸಸ್ಯ/ಮಾಂಸಾಹಾರ ರೆಸಿಪಿಗಳನ್ನು ಚಿತ್ರಗಳು ಮತ್ತು ಪೋಷಕಾಂಶಗಳೊಂದಿಗೆ ನೋಡಿ.', highlight: 'ಅಡುಗೆ ಹಂತಗಳ ಚೆಕ್‌ಲಿಸ್ಟ್ ಮತ್ತು ಟೈಮರ್.' },
      { ...EN_TOUR.steps[4], title: 'ಆರೈಕೆ ಸಹಾಯಕ ಮತ್ತು ನನ್ನ ಅಡುಗೆಮನೆ', summary: 'ಮನೆಯಲ್ಲೇ ಇರುವ ಪದಾರ್ಥಗಳನ್ನು ಆರಿಸಿ ಅಡುಗೆ ಸಲಹೆಗಳನ್ನು ಪಡೆಯಿರಿ. ಉಚಿತ Gemini ಕೀ ಸೆಟ್ಟಿಂಗ್ಸ್‌ನಲ್ಲಿ ಸೇರಿಸಬಹುದು.', highlight: 'ಉಚಿತ Gemini ಕೀ ಐಚ್ಛಿಕ · ಹೆಸರು ಕಳುಹಿಸುವುದಿಲ್ಲ.' },
      { ...EN_TOUR.steps[5], title: 'ರಾತ್ರಿ ಮೋಡ್ ಮತ್ತು ಸೆಟ್ಟಿಂಗ್ಸ್', summary: 'ರಾತ್ರಿ ಹಾಲುಣಿಸಲು 3 AM ಮೋಡ್, ಭಾಷೆ, ಜ್ಞಾಪನೆಗಳು ಮತ್ತು ಈ ಟೂರ್ ಅನ್ನು ಯಾವಾಗ ಬೇಕಾದರೂ ಮತ್ತೆ ನೋಡಿ.', highlight: 'ಎಲ್ಲಾ ಡೇಟಾ ನಿಮ್ಮ ಫೋನ್‌ನಲ್ಲಿ ಮಾತ್ರ ಉಳಿಯುತ್ತದೆ.' },
    ],
  },
  ml: {
    ...makeRegionalTour('വേഗത്തിലുള്ള ഗൈഡ്', 'അടുത്തത്', 'പിന്നോട്ട്', 'ഒഴിവാക്കുക', 'ആരംഭിക്കുക', 'ഘട്ടം'),
    steps: [
      { ...EN_TOUR.steps[0], title: 'ഹോം സംഗ്രഹം', summary: 'അടുത്ത പാൽ കൊടുക്കേണ്ട സമയം മുകളിൽ തന്നെ കാണാം. ഇടത്/വലത് ബാലൻസും നിങ്ങളുടെ വെള്ളവും വിശ്രമവും ഇവിടെ പരിശോധിക്കാം.', highlight: 'അടുത്ത പാൽ സമയം എപ്പോഴും മുകളിൽ കാണാം.' },
      { ...EN_TOUR.steps[1], title: 'ബാക്ക്‌ഗ്രൗണ്ട് നഴ്സിംഗ് ടൈമർ', summary: 'ഫോൺ ലോക്ക് ചെയ്താലും ടൈമർ തുടർന്നും പ്രവർത്തിക്കും. ഏമ്പക്കം, പാൽ പുറത്തുകളയൽ, കുഞ്ഞിന്റെ മൂഡ് എന്നിവ എളുപ്പത്തിൽ രേഖപ്പെടുത്താം.', highlight: 'വ്യക്തമായ ലേബലുകളോടെ എളുപ്പമുള്ള ലോഗ്.' },
      { ...EN_TOUR.steps[2], title: 'ഡയപ്പർ ലോഗും ഗൈഡും', summary: 'കുഞ്ഞിന് മതിയായ പാൽ ലഭിക്കുന്നുണ്ടെന്ന് ഉറപ്പാക്കാൻ ഡയപ്പറുകൾ എണ്ണുക. ആവശ്യമെങ്കിൽ സെറ്റിംഗ്സിൽ ഇത് ഓഫ് ചെയ്യാം.', highlight: 'ഡയപ്പർ മാറ്റാനുള്ള ഘട്ടം ഘട്ടമായുള്ള ഗൈഡ്.' },
      { ...EN_TOUR.steps[3], title: '0–4 വർഷ ഭക്ഷണ പദ്ധതി', summary: 'ദക്ഷിണ/ഉത്തര ഇന്ത്യൻ സസ്യ, മുട്ട, മാംസാഹാര വിഭവങ്ങൾ ചിത്രങ്ങളും പോഷകവിവരങ്ങളും സഹിതം കാണാം.', highlight: 'പാചക ചെക്ക്‌ലിസ്റ്റും ടൈമറും.' },
      { ...EN_TOUR.steps[4], title: 'പരിചരണ സഹായി & എന്റെ അടുക്കള', summary: 'വീട്ടിലുള്ള സാധനങ്ങൾ തിരഞ്ഞെടുത്ത് പ്രായത്തിനനുസരിച്ചുള്ള പാചകക്കുറിപ്പുകൾ നേടാം. സൗജന്യ Gemini കീ സെറ്റിംഗ്സിൽ ചേർക്കാം.', highlight: 'സൗജന്യ Gemini കീ ഐച്ഛികം · പേര് അയയ്ക്കില്ല.' },
      { ...EN_TOUR.steps[5], title: 'നൈറ്റ് മോഡും സെറ്റിംഗ്സും', summary: 'രാത്രി 3 AM മോഡ്, ഭാഷ, ഓർമ്മപ്പെടുത്തലുകൾ, ഈ ഗൈഡ് വീണ്ടും കാണൽ എന്നിവ ഇവിടെയുണ്ട്.', highlight: 'എല്ലാ വിവരങ്ങളും നിങ്ങളുടെ ഫോണിൽ സുരക്ഷിതം.' },
    ],
  },
  hi: {
    ...makeRegionalTour('त्वरित परिचय', 'आगे', 'पीछे', 'छोड़ें', 'शुरू करें', 'चरण'),
    steps: [
      { ...EN_TOUR.steps[0], title: 'आसान होम डैशबोर्ड', summary: 'अगली फीड का समय सबसे ऊपर दिखेगा। बाएँ/दाएँ का संतुलन क्यों ज़रूरी है और अपना पानी व आराम यहाँ ट्रैक करें।', highlight: 'अगली फीड की स्थिति हमेशा सबसे ऊपर।' },
      { ...EN_TOUR.steps[1], title: 'बैकग्राउंड नर्सिंग टाइमर', summary: 'फोन लॉक होने पर भी टाइमर चलता रहेगा। डकार, उल्टी और बच्चे के मूड को सरल लेबल से दर्ज करें।', highlight: 'सरल लेबल के साथ आसान लॉगिंग।' },
      { ...EN_TOUR.steps[2], title: 'डायपर लॉग और गाइड', summary: 'गीले और मल वाले डायपर गिनकर जानें कि शिशु को पूरा दूध मिल रहा है या नहीं। इसे कभी भी बंद कर सकते हैं।', highlight: 'डायपर बदलने की चरण-दर-चरण गाइड।' },
      { ...EN_TOUR.steps[3], title: '0–4 वर्ष भोजन योजना और फ़ोटो', summary: 'दक्षिण व उत्तर भारतीय शाकाहारी, अंडा और मांसाहारी व्यंजन फ़ोटो, पोषण और चरण-दर-चरण रेसिपी के साथ देखें।', highlight: 'रेसिपी चेकलिस्ट और कुकिंग टाइमर।' },
      { ...EN_TOUR.steps[4], title: 'देखभाल सहायक और मेरी रसोई', summary: 'घर में मौजूद सामग्री चुनें और सुरक्षित रेसिपी व पोषण जानें। निःशुल्क Gemini कुंजी सेटिंग्स में जोड़ सकते हैं।', highlight: 'निःशुल्क Gemini कुंजी वैकल्पिक · नाम नहीं भेजा जाता।' },
      { ...EN_TOUR.steps[5], title: 'नाइट मोड और सेटिंग्स', summary: 'रात के लिए 3 AM मोड, भाषा, रिमाइंडर और इस टूर को फिर से देखने का विकल्प सेटिंग्स में है।', highlight: 'सारा डेटा केवल आपके फ़ोन में सुरक्षित।' },
    ],
  },
  bn: {
    ...makeRegionalTour('সহজ গাইড', 'পরবর্তী', 'পিছনে', 'এড়িয়ে যান', 'শুরু করুন', 'ধাপ'),
    steps: [
      { ...EN_TOUR.steps[0], title: 'হোম ড্যাশবোর্ড', summary: 'পরবর্তী খাওয়ানোর সময় একদম উপরে দেখুন। বাম ও ডান দিকের ভারসাম্য এবং আপনার নিজের জল ও বিশ্রাম ট্র্যাক করুন।', highlight: 'পরবর্তী খাওয়ানোর সময় সবসময় উপরে।' },
      { ...EN_TOUR.steps[1], title: 'ব্যাকগ্রাউন্ড নার্সিং টাইমার', summary: 'ফোন লক থাকলেও টাইমার চলবে। ঢেকুর, দুধ তোলা ও শিশুর মেজাজ সহজেই নোট করুন।', highlight: 'সহজ লেবেলসহ দ্রুত লগিং।' },
      { ...EN_TOUR.steps[2], title: 'ডায়াপার লগ ও গাইড', summary: 'শিশু পর্যাপ্ত দুধ পাচ্ছে কিনা জানতে ভেজা/ময়লা ডায়াপার গুনুন। চাইলে সেটিংস থেকে বন্ধ করতে পারেন।', highlight: 'ডায়াপার বদলানোর ধাপে ধাপে গাইড।' },
      { ...EN_TOUR.steps[3], title: '০–৪ বছর খাবার পরিকল্পনা', summary: 'দক্ষিণ ও উত্তর ভারতীয় নিরামিষ ও আমিষ খাবার ছবি, পুষ্টিগুণ ও রান্নার ধাপসহ দেখুন।', highlight: 'রান্নার চেকলিস্ট ও টাইমার।' },
      { ...EN_TOUR.steps[4], title: 'যত্ন সহায়ক ও আমার রান্নাঘর', summary: 'ঘরে থাকা উপকরণ বেছে রান্নার পরামর্শ পান। ফ্রি Gemini কী সেটিংসে যোগ করা যাবে।', highlight: 'ফ্রি Gemini কী ঐচ্ছিক · নাম পাঠানো হয় না।' },
      { ...EN_TOUR.steps[5], title: 'নাইট মোড ও সেটিংস', summary: 'রাতের জন্য 3 AM মোড, ভাষা, রিমাইন্ডার এবং এই গাইড আবার দেখার সুবিধা সেটিংসে পাবেন।', highlight: 'সব তথ্য শুধু আপনার ফোনেই সুরক্ষিত।' },
    ],
  },
  mr: {
    ...makeRegionalTour('सोपी ओळख', 'पुढे', 'मागे', 'वगळा', 'सुरू करा', 'टप्पा'),
    steps: [
      { ...EN_TOUR.steps[0], title: 'सोपा होम डॅशबोर्ड', summary: 'पुढच्या दुधाची वेळ सर्वात वर दिसेल. डाव्या/उजव्या बाजूचा समतोल आणि तुमचे पाणी व विश्रांती येथे ट्रॅक करा.', highlight: 'पुढील दुधाची वेळ नेहमी वर दिसेल.' },
      { ...EN_TOUR.steps[1], title: 'बॅकग्राउंड नर्सिंग टायमर', summary: 'फोन लॉक केला तरी टायमर चालू राहतो. ढेकर, दूध उलटणे आणि बाळाचा मूड सोप्या शब्दांत नोंदवा.', highlight: 'सोप्या लेबल्ससह त्वरित नोंद.' },
      { ...EN_TOUR.steps[2], title: 'डायपर नोंद आणि मार्गदर्शक', summary: 'बाळाला पुरेसे दूध मिळत आहे का हे ओळखण्यासाठी ओले/घाण डायपर मोजा. हवे तेव्हा सेटिंग्जमधून बंद करता येते.', highlight: 'डायपर बदलण्याची सोपी मार्गदर्शिका.' },
      { ...EN_TOUR.steps[3], title: '०–४ वर्षे आहार योजना व फोटो', summary: 'दक्षिण व उत्तर भारतीय शाकाहारी, अंडी आणि मांसाहारी पदार्थ फोटो, पोषणमूल्ये व कृतीसह पहा.', highlight: 'स्वयंपाक चेकलिस्ट व टायमर.' },
      { ...EN_TOUR.steps[4], title: 'काळजी सहाय्यक आणि माझे स्वयंपाकघर', summary: 'घरात उपलब्ध साहित्य निवडा आणि सुरक्षित पाककृती मिळवा. मोफत Gemini की सेटिंग्जमध्ये जोडता येते.', highlight: 'मोफत Gemini की ऐच्छिक · नाव पाठवले जात नाही.' },
      { ...EN_TOUR.steps[5], title: 'नाईट मोड व सेटिंग्ज', summary: 'रात्रीसाठी 3 AM मोड, भाषा, रिमाइंडर आणि हे टूर पुन्हा पाहण्याची सोय सेटिंग्जमध्ये आहे.', highlight: 'सर्व डेटा फक्त तुमच्या फोनवर सुरक्षित.' },
    ],
  },
};
