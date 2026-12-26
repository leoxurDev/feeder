import type { FeedingGuideTopic, GuideCategory } from '@/types/models';

export const GUIDE_CATEGORY_LABELS: Record<GuideCategory, string> = {
  where_to_feed: 'Where to Feed',
  how_to_feed: 'How to Feed',
  newborn_care: 'Diapering',
  utensils_hygiene: 'Cup & Hygiene',
  cues_rhythm: 'Hunger Cues',
  myth_vs_fact: 'Myth vs. Fact',
  red_flags: 'Red Flags',
};

export const INDIAN_FEEDING_GUIDES: FeedingGuideTopic[] = [
  {
    id: 'where-to-feed-home',
    category: 'where_to_feed',
    title: 'Setting Up a Calm Feeding Corner at Home',
    subtitle: 'Posture, airflow, lighting & C-section comfort',
    icon: 'home',
    minAgeMonths: 0,
    maxAgeMonths: 48,
    readMinutes: 3,
    keyTakeaway:
      'Bring the baby to your chest — never hunch your back toward the baby. Support your back, arms, and feet.',
    sections: [
      {
        heading: 'Best Spot at Home',
        bullets: [
          'Pick a quiet corner away from harsh direct ceiling-fan wind or AC vents (comfortable room temperature ~24–26°C works well).',
          'Use a firm chair or bed corner with a backrest cushion, a small pillow or feeding pillow across your lap, and a low footstool so knees stay relaxed.',
          'Keep a small tray within arm reach: clean steel tumbler of drinking water for mom, cotton burp cloth, extra kerchief, lip balm, and phone.',
        ],
      },
      {
        heading: '3 AM Night Feed Setup',
        bullets: [
          'Use a dim warm yellow bedside lamp instead of bright white tube lights so baby learns day vs. night rhythm.',
          'Keep voices soft and movements minimal during night feeds and diaper changes.',
          'After a C-section, side-lying or football hold beside a pillow protects the incision comfortably.',
        ],
      },
      {
        heading: 'Indian Home Etiquette (Visitors & Festivals)',
        bullets: [
          'It is completely okay to step into a quieter bedroom when relatives visit or during loud TV/festival sounds — distracted babies unlatch and swallow air.',
          'If you have an older toddler or family around, let someone sit with them so mom can breathe and feed unhurriedly.',
        ],
      },
    ],
    sourceNote: 'General posture & comfort guidance aligned with IAP / WHO breastfeeding support practices.',
  },
  {
    id: 'where-to-feed-travel',
    category: 'where_to_feed',
    title: 'Feeding Safely While Travelling in India',
    subtitle: 'Public nursing, train/car stops & clean water tips',
    icon: 'location',
    minAgeMonths: 0,
    maxAgeMonths: 48,
    readMinutes: 3,
    keyTakeaway:
      'Never hold an unrestrained baby in a moving car while feeding; pull over safely for burping and milk feeds.',
    sections: [
      {
        heading: 'Nursing Outside Comfortably',
        bullets: [
          'A breathable cotton dupatta, muslin swaddle, or light nursing shawl works far better in Indian heat than thick synthetic covers.',
          'Look for Baby Feeding Rooms at airports, malls, metro stations, and major railway stations.',
          'Wear front-open kurtis or layered soft cotton tops so feeding is effortless without pulling heavy fabric.',
        ],
      },
      {
        heading: 'Formula / Expressed Milk on the Go',
        bullets: [
          'Carry boiled cooled water in a clean thermos flask and pre-measured formula powder in a dry compartment box — mix only right before feeding.',
          'Carry a spare clean spouted cup, small bowl & spoon, or sterilized bottle in a zipped cloth pouch.',
          'Discard any leftover mixed formula after 1 hour in warm Indian weather.',
        ],
      },
      {
        heading: 'For 6+ Month Babies Travelling',
        bullets: [
          'Stick to freshly peeled fruits (banana, steamed apple in a steel box) or home-made roasted finger millet / flattened rice mix with hot boiled water.',
          'Avoid outside street food, unboiled tap water, or reheated hotel milk for infants.',
        ],
      },
    ],
    sourceNote: 'Practical travel hygiene aligned with WHO/IAP infant feeding safety.',
  },
  {
    id: 'latch-and-holds',
    category: 'how_to_feed',
    title: 'Good Latch & Breastfeeding Holds',
    subtitle: 'Cradle, cross-cradle, football & C-section side-lying',
    icon: 'heart',
    minAgeMonths: 0,
    maxAgeMonths: 24,
    readMinutes: 4,
    keyTakeaway:
      'A good latch feels like a gentle tug, not sharp pinching. Baby takes a deep mouthful of areola — not just the tip.',
    sections: [
      {
        heading: 'Signs of a Deep, Comfortable Latch',
        bullets: [
          'Baby’s chin touches your breast and nose stays free to breathe.',
          'Mouth is wide open with both lips flanged outward (like a fish mouth).',
          'More of the dark areola is visible above baby’s top lip than below the bottom lip.',
          'You hear soft rhythmic swallows ("kah-kah") and cheeks stay round, not dimpled.',
        ],
      },
      {
        heading: '4 Helpful Holds to Try',
        bullets: [
          'Cross-cradle hold: Best for newborns learning to latch — your opposite hand supports baby’s neck/shoulders for control.',
          'Football (clutch) hold: Baby tucks beside your arm like a cushion — gentle on C-section stitches and great for twins or heavy breasts.',
          'Side-lying hold: Both mom and baby lie tummy-to-tummy on a firm bed — ideal for night feeds (move baby back to a safe flat sleep surface after finishing).',
          'Cradle hold: Classic relaxed hold once baby latches confidently and neck control improves.',
        ],
      },
      {
        heading: 'Should You Switch Sides?',
        bullets: [
          'Let baby finish the first breast well so they receive both thirst-quenching foremilk and rich fatty hindmilk.',
          'Burp briefly, then offer the second breast. Next feed, start on the side that finished last (this app tracks it for you!).',
        ],
      },
    ],
    sourceNote: 'Based on WHO & Indian Academy of Pediatrics (IAP) breastfeeding technique guidance.',
  },
  {
    id: 'burping-and-gas',
    category: 'how_to_feed',
    title: 'How to Burp & Ease Spit-Up Comfortably',
    subtitle: '3 gentle burping positions & normal vs. warning spit-up',
    icon: 'refresh',
    minAgeMonths: 0,
    maxAgeMonths: 12,
    readMinutes: 2,
    keyTakeaway:
      'Keep baby gently upright for 10–15 minutes after every feed. Gentle upward rubbing often works better than hard patting.',
    sections: [
      {
        heading: '3 Easy Burping Positions',
        bullets: [
          'Over the shoulder: Rest baby’s tummy against your chest with chin resting over your shoulder (place a cotton burp cloth under baby). Rub or gently pat upward on the upper back.',
          'Sitting upright on lap: Hold baby’s chest and chin securely with one hand, leaning slightly forward, and gently circle/pat the back with the other.',
          'Across the lap: Lay baby tummy-down across your thighs with head slightly higher than chest and gently rub the back.',
        ],
      },
      {
        heading: 'Managing Spit-Up & Gas',
        bullets: [
          'Small effortless milk dribbles ("happy spitter") are very common in the first 6 months while the stomach valve matures.',
          'Keep baby upright for 15–20 minutes after feeds and avoid tight diaper waistbands or bouncing right away.',
          'Check for urgent signs: forceful projectile vomiting across the room, green/yellow bile, blood, or poor weight gain → consult your pediatrician.',
        ],
      },
    ],
    sourceNote: 'Aligned with IAP newborn care guidance.',
  },
  {
    id: 'paladai-katori-spoon',
    category: 'utensils_hygiene',
    title: 'Spouted Cup & Bowl-Spoon Feeding Guide',
    subtitle: 'Why Indian pediatricians recommend them for newborns',
    icon: 'utensils',
    minAgeMonths: 0,
    maxAgeMonths: 12,
    readMinutes: 3,
    keyTakeaway:
      'Pour milk slowly toward the corner of baby’s lower lip and let baby sip/lap at their own pace — never tip straight down the throat.',
    sections: [
      {
        heading: 'Why a Spouted Cup or Bowl & Spoon?',
        bullets: [
          'Unlike bottles, a steel or silver spouted cup or smooth-edged bowl and spoon avoids nipple confusion for breastfed newborns.',
          'Much easier to wash, boil, and keep spotless in Indian kitchens — zero hidden silicone crevices.',
        ],
      },
      {
        heading: 'Step-by-Step Safe Technique',
        bullets: [
          'Hold baby comfortably upright (45–60° angle), never flat on their back.',
          'Rest the smooth spout/spoon tip gently on baby’s lower lip and tilt just enough for a tiny sip to pool at the corner of the mouth.',
          'Wait until baby swallows and breathes before giving the next sip. Pause to burp every 20–30 ml.',
          'Choose a smooth, blunt-edged food-grade steel spouted cup with zero sharp rims.',
        ],
      },
      {
        heading: 'Paced Bottle Feeding (If Using a Bottle)',
        bullets: [
          'Hold the bottle nearly horizontal so milk barely fills the nipple tip — baby must actively draw milk instead of chugging.',
          'Use the slowest-flow newborn nipple and pause every few minutes for a breather and burp.',
        ],
      },
    ],
    sourceNote: 'Recommended by IAP / BPNI India for safe supplemental & expressed milk feeding.',
  },
  {
    id: 'sterilization-and-ebm',
    category: 'utensils_hygiene',
    title: 'Sterilizing & Milk Storage in Indian Weather',
    subtitle: 'Boiling guide + safe times for warm summers',
    icon: 'shield',
    minAgeMonths: 0,
    maxAgeMonths: 18,
    readMinutes: 3,
    keyTakeaway:
      'Hot Indian summers spoil milk much faster than Western room-temperature charts — always label containers with date & time.',
    sections: [
      {
        heading: 'Sterilizing Bottles, Spouted Cups & Pump Parts',
        bullets: [
          'Wash right after use with warm water, mild liquid cleanser, and a dedicated bottle brush (reach nipple grooves carefully).',
          'Traditional boiling method: fully submerge clean parts in a dedicated steel vessel of water and boil rapidly for 5–10 minutes (check silicone parts can handle boiling).',
          'Air-dry upside down on a clean steel rack/cloth — avoid wiping inside with reused kitchen towels.',
        ],
      },
      {
        heading: 'Expressed Breast Milk (EBM) Storage — Indian Climate',
        bullets: [
          'Warm Indian room temp (> 28–32°C): best used within 2 hours (up to 4 hours only in cool AC rooms ≤ 25°C).',
          'Fridge (back shelf, ≤ 4°C, not the door!): safe up to 3–4 days. Keep in clean covered steel/glass or BPA-free containers.',
          'Deep freezer (−18°C): best quality for 3–6 months (leave space at top for expansion).',
          'Never microwave breast milk — warm gently by placing the container in a bowl of warm water.',
        ],
      },
      {
        heading: 'Safe Formula Preparation',
        bullets: [
          'Always follow the exact scoop-to-water ratio printed on the tin — never dilute extra water or pack extra powder.',
          'Use clean boiled water cooled to lukewarm temperature before mixing.',
          'Discard leftover formula left in the cup/bottle after 1 hour.',
        ],
      },
    ],
    sourceNote: 'Adapted conservatively for warm Indian household climates from WHO/IAP guidance.',
  },
  {
    id: 'hunger-fullness-cues',
    category: 'cues_rhythm',
    title: 'Reading Early Hunger & Fullness Cues',
    subtitle: 'Feed before crying starts & know when baby is satisfied',
    icon: 'clock',
    minAgeMonths: 0,
    maxAgeMonths: 24,
    readMinutes: 2,
    keyTakeaway:
      'Crying is a LATE hunger cue. Calmly offering milk at early rooting cues makes latching much smoother.',
    sections: [
      {
        heading: 'Early Cues ("I am getting hungry")',
        bullets: [
          'Stirring awake, gentle stretching, turning head side to side (rooting).',
          'Opening mouth, sticking tongue out, lip smacking.',
          'Bringing hands or fingers softly toward the mouth.',
        ],
      },
      {
        heading: 'Late Cue ("Please calm me first!")',
        bullets: [
          'Loud crying, red face, frantic movements — soothe baby skin-to-skin on your chest for 30 seconds before latching.',
        ],
      },
      {
        heading: 'Fullness Cues ("I am happily done")',
        bullets: [
          'Hands relax open instead of tight fists.',
          'Slowing down swallows, unlatching peacefully, falling asleep or turning away calmly.',
          'For 6+ month solids: closing lips, turning head away, or playing with food — never force-feed the last spoonful!',
        ],
      },
    ],
    sourceNote: 'Aligned with WHO responsive feeding guidance.',
  },
  {
    id: 'indian-myths-vs-facts',
    category: 'myth_vs_fact',
    title: 'Traditional Indian Myths vs. Evidence Facts',
    subtitle: 'Gentle, respectful answers for common family advice',
    icon: 'book',
    minAgeMonths: 0,
    maxAgeMonths: 24,
    readMinutes: 4,
    keyTakeaway:
      'Family elders share advice out of deep love — knowing modern pediatric facts helps you protect baby politely and confidently.',
    sections: [
      {
        heading: 'Why Pediatricians Update Old Practices',
        bullets: [
          'Our understanding of newborn gut immunity, botulism bacteria, kidney load, and iron absorption has improved dramatically over the last 30 years.',
        ],
      },
    ],
    myths: [
      {
        myth: 'Giving honey, sugar water, or jaggery water to a newborn clears the throat.',
        fact: 'Unsafe before 12 months. Honey can carry Clostridium botulinum spores causing infant botulism. Prelacteal feeds also delay breast milk and carry infection risk.',
      },
      {
        myth: 'Babies need plain water in hot Indian summers even under 6 months.',
        fact: 'Breast milk is ~87% water and hydrates babies fully even in May heat. Extra water before 6 months risks infection and lowers dangerous sodium levels.',
      },
      {
        myth: 'Herbal tonics, gripe water, or carom/cumin water helps digestion daily.',
        fact: 'Not recommended by IAP. Herbal drops/syrups are unregulated, may contain sugar or alcohol traces, and irritate delicate newborn guts. Frequent burping helps gas safely.',
      },
      {
        myth: 'Adding salt and sugar to 6–12 month baby food makes them eat more.',
        fact: 'Avoid added salt and sugar under 12 months. Infant kidneys are still maturing, and natural flavors of dal, banana, pumpkin, and ghee help build healthy lifelong habits.',
      },
      {
        myth: 'Diluted cow or buffalo milk is just like breast milk for babies under 1 year.',
        fact: 'Not as the main drink under 12 months. It has too much protein/minerals for baby kidneys and very little bioavailable iron. Tiny amounts in cooked dishes/curd are okay after 6–8 months.',
      },
      {
        myth: 'Thin colostrum (first yellow milk) should be thrown away.',
        fact: 'Never discard colostrum! It is baby’s first natural immunization — packed with antibodies, protein, and Vitamin A.',
      },
    ],
    sourceNote: 'Based on Indian Academy of Pediatrics (IAP) Infant and Young Child Feeding (IYCF) guidelines.',
  },
  {
    id: 'how-to-change-diaper',
    category: 'newborn_care',
    title: 'How to Change a Diaper Safely & Comfortably',
    subtitle: 'Step-by-step cleaning, rash prevention, cord care & daily targets',
    icon: 'water',
    heroImageKey: 'diaper',
    minAgeMonths: 0,
    maxAgeMonths: 48,
    readMinutes: 3,
    keyTakeaway:
      'Day 6+ goal: 6+ heavy wet diapers every 24h shows good milk intake. Always wipe front to back, air-dry briefly, and keep one hand on baby.',
    sections: [
      {
        heading: 'Daily Wet Diaper Target (Quick Check)',
        bullets: [
          'Day 1: At least 1 wet diaper and dark sticky first stool.',
          'Days 2–5: Roughly 1 extra wet diaper per day of life (2 on day 2, 3 on day 3, etc.), stool turning greenish-brown to yellow.',
          'Day 6 to 6 months: 6 or more heavy wet (pee) diapers in 24 hours reassures you milk intake is good. Dirty (poop) count can range from 3–4 times a day to once every few days in breastfed babies.',
        ],
      },
      {
        heading: '1. Prepare Everything Before Unfastening',
        bullets: [
          'Wash your hands with soap and water (or keep a damp cloth handy).',
          'Lay everything within arm’s reach: a fresh diaper, warm plain water in a clean bowl with soft cotton balls or cloth (or unscented water-based wipes), soothing rash barrier cream, and a spare change of clothes.',
          'Always place baby on a firm flat mat or keep one gentle hand on baby’s tummy at all times so they cannot roll.',
        ],
      },
      {
        heading: '2. Clean Gently — Front to Back',
        bullets: [
          'Unfasten the tabs and fold the messy front downward, keeping baby’s legs lifted softly by the ankles.',
          'For both baby girls and boys, wipe strictly from front toward the back to keep germs away from the urinary area.',
          'Check skin creases around the thighs and bottom gently — leftover moisture inside folds causes redness.',
          'For newborns with an umbilical cord stump, fold the front waistband slightly down below the stump so air helps it dry cleanly.',
        ],
      },
      {
        heading: '3. Air-Dry & Prevent Diaper Rash',
        bullets: [
          'Pat dry softly with a clean cotton towel — never rub delicate skin.',
          'If possible, give 2–3 minutes of bare-bottom airing in a warm room.',
          'Apply a thin layer of plain zinc-oxide barrier cream or pure doctor-approved ointment if skin looks pink.',
          'Fasten the new diaper snug enough for two fingers to slide comfortably at the waistband, and ruffle the leg cuffs outward to prevent leaks.',
        ],
      },
      {
        heading: '4. When to Call Your Pediatrician',
        bullets: [
          'Change every 2–3 hours during the day, and promptly after any dirty diaper to avoid rashes.',
          'Fewer than 6 heavy wet diapers in 24 hours after day 6, dark strong-smelling urine, or dry lips.',
          'Bright red spreading rash with tiny blisters or bleeding that does not improve after 2–3 days.',
          'White/pale chalky stool, black tarry stool after the newborn week, or visible blood in stool.',
        ],
      },
    ],
    sourceNote: 'General newborn hygiene guidance aligned with IAP / WHO infant care practices.',
  },
  {
    id: 'pediatric-red-flags',
    category: 'red_flags',
    title: 'When to Call Your Pediatrician Right Away',
    subtitle: 'Quick offline red-flag checklist for parents',
    icon: 'warning',
    minAgeMonths: 0,
    maxAgeMonths: 48,
    readMinutes: 2,
    keyTakeaway:
      'Trust your parent instinct — if baby looks "just not right", call your pediatrician immediately.',
    sections: [
      {
        heading: 'Go to Emergency / Call Doctor Immediately If',
        bullets: [
          'Baby under 3 months has a fever (≥ 100.4°F / 38°C).',
          'Trouble breathing, fast chest retractions, grunting, or bluish lips/face.',
          'Baby is unusually limp, unresponsive, or too sleepy to wake for feeds.',
          'Choking, persistent forceful projectile vomiting, or green/yellow/bloody vomit.',
          'Blood in stool or a hard, swollen, painful belly.',
        ],
      },
      {
        heading: 'Call Pediatrician Same Day For',
        bullets: [
          'Fewer than 6 heavy wet diapers in 24 hours (after baby is 6+ days old), dark yellow strong-smelling urine, dry mouth, or sunken soft spot.',
          'Refusing 2+ feeds in a row or sudden drop in feeding energy.',
          'Worsening yellowing of eyes, palms, or soles (jaundice).',
          'Skin rash, lip swelling, hives, or vomiting shortly after trying a new food.',
        ],
      },
    ],
    sourceNote: 'Educational checklist only — never delays emergency care.',
  },
];
