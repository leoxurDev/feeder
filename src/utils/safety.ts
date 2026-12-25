const RED_FLAG_PATTERNS: { pattern: RegExp; label: string }[] = [
  { pattern: /\b(not breathing|trouble breathing|hard to breathe|blue lips|turning blue|gasping)\b/i, label: 'breathing difficulty or bluish lips' },
  { pattern: /\b(chok(e|ed|ing)|unresponsive|limp|seizure|convulsion|won'?t wake|not waking)\b/i, label: 'choking, unresponsiveness, or seizure' },
  { pattern: /\b(blood in (stool|poop|vomit)|bloody stool|green vomit|bile)\b/i, label: 'blood in stool or green/bloody vomit' },
  { pattern: /\b(high fever|100\.4|38\s?c|fever.{0,20}(newborn|week|month old|days? old))\b/i, label: 'fever in a young baby' },
  { pattern: /\b(no wet diaper|not peeing|haven'?t peed|sunken soft spot|fontanelle|dehydrat(ed|ion))\b/i, label: 'possible dehydration (very low wet diapers)' },
  { pattern: /\b(projectile vomit|swollen belly|yellow(ish)? eyes|severe jaundice)\b/i, label: 'severe vomiting, swollen belly, or worsening jaundice' },
];

export interface RedFlagCheckResult {
  isRedFlag: boolean;
  reasons: string[];
}

export function detectRedFlags(text: string): RedFlagCheckResult {
  const reasons: string[] = [];
  for (const item of RED_FLAG_PATTERNS) {
    if (item.pattern.test(text)) {
      reasons.push(item.label);
    }
  }
  return {
    isRedFlag: reasons.length > 0,
    reasons,
  };
}
