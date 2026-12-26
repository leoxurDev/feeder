export type AppLanguage = 'en' | 'ta' | 'te' | 'kn' | 'ml' | 'hi' | 'bn' | 'mr';

export const LANGUAGE_OPTIONS: {
  code: AppLanguage;
  nativeLabel: string;
  englishLabel: string;
}[] = [
  { code: 'en', nativeLabel: 'English', englishLabel: 'English' },
  { code: 'ta', nativeLabel: 'தமிழ்', englishLabel: 'Tamil' },
  { code: 'te', nativeLabel: 'తెలుగు', englishLabel: 'Telugu' },
  { code: 'kn', nativeLabel: 'ಕನ್ನಡ', englishLabel: 'Kannada' },
  { code: 'ml', nativeLabel: 'മലയാളം', englishLabel: 'Malayalam' },
  { code: 'hi', nativeLabel: 'हिन्दी', englishLabel: 'Hindi' },
  { code: 'bn', nativeLabel: 'বাংলা', englishLabel: 'Bengali' },
  { code: 'mr', nativeLabel: 'मराठी', englishLabel: 'Marathi' },
];

export interface TranslationStrings {
  appName: string;
  tabHome: string;
  tabLog: string;
  tabMeals: string;
  tabAi: string;
  tabBaby: string;
  dashboardEyebrow: string;
  nextFeedStatus: string;
  logMilkFeed: string;
  feedsToday: string;
  milkAndTime: string;
  lrBalance: string;
  wetPlusOne: string;
  dirtyPlusOne: string;
  todayDrops: string;
  smartInsights: string;
  feedingTrend: string;
  todayRhythm: string;
  feedMixToday: string;
  growthSnapshot: string;
  recentActivity: string;
  fullHistory: string;
  open: string;
  logTitle: string;
  logSubtitle: string;
  logTabMilk: string;
  logTabGuide: string;
  saveMilkFeed: string;
  mealsTitle: string;
  mealsSubtitle: string;
  foodsAndNutrients: string;
  weeklyPlanner: string;
  regionSouth: string;
  regionNorth: string;
  regionBoth: string;
  dietAll: string;
  dietVeg: string;
  dietEgg: string;
  dietCombined: string;
  aiTitle: string;
  aiSubtitle: string;
  aiPlaceholder: string;
  aiDisclaimer: string;
  aiThinking: string;
  aiEmptyTitle: string;
  aiEmptySub: string;
  copy: string;
  copied: string;
  retry: string;
  setup: string;
  settingsTitle: string;
  settingsSubtitle: string;
  languageTitle: string;
  languageSub: string;
  regionTitle: string;
  dietTitle: string;
  appearanceTitle: string;
  aiKeyTitle: string;
  remindersTitle: string;
  backupTitle: string;
  edit: string;
  saveChanges: string;
  cancel: string;
}

const EN: TranslationStrings = {
  appName: 'Nourish',
  tabHome: 'Home',
  tabLog: 'Log',
  tabMeals: 'Meals',
  tabAi: 'Assistant',
  tabBaby: 'Baby',
  dashboardEyebrow: 'NOURISH · DAILY DASHBOARD',
  nextFeedStatus: 'Next Feed Status',
  logMilkFeed: 'Log Milk Feed',
  feedsToday: 'Feeds Today',
  milkAndTime: 'Milk / Time',
  lrBalance: 'Left vs. Right Balance',
  wetPlusOne: 'Wet +1',
  dirtyPlusOne: 'Dirty +1',
  todayDrops: 'Daily Drops & Hydration',
  smartInsights: 'Feeding Insights',
  feedingTrend: 'Feeding Trend',
  todayRhythm: 'Today’s 24h Rhythm',
  feedMixToday: 'Feed Mix Today',
  growthSnapshot: 'Growth Snapshot',
  recentActivity: 'Recent Activity',
  fullHistory: 'Full History',
  open: 'Open',
  logTitle: 'Feed & Guides',
  logSubtitle: 'Quick milk logging and trusted feeding guidance',
  logTabMilk: 'Log Milk Feed',
  logTabGuide: 'Feeding Guides',
  saveMilkFeed: 'Save Milk Feed',
  mealsTitle: '0–4 Yrs Meal Plan',
  mealsSubtitle: 'South & North Indian Veg + Non-Veg plans with full nutrition',
  foodsAndNutrients: 'Foods & Nutrients',
  weeklyPlanner: '7-Day Planner',
  regionSouth: 'South Indian',
  regionNorth: 'North Indian',
  regionBoth: 'Combined',
  dietAll: 'All',
  dietVeg: 'Veg',
  dietEgg: 'Egg',
  dietCombined: 'Veg + Non-Veg',
  aiTitle: 'Care Assistant',
  aiSubtitle: 'Age, diet & today’s totals — no name',
  aiPlaceholder: 'Ask about milk feeds, solids, sleep, or nutrition...',
  aiDisclaimer: 'General guidance only — not medical advice. Tap to view shared context.',
  aiThinking: 'Thinking...',
  aiEmptyTitle: 'Ask anything about feeding your baby',
  aiEmptySub: 'Tailored to your baby’s age, region, and food preference.',
  copy: 'Copy',
  copied: 'Copied',
  retry: 'Retry',
  setup: 'Setup',
  settingsTitle: 'Baby & Settings',
  settingsSubtitle: 'Language, diet region, AI key, reminders & backup',
  languageTitle: 'App & AI Language',
  languageSub: 'Updates navigation labels and Care Assistant reply language',
  regionTitle: 'Regional Food Style',
  dietTitle: 'Food Preference',
  appearanceTitle: 'Appearance & Units',
  aiKeyTitle: 'Gemini AI API Key',
  remindersTitle: 'Local Reminders',
  backupTitle: 'Pediatrician Summary & Backup',
  edit: 'Edit',
  saveChanges: 'Save Changes',
  cancel: 'Cancel',
};

const TA: TranslationStrings = {
  appName: 'நரிஷ்',
  tabHome: 'முகப்பு',
  tabLog: 'பதிவு',
  tabMeals: 'உணவு',
  tabAi: 'உதவி',
  tabBaby: 'குழந்தை',
  dashboardEyebrow: 'நரிஷ் · தினசரி விவரம்',
  nextFeedStatus: 'அடுத்த ஊட்ட நிலை',
  logMilkFeed: 'பால் ஊட்டத்தை பதிவு செய்',
  feedsToday: 'இன்றைய ஊட்டங்கள்',
  milkAndTime: 'பால் / நேரம்',
  lrBalance: 'இடது / வலது சமநிலை',
  wetPlusOne: 'ஈரம் +1',
  dirtyPlusOne: 'மலம் +1',
  todayDrops: 'தினசரி சொட்டுகள் & தண்ணீர்',
  smartInsights: 'ஊட்ட குறிப்புகள்',
  feedingTrend: 'ஊட்ட போக்கு',
  todayRhythm: 'இன்றைய 24 மணிநேர முறை',
  feedMixToday: 'இன்றைய பால் வகை',
  growthSnapshot: 'வளர்ச்சி சுருக்கம்',
  recentActivity: 'சமீபத்திய பதிவுகள்',
  fullHistory: 'முழு வரலாறு',
  open: 'திற',
  logTitle: 'பால் & வழிகாட்டி',
  logSubtitle: 'விரைவான பால் பதிவு மற்றும் நம்பகமான வழிகாட்டுதல்',
  logTabMilk: 'பால் பதிவு',
  logTabGuide: 'வழிகாட்டிகள்',
  saveMilkFeed: 'பால் பதிவை சேமி',
  mealsTitle: '0–4 வயது உணவுத் திட்டம்',
  mealsSubtitle: 'தென் & வட இந்திய சைவ + அசைவ ஊட்டச்சத்து உணவுகள்',
  foodsAndNutrients: 'உணவு & ஊட்டச்சத்து',
  weeklyPlanner: '7 நாள் திட்டம்',
  regionSouth: 'தென் இந்திய',
  regionNorth: 'வட இந்திய',
  regionBoth: 'இரண்டும்',
  dietAll: 'அனைத்தும்',
  dietVeg: 'சைவம்',
  dietEgg: 'முட்டை',
  dietCombined: 'சைவம் + அசைவம்',
  aiTitle: 'பராமரிப்பு உதவியாளர்',
  aiSubtitle: 'வயது, உணவு & இன்றைய பதிவு — பெயர் இல்லை',
  aiPlaceholder: 'பால், திட உணவு, தூக்கம் பற்றி கேளுங்கள்...',
  aiDisclaimer: 'பொது தகவல் மட்டும் — மருத்துவ ஆலோசனை அல்ல. பகிரும் விவரத்தை பார்க்க தட்டவும்.',
  aiThinking: 'யோசிக்கிறது...',
  aiEmptyTitle: 'குழந்தை உணவு பற்றி எதையும் கேளுங்கள்',
  aiEmptySub: 'உங்கள் குழந்தையின் வயது மற்றும் உணவு விருப்பத்திற்கு ஏற்ப பதில்.',
  copy: 'நகல்',
  copied: 'நகலெடுக்கப்பட்டது',
  retry: 'மீண்டும்',
  setup: 'அமைப்பு',
  settingsTitle: 'குழந்தை & அமைப்புகள்',
  settingsSubtitle: 'மொழி, உணவு வகை, AI சாவி, நினைவூட்டல் & காப்பு',
  languageTitle: 'செயலி & AI மொழி',
  languageSub: 'முக்கிய தலைப்புகள் மற்றும் AI பதில்களின் மொழி',
  regionTitle: 'பிராந்திய உணவு முறை',
  dietTitle: 'உணவு விருப்பம்',
  appearanceTitle: 'தோற்றம் & அலகுகள்',
  aiKeyTitle: 'Gemini AI சாவி',
  remindersTitle: 'நினைவூட்டல்கள்',
  backupTitle: 'மருத்துவர் சுருக்கம் & காப்பு',
  edit: 'திருத்து',
  saveChanges: 'சேமி',
  cancel: 'ரத்து',
};

const TE: TranslationStrings = {
  ...EN,
  appName: 'నరిష్',
  tabHome: 'హోమ్',
  tabLog: 'లాగ్',
  tabMeals: 'ఆహారం',
  tabAi: 'సహాయం',
  tabBaby: 'పాప',
  logMilkFeed: 'పాలు నమోదు చేయండి',
  mealsTitle: '0–4 సం. ఆహార ప్రణాళిక',
  regionSouth: 'దక్షిణ భారత',
  regionNorth: 'ఉత్తర భారత',
  regionBoth: 'రెండూ',
  dietVeg: 'శాకాహారం',
  dietEgg: 'గుడ్డు',
  dietCombined: 'శాకాహారం + మాంసాహారం',
  aiTitle: 'సంరక్షణ సహాయకుడు',
  aiSubtitle: 'వయస్సు, ఆహారం & నేటి సంఖ్యలు — పేరు లేదు',
  aiPlaceholder: 'పాలు, ఆహారం, నిద్ర గురించి అడగండి...',
  aiDisclaimer: 'సాధారణ మార్గదర్శనం మాత్రమే — వైద్య సలహా కాదు. పంచుకునే వివరాలు చూడటానికి నొక్కండి.',
  aiThinking: 'ఆలోచిస్తోంది...',
  aiEmptyTitle: 'పాప ఆహారం గురించి ఏదైనా అడగండి',
  aiEmptySub: 'పాప వయస్సు, ప్రాంతం & ఆహార ఎంపికకు అనుగుణంగా.',
  copy: 'కాపీ',
  copied: 'కాపీ అయింది',
  retry: 'మళ్ళీ',
  setup: 'సెటప్',
  settingsTitle: 'పాప & సెట్టింగులు',
  languageTitle: 'యాప్ & AI భాష',
  saveChanges: 'సేవ్ చేయండి',
  cancel: 'రద్దు',
};

const KN: TranslationStrings = {
  ...EN,
  appName: 'ನರಿಶ್',
  tabHome: 'ಮುಖಪುಟ',
  tabLog: 'ದಾಖಲೆ',
  tabMeals: 'ಆಹಾರ',
  tabAi: 'ಸಹಾಯ',
  tabBaby: 'ಮಗು',
  logMilkFeed: 'ಹಾಲು ದಾಖಲಿಸಿ',
  mealsTitle: '0–4 ವರ್ಷ ಆಹಾರ ಯೋಜನೆ',
  regionSouth: 'ದಕ್ಷಿಣ ಭಾರತ',
  regionNorth: 'ಉತ್ತರ ಭಾರತ',
  regionBoth: 'ಎರಡೂ',
  dietVeg: 'ಸಸ್ಯಾಹಾರ',
  dietEgg: 'ಮೊಟ್ಟೆ',
  dietCombined: 'ಸಸ್ಯ + ಮಾಂಸಾಹಾರ',
  aiTitle: 'ಆರೈಕೆ ಸಹಾಯಕ',
  aiSubtitle: 'ವಯಸ್ಸು, ಆಹಾರ ಮತ್ತು ಇಂದಿನ ಲೆಕ್ಕ — ಹೆಸರಿಲ್ಲ',
  aiPlaceholder: 'ಹಾಲು, ಆಹಾರ, ನಿದ್ರೆ ಬಗ್ಗೆ ಕೇಳಿ...',
  aiDisclaimer: 'ಸಾಮಾನ್ಯ ಮಾಹಿತಿ ಮಾತ್ರ — ವೈದ್ಯಕೀಯ ಸಲಹೆ ಅಲ್ಲ. ಹಂಚಿಕೊಂಡ ವಿವರ ನೋಡಲು ಒತ್ತಿ.',
  aiThinking: 'ಯೋಚಿಸುತ್ತಿದೆ...',
  aiEmptyTitle: 'ಮಗುವಿನ ಆಹಾರದ ಬಗ್ಗೆ ಏನನ್ನಾದರೂ ಕೇಳಿ',
  aiEmptySub: 'ಮಗುವಿನ ವಯಸ್ಸು ಮತ್ತು ಆಹಾರ ಆಯ್ಕೆಗೆ ತಕ್ಕ ಉತ್ತರಗಳು.',
  copy: 'ನಕಲು',
  copied: 'ನಕಲಾಗಿದೆ',
  retry: 'ಮತ್ತೆ',
  setup: 'ಸೆಟಪ್',
  settingsTitle: 'ಮಗು ಮತ್ತು ಸೆಟ್ಟಿಂಗ್ಸ್',
  languageTitle: 'ಆ್ಯಪ್ ಮತ್ತು AI ಭಾಷೆ',
  saveChanges: 'ಉಳಿಸಿ',
  cancel: 'ರದ್ದು',
};

const ML: TranslationStrings = {
  ...EN,
  appName: 'നറിഷ്',
  tabHome: 'ഹോം',
  tabLog: 'ലോഗ്',
  tabMeals: 'ഭക്ഷണം',
  tabAi: 'സഹായം',
  tabBaby: 'കുഞ്ഞ്',
  logMilkFeed: 'പാൽ രേഖപ്പെടുത്തുക',
  mealsTitle: '0–4 വർഷ ഭക്ഷണ പദ്ധതി',
  regionSouth: 'ദക്ഷിണ ഇന്ത്യൻ',
  regionNorth: 'ഉത്തര ഇന്ത്യൻ',
  regionBoth: 'രണ്ടും',
  dietVeg: 'സസ്യാഹാരം',
  dietEgg: 'മുട്ട',
  dietCombined: 'സസ്യ + മാംസാഹാരം',
  aiTitle: 'പരിചരണ സഹായി',
  aiSubtitle: 'പ്രായം, ഭക്ഷണം & ഇന്നത്തെ കണക്ക് — പേരില്ല',
  aiPlaceholder: 'പാൽ, ഭക്ഷണം, ഉറക്കം എന്നിവയെക്കുറിച്ച് ചോദിക്കുക...',
  aiDisclaimer: 'പൊതു വിവരം മാത്രം — വൈദ്യോപദേശമല്ല. പങ്കിടുന്ന വിവരം കാണാൻ ടാപ്പ് ചെയ്യുക.',
  aiThinking: 'ചിന്തിക്കുന്നു...',
  aiEmptyTitle: 'കുഞ്ഞിന്റെ ഭക്ഷണത്തെക്കുറിച്ച് എന്തും ചോദിക്കൂ',
  aiEmptySub: 'കുഞ്ഞിന്റെ പ്രായത്തിനും ഭക്ഷണരീതിക്കും അനുസരിച്ച്.',
  copy: 'പകർത്തുക',
  copied: 'പകർത്തി',
  retry: 'വീണ്ടും',
  setup: 'സെറ്റപ്പ്',
  settingsTitle: 'കുഞ്ഞും ക്രമീകരണങ്ങളും',
  languageTitle: 'ആപ്പ് & AI ഭാഷ',
  saveChanges: 'സേവ് ചെയ്യുക',
  cancel: 'റദ്ദാക്കുക',
};

const HI: TranslationStrings = {
  ...EN,
  appName: 'नरिश',
  tabHome: 'होम',
  tabLog: 'लॉग',
  tabMeals: 'भोजन',
  tabAi: 'सहायक',
  tabBaby: 'शिशु',
  logMilkFeed: 'दूध लॉग करें',
  mealsTitle: '0–4 वर्ष भोजन योजना',
  regionSouth: 'दक्षिण भारतीय',
  regionNorth: 'उत्तर भारतीय',
  regionBoth: 'दोनों',
  dietVeg: 'शाकाहारी',
  dietEgg: 'अंडा',
  dietCombined: 'शाकाहारी + मांसाहारी',
  aiTitle: 'देखभाल सहायक',
  aiSubtitle: 'उम्र, आहार और आज की गिनती — नाम नहीं',
  aiPlaceholder: 'दूध, भोजन, नींद के बारे में पूछें...',
  aiDisclaimer: 'केवल सामान्य मार्गदर्शन — चिकित्सा सलाह नहीं। साझा जानकारी देखने के लिए टैप करें।',
  aiThinking: 'सोच रहा है...',
  aiEmptyTitle: 'शिशु के आहार के बारे में कुछ भी पूछें',
  aiEmptySub: 'बच्चे की उम्र और भोजन की पसंद के अनुसार जवाब।',
  copy: 'कॉपी',
  copied: 'कॉपी हुआ',
  retry: 'फिर से',
  setup: 'सेटअप',
  settingsTitle: 'शिशु और सेटिंग्स',
  languageTitle: 'ऐप और AI भाषा',
  saveChanges: 'सेव करें',
  cancel: 'रद्द करें',
};

const BN: TranslationStrings = {
  ...EN,
  appName: 'নারিশ',
  tabHome: 'হোম',
  tabLog: 'লগ',
  tabMeals: 'খাবার',
  tabAi: 'সহায়ক',
  tabBaby: 'শিশু',
  logMilkFeed: 'দুধ লগ করুন',
  mealsTitle: '০–৪ বছর খাবার পরিকল্পনা',
  regionSouth: 'দক্ষিণ ভারতীয়',
  regionNorth: 'উত্তর ভারতীয়',
  regionBoth: 'উভয়',
  dietVeg: 'নিরামিষ',
  dietEgg: 'ডিম',
  dietCombined: 'নিরামিষ + আমিষ',
  aiTitle: 'যত্ন সহায়ক',
  aiSubtitle: 'বয়স, খাবার ও আজকের হিসাব — নাম নয়',
  aiPlaceholder: 'দুধ, খাবার বা ঘুম নিয়ে জিজ্ঞাসা করুন...',
  aiDisclaimer: 'সাধারণ তথ্য মাত্র — চিকিৎসা পরামর্শ নয়। শেয়ার করা তথ্য দেখতে ট্যাপ করুন।',
  aiThinking: 'ভাবছে...',
  aiEmptyTitle: 'শিশুর খাবার নিয়ে যেকোনো প্রশ্ন করুন',
  aiEmptySub: 'শিশুর বয়স ও খাবারের পছন্দ অনুযায়ী উত্তর।',
  copy: 'কপি',
  copied: 'কপি হয়েছে',
  retry: 'আবার',
  setup: 'সেটআপ',
  settingsTitle: 'শিশু ও সেটিংস',
  languageTitle: 'অ্যাপ ও AI ভাষা',
  saveChanges: 'সংরক্ষণ',
  cancel: 'বাতিল',
};

const MR: TranslationStrings = {
  ...EN,
  appName: 'नरिश',
  tabHome: 'मुख्य',
  tabLog: 'नोंद',
  tabMeals: 'आहार',
  tabAi: 'मदत',
  tabBaby: 'बाळ',
  logMilkFeed: 'दूध नोंदवा',
  mealsTitle: '०–४ वर्षे आहार योजना',
  regionSouth: 'दक्षिण भारतीय',
  regionNorth: 'उत्तर भारतीय',
  regionBoth: 'दोन्ही',
  dietVeg: 'शाकाहारी',
  dietEgg: 'अंडी',
  dietCombined: 'शाकाहारी + मांसाहारी',
  aiTitle: 'काळजी सहाय्यक',
  aiSubtitle: 'वय, आहार आणि आजची नोंद — नाव नाही',
  aiPlaceholder: 'दूध, आहार किंवा झोपेबद्दल विचारा...',
  aiDisclaimer: 'फक्त सामान्य मार्गदर्शन — वैद्यकीय सल्ला नाही. शेअर केलेली माहिती पाहण्यासाठी टॅप करा.',
  aiThinking: 'विचार करत आहे...',
  aiEmptyTitle: 'बाळाच्या आहाराबद्दल काहीही विचारा',
  aiEmptySub: 'बाळाचे वय आणि आहाराच्या आवडीनुसार उत्तरे.',
  copy: 'कॉपी',
  copied: 'कॉपी झाले',
  retry: 'पुन्हा',
  setup: 'सेटअप',
  settingsTitle: 'बाळ आणि सेटिंग्ज',
  languageTitle: 'अॅप आणि AI भाषा',
  saveChanges: 'जतन करा',
  cancel: 'रद्द करा',
};

export const TRANSLATIONS: Record<AppLanguage, TranslationStrings> = {
  en: EN,
  ta: TA,
  te: TE,
  kn: KN,
  ml: ML,
  hi: HI,
  bn: BN,
  mr: MR,
};

export function getLanguageNameForAI(code: AppLanguage): string {
  const found = LANGUAGE_OPTIONS.find((l) => l.code === code);
  return found ? `${found.englishLabel} (${found.nativeLabel})` : 'English';
}
