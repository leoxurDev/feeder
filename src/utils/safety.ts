const RED_FLAG_PATTERNS: { pattern: RegExp; label: string }[] = [
  {
    pattern: /\b(not breathing|stopped breathing|stops breathing|trouble breathing|hard to breathe|fast breathing|gasping|blue lips|turning blue|wheez(e|ing)|stridor)\b|மூச்சு திணற|सांस (नहीं|लेने में दिक्कत)/i,
    label: 'breathing difficulty or bluish lips',
  },
  {
    pattern: /\b(chok(e|ed|ing)|unresponsive|limp|floppy|lethargic|lethargy|seizure|convulsion|won'?t wake|not waking)\b|வலிப்பு|மயக்க|बेहोश|दौरा/i,
    label: 'choking, lethargy, unresponsiveness, or seizure',
  },
  {
    pattern: /\b(swollen (lip|lips|tongue|face|throat)|anaphylax|hives|spreading rash|severe allerg)/i,
    label: 'possible severe allergic reaction',
  },
  {
    pattern: /\b(bleeding|blood in (stool|poop|vomit)|bloody stool|green vomit|yellow vomit|bile|pale stool|white stool|chalky stool)\b|ரத்த வாந்தி|மலத்தில் ரத்தம்|खून की उल्टी/i,
    label: 'bleeding, blood in stool, pale stool, or green/bloody vomit',
  },
  {
    pattern: /\b(high fever|100\.4|10[1-5](?:\.\d)?\s?(?:°|deg(?:rees)?)?\s?f?\b|temp(?:erature)?\s*(?:of|is|was|:)?\s*(?:3[89]|4[0-2]|10[0-5])(?:\.\d)?\b|(?:3[89]|4[0-2])(?:\.\d)?\s?(?:°\s*c?\b|deg(?:rees)?\s*c?\b|c\b)|baby has fever|(newborn|week|days? old|month old).{0,25}fever|fever.{0,25}(newborn|week|days? old|month old))\b|அதிக காய்ச்சல்|காய்ச்சல்|तेज बुखार|बुखार/i,
    label: 'fever in a baby',
  },
  {
    pattern: /\b(no wet diaper|not peeing|haven'?t peed|refus(e|es|ing) to (feed|eat|drink)|won'?t (feed|eat|drink)|not (feeding|eating|drinking)|sunken soft spot|bulging soft spot|fontanelle|dehydrat(ed|ion)|stiff neck)\b/i,
    label: 'possible dehydration or refusal to feed',
  },
  {
    pattern: /\b(projectile vomit|won'?t stop vomiting|severe diarrhea|swollen belly|yellow(ish)? (eyes|skin)|yellow baby|jaundice)\b|மஞ்சள் காமாலை|पीलिया/i,
    label: 'severe vomiting, diarrhea, swollen belly, or jaundice',
  },
  {
    pattern: /\b((?:swallowed|ate|drank|ingested)\s+(?:\w+\s+){0,2}(?:battery|coin|magnet|button|sharp|pill|tablet|medicine|syrup|drops|chemical|bleach|detergent|cleaner)|(?:gave|fed)\s+honey\s+to.{0,30}(?:newborn|baby|infant|under\s*(?:1|one|12\s*m|a\s*year)|\d+\s*-?\s*(?:day|week|month)))\b/i,
    label: 'urgent swallowing or infant botulism safety concern',
  },
];

// Exclude calm educational phrasing like "choking safety tips" so recipe requests don't trigger alarms.
const EDUCATIONAL_EXCLUSIONS: RegExp[] = [
  /\bchoking\s+(safety|prevention|tips|risk|rules|hazard|guide|notes?)\b/gi,
  /\bprevent(ing)?\s+choking\b/gi,
  /\bavoid\s+choking\b/gi,
  /\bhoney\s+(safe|safety|before|under|when)\b/gi,
];

export interface RedFlagCheckResult {
  isRedFlag: boolean;
  reasons: string[];
}

export function detectRedFlags(text: string): RedFlagCheckResult {
  let cleaned = text;
  for (const ex of EDUCATIONAL_EXCLUSIONS) {
    cleaned = cleaned.replace(ex, ' ');
  }
  const reasons: string[] = [];
  for (const item of RED_FLAG_PATTERNS) {
    if (item.pattern.test(cleaned)) {
      reasons.push(item.label);
    }
  }
  return {
    isRedFlag: reasons.length > 0,
    reasons,
  };
}
