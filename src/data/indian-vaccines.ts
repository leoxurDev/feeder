import type {
  VaccineRecord,
  VaccineScheduleItem,
  VaccineStatus,
} from '@/types/models';

function parseYmdParts(ymd: string): [number, number, number] {
  const [y, m, d] = ymd.split('-').map((n) => Number.parseInt(n, 10));
  return [y || 2026, m || 1, d || 1];
}

function addDaysYmd(ymd: string, days: number): string {
  const [y, m, d] = parseYmdParts(ymd);
  const dt = new Date(y, m - 1, d + days);
  return toLocalYmd(dt);
}

function diffCalendarDays(fromYmd: string, toYmd: string): number {
  const [y1, m1, d1] = parseYmdParts(fromYmd);
  const [y2, m2, d2] = parseYmdParts(toYmd);
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((utc2 - utc1) / 86_400_000);
}

function toLocalYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Indian Academy of Pediatrics (IAP / ACVIP) routine immunization schedule
 * from Birth through Pre-school (4–6 years). Parents should always confirm
 * exact brand pathways, combination shots, and catch-up dates with their pediatrician.
 */
export const INDIAN_VACCINE_SCHEDULE: VaccineScheduleItem[] = [
  // At Birth
  {
    id: 'bcg_0',
    name: 'BCG',
    shortName: 'BCG',
    stageLabel: 'At Birth',
    dueDaysFromBirth: 0,
    windowEndDays: 14,
    protectsAgainst: 'Severe forms of Tuberculosis (TB meningitis & miliary TB)',
    importance:
      'Essential early protection in India where TB exposure risk is high; leaves a small harmless mark over time.',
    route: 'Left upper arm (intradermal)',
    priority: 'essential',
    uipAvailable: true,
  },
  {
    id: 'hepb_0',
    name: 'Hepatitis B (Birth Dose)',
    shortName: 'Hep B-0',
    stageLabel: 'At Birth',
    dueDaysFromBirth: 0,
    windowEndDays: 1,
    protectsAgainst: 'Hepatitis B liver infection passed at or after birth',
    importance:
      'Best given within 24 hours of delivery to protect the newborn’s liver against lifelong chronic infection.',
    route: 'Thigh injection',
    priority: 'essential',
    uipAvailable: true,
  },
  {
    id: 'opv_0',
    name: 'OPV-0 (Zero Dose)',
    shortName: 'OPV-0',
    stageLabel: 'At Birth',
    dueDaysFromBirth: 0,
    windowEndDays: 15,
    protectsAgainst: 'Polio (paralytic poliomyelitis)',
    importance:
      'Painless oral drops given before hospital discharge to build early gut immunity against polio.',
    route: 'Oral drops',
    priority: 'essential',
    uipAvailable: true,
  },

  // 6 Weeks
  {
    id: 'dtwp_1',
    name: 'DTwP / DTaP-1 (6-in-1 / 5-in-1)',
    shortName: 'DTP-1',
    stageLabel: '6 Weeks',
    dueDaysFromBirth: 42,
    windowEndDays: 56,
    protectsAgainst: 'Diphtheria, Tetanus & Pertussis (Whooping cough)',
    importance:
      'Whooping cough can be dangerous for young infants. Often given together in a single combination injection.',
    route: 'Thigh injection (combo)',
    priority: 'essential',
    uipAvailable: true,
  },
  {
    id: 'ipv_1',
    name: 'IPV-1 (Inactivated Polio)',
    shortName: 'IPV-1',
    stageLabel: '6 Weeks',
    dueDaysFromBirth: 42,
    windowEndDays: 56,
    protectsAgainst: 'Polio (bloodstream immunity)',
    importance:
      'Injected polio protection gives strong lasting immunity with zero risk of vaccine-associated paralysis.',
    route: 'Thigh injection (combo)',
    priority: 'essential',
    uipAvailable: true,
  },
  {
    id: 'hib_1',
    name: 'Hib-1',
    shortName: 'Hib-1',
    stageLabel: '6 Weeks',
    dueDaysFromBirth: 42,
    windowEndDays: 56,
    protectsAgainst: 'Bacterial meningitis & severe pneumonia',
    importance:
      'Guards babies under 2 years against serious brain and lung infections caused by Haemophilus influenzae type b.',
    route: 'Thigh injection (combo)',
    priority: 'essential',
    uipAvailable: true,
  },
  {
    id: 'hepb_1',
    name: 'Hepatitis B-2',
    shortName: 'Hep B-2',
    stageLabel: '6 Weeks',
    dueDaysFromBirth: 42,
    windowEndDays: 56,
    protectsAgainst: 'Hepatitis B liver infection',
    importance:
      'Second shot continuing strong liver immunity; usually bundled inside your 6-week pentavalent/hexavalent vaccine.',
    route: 'Thigh injection (combo)',
    priority: 'essential',
    uipAvailable: true,
  },
  {
    id: 'rota_1',
    name: 'Rotavirus-1',
    shortName: 'Rota-1',
    stageLabel: '6 Weeks',
    dueDaysFromBirth: 42,
    windowEndDays: 56,
    protectsAgainst: 'Severe dehydrating infant diarrhea',
    importance:
      'Prevents hospitalizations from severe viral vomiting and loose motions common in Indian summers and monsoons.',
    route: 'Oral drops',
    priority: 'essential',
    uipAvailable: true,
  },
  {
    id: 'pcv_1',
    name: 'PCV-1 (Pneumococcal)',
    shortName: 'PCV-1',
    stageLabel: '6 Weeks',
    dueDaysFromBirth: 42,
    windowEndDays: 56,
    protectsAgainst: 'Pneumococcal pneumonia, ear & brain infections',
    importance:
      'Major protection against the leading bacterial cause of severe chest infections in babies.',
    route: 'Thigh injection',
    priority: 'essential',
    uipAvailable: true,
  },

  // 10 Weeks
  {
    id: 'dtwp_2',
    name: 'DTwP / DTaP-2',
    shortName: 'DTP-2',
    stageLabel: '10 Weeks',
    dueDaysFromBirth: 70,
    windowEndDays: 84,
    protectsAgainst: 'Diphtheria, Tetanus & Whooping cough',
    importance: 'Strengthens antibody levels started at 6 weeks.',
    route: 'Thigh injection (combo)',
    priority: 'essential',
    uipAvailable: true,
  },
  {
    id: 'ipv_2',
    name: 'IPV-2',
    shortName: 'IPV-2',
    stageLabel: '10 Weeks',
    dueDaysFromBirth: 70,
    windowEndDays: 84,
    protectsAgainst: 'Polio',
    importance: 'Builds reliable injectable immunity alongside oral drops.',
    route: 'Thigh injection (combo)',
    priority: 'essential',
    uipAvailable: true,
  },
  {
    id: 'hib_2',
    name: 'Hib-2',
    shortName: 'Hib-2',
    stageLabel: '10 Weeks',
    dueDaysFromBirth: 70,
    windowEndDays: 84,
    protectsAgainst: 'Hib meningitis & pneumonia',
    importance: 'Keeps rising protection active through the peak infant risk months.',
    route: 'Thigh injection (combo)',
    priority: 'essential',
    uipAvailable: true,
  },
  {
    id: 'rota_2',
    name: 'Rotavirus-2',
    shortName: 'Rota-2',
    stageLabel: '10 Weeks',
    dueDaysFromBirth: 70,
    windowEndDays: 84,
    protectsAgainst: 'Severe viral diarrhea',
    importance: 'Continues oral gut protection against dehydration.',
    route: 'Oral drops',
    priority: 'essential',
    uipAvailable: true,
  },
  {
    id: 'pcv_2',
    name: 'PCV-2',
    shortName: 'PCV-2',
    stageLabel: '10 Weeks',
    dueDaysFromBirth: 70,
    windowEndDays: 84,
    protectsAgainst: 'Pneumococcal infections',
    importance: 'Boosts lung and ear protection in the first year.',
    route: 'Thigh injection',
    priority: 'essential',
    uipAvailable: true,
  },

  // 14 Weeks
  {
    id: 'dtwp_3',
    name: 'DTwP / DTaP-3',
    shortName: 'DTP-3',
    stageLabel: '14 Weeks',
    dueDaysFromBirth: 98,
    windowEndDays: 112,
    protectsAgainst: 'Diphtheria, Tetanus & Whooping cough',
    importance: 'Completes the primary 3-dose infant series for strong first-year immunity.',
    route: 'Thigh injection (combo)',
    priority: 'essential',
    uipAvailable: true,
  },
  {
    id: 'ipv_3',
    name: 'IPV-3',
    shortName: 'IPV-3',
    stageLabel: '14 Weeks',
    dueDaysFromBirth: 98,
    windowEndDays: 112,
    protectsAgainst: 'Polio',
    importance: 'Completes the primary polio injection series.',
    route: 'Thigh injection (combo)',
    priority: 'essential',
    uipAvailable: true,
  },
  {
    id: 'hib_3',
    name: 'Hib-3',
    shortName: 'Hib-3',
    stageLabel: '14 Weeks',
    dueDaysFromBirth: 98,
    windowEndDays: 112,
    protectsAgainst: 'Hib meningitis & pneumonia',
    importance: 'Completes primary protection before baby becomes mobile.',
    route: 'Thigh injection (combo)',
    priority: 'essential',
    uipAvailable: true,
  },
  {
    id: 'rota_3',
    name: 'Rotavirus-3 (if 3-dose brand)',
    shortName: 'Rota-3',
    stageLabel: '14 Weeks',
    dueDaysFromBirth: 98,
    windowEndDays: 112,
    protectsAgainst: 'Severe viral diarrhea',
    importance: 'Required for 3-dose rotavirus brands — ask your doctor which brand was started.',
    route: 'Oral drops',
    priority: 'recommended',
    uipAvailable: true,
  },
  {
    id: 'pcv_3',
    name: 'PCV-3',
    shortName: 'PCV-3',
    stageLabel: '14 Weeks',
    dueDaysFromBirth: 98,
    windowEndDays: 112,
    protectsAgainst: 'Pneumococcal infections',
    importance: 'Completes primary pneumococcal doses ahead of the 15-month booster.',
    route: 'Thigh injection',
    priority: 'essential',
    uipAvailable: true,
  },

  // 6 Months
  {
    id: 'flu_1',
    name: 'Influenza (IIV) – Dose 1',
    shortName: 'Flu-1',
    stageLabel: '6 Months',
    dueDaysFromBirth: 180,
    windowEndDays: 210,
    protectsAgainst: 'Seasonal flu & severe respiratory complications',
    importance:
      'Strongly recommended by IAP before monsoon/winter seasons; babies under 5 face higher flu hospitalization risk.',
    route: 'Thigh injection',
    priority: 'recommended',
    uipAvailable: false,
  },
  {
    id: 'tcv_1',
    name: 'Typhoid Conjugate Vaccine (TCV)',
    shortName: 'TCV',
    stageLabel: '6–9 Months',
    dueDaysFromBirth: 185,
    windowEndDays: 270,
    protectsAgainst: 'Typhoid fever',
    importance:
      'Very important in India as babies start solid foods and water; gives strong long-lasting protection.',
    route: 'Thigh injection',
    priority: 'recommended',
    uipAvailable: false,
  },

  // 7 Months
  {
    id: 'flu_2',
    name: 'Influenza (IIV) – Dose 2',
    shortName: 'Flu-2',
    stageLabel: '7 Months',
    dueDaysFromBirth: 210,
    windowEndDays: 240,
    protectsAgainst: 'Seasonal flu',
    importance: 'Second dose 4 weeks after Flu-1 completes full first-time protection.',
    route: 'Thigh injection',
    priority: 'recommended',
    uipAvailable: false,
  },

  // 9 Months
  {
    id: 'mmr_1',
    name: 'MMR-1 (Measles, Mumps, Rubella)',
    shortName: 'MMR-1',
    stageLabel: '9 Months',
    dueDaysFromBirth: 270,
    windowEndDays: 300,
    protectsAgainst: 'Measles, Mumps & Rubella',
    importance:
      'Critical milestone vaccine guarding against high fever, pneumonia, and ear complications from measles.',
    route: 'Subcutaneous injection',
    priority: 'essential',
    uipAvailable: true,
  },

  // 12 Months
  {
    id: 'hepa_1',
    name: 'Hepatitis A – Dose 1',
    shortName: 'Hep A-1',
    stageLabel: '12 Months',
    dueDaysFromBirth: 365,
    windowEndDays: 400,
    protectsAgainst: 'Food & water-borne Hepatitis A jaundice',
    importance:
      'Common viral liver infection in India once toddlers eat outside or family meals.',
    route: 'Thigh / arm injection',
    priority: 'recommended',
    uipAvailable: false,
  },

  // 15 Months
  {
    id: 'mmr_2',
    name: 'MMR-2',
    shortName: 'MMR-2',
    stageLabel: '15 Months',
    dueDaysFromBirth: 455,
    windowEndDays: 495,
    protectsAgainst: 'Measles, Mumps & Rubella',
    importance: 'Second dose closes the small gap in immunity and gives long-term protection.',
    route: 'Injection',
    priority: 'essential',
    uipAvailable: true,
  },
  {
    id: 'varicella_1',
    name: 'Varicella-1 (Chickenpox)',
    shortName: 'Chickenpox-1',
    stageLabel: '15 Months',
    dueDaysFromBirth: 455,
    windowEndDays: 500,
    protectsAgainst: 'Chickenpox blisters, skin infection & fever',
    importance: 'Prevents painful itchy outbreaks and missed nursery days.',
    route: 'Subcutaneous injection',
    priority: 'recommended',
    uipAvailable: false,
  },
  {
    id: 'pcv_b',
    name: 'PCV Booster',
    shortName: 'PCV-B',
    stageLabel: '12–15 Months',
    dueDaysFromBirth: 455,
    windowEndDays: 500,
    protectsAgainst: 'Pneumococcal pneumonia & meningitis',
    importance: 'Maintains high antibody levels throughout toddlerhood.',
    route: 'Injection',
    priority: 'essential',
    uipAvailable: true,
  },

  // 16–18 Months
  {
    id: 'dtwp_b1',
    name: 'DTwP / DTaP Booster 1 (+ IPV/Hib B1)',
    shortName: 'DTP-B1',
    stageLabel: '16–18 Months',
    dueDaysFromBirth: 510,
    windowEndDays: 560,
    protectsAgainst: 'Diphtheria, Tetanus, Pertussis, Polio & Hib',
    importance: 'Key toddler booster sustaining immunity from the 6–14 week series.',
    route: 'Injection (combo)',
    priority: 'essential',
    uipAvailable: true,
  },
  {
    id: 'hepa_2',
    name: 'Hepatitis A – Dose 2 (if inactivated)',
    shortName: 'Hep A-2',
    stageLabel: '18–19 Months',
    dueDaysFromBirth: 550,
    windowEndDays: 600,
    protectsAgainst: 'Hepatitis A jaundice',
    importance: 'Second dose (6 months after Dose 1) for long-term protection if killed vaccine was used.',
    route: 'Injection',
    priority: 'recommended',
    uipAvailable: false,
  },

  // 2 Years
  {
    id: 'flu_y2',
    name: 'Annual Influenza (Year 2)',
    shortName: 'Flu (2y)',
    stageLabel: '2 Years',
    dueDaysFromBirth: 730,
    windowEndDays: 790,
    protectsAgainst: 'Updated yearly flu strains',
    importance: 'Flu strains change every year — an annual shot keeps toddlers healthier during school & rains.',
    route: 'Upper arm injection',
    priority: 'optional',
    uipAvailable: false,
  },

  // 4–6 Years
  {
    id: 'dtwp_b2',
    name: 'DTwP / DTaP Booster 2',
    shortName: 'DTP-B2',
    stageLabel: '4–6 Years',
    dueDaysFromBirth: 1460,
    windowEndDays: 1825,
    protectsAgainst: 'Diphtheria, Tetanus & Whooping cough',
    importance: 'Pre-school booster required before entering primary school.',
    route: 'Upper arm injection',
    priority: 'essential',
    uipAvailable: true,
  },
  {
    id: 'varicella_2',
    name: 'Varicella-2 (Chickenpox Booster)',
    shortName: 'Chickenpox-2',
    stageLabel: '4–6 Years',
    dueDaysFromBirth: 1460,
    windowEndDays: 1825,
    protectsAgainst: 'Chickenpox',
    importance: 'Strengthens immunity before full school exposure.',
    route: 'Subcutaneous injection',
    priority: 'recommended',
    uipAvailable: false,
  },
  {
    id: 'mmr_3',
    name: 'MMR-3',
    shortName: 'MMR-3',
    stageLabel: '4–6 Years',
    dueDaysFromBirth: 1460,
    windowEndDays: 1825,
    protectsAgainst: 'Measles, Mumps & Rubella',
    importance: 'Additional school-entry dose advised in private pediatric clinics.',
    route: 'Injection',
    priority: 'optional',
    uipAvailable: false,
  },
];

export interface EvaluatedVaccine {
  item: VaccineScheduleItem;
  status: VaccineStatus;
  dueDateKey: string;
  daysUntilDue: number;
  record?: VaccineRecord;
}

export function evaluateVaccineSchedule(
  dob: string,
  records: Record<string, VaccineRecord>,
  now: Date = new Date()
): EvaluatedVaccine[] {
  const todayYmd = toLocalYmd(now);
  const babyAgeDays = diffCalendarDays(dob, todayYmd);

  return INDIAN_VACCINE_SCHEDULE.map((item) => {
    const dueDateKey = addDaysYmd(dob, item.dueDaysFromBirth);
    const overdueCutoffKey = addDaysYmd(dob, item.windowEndDays + 7);
    const daysUntilDue = diffCalendarDays(todayYmd, dueDateKey);
    const record = records[item.id];
    const isHospitalBirthDose = item.stageLabel === 'At Birth';

    let status: VaccineStatus;
    if (record) {
      status = 'given';
    } else if (isHospitalBirthDose && babyAgeDays < 30) {
      // Calm confirmation state for newborns before parents check hospital discharge notes
      status = 'due_soon';
    } else if (todayYmd > overdueCutoffKey) {
      status = 'overdue';
    } else if (daysUntilDue <= 30) {
      status = 'due_soon';
    } else {
      status = 'upcoming';
    }

    return { item, status, dueDateKey, daysUntilDue, record };
  });
}

export function getNextPriorityVaccines(
  dob: string,
  records: Record<string, VaccineRecord>,
  now: Date = new Date()
): {
  overdue: EvaluatedVaccine[];
  dueSoon: EvaluatedVaccine[];
  nextMilestoneDateKey: string | null;
  nextMilestoneLabel: string | null;
  nextMilestoneItems: EvaluatedVaccine[];
  completedCount: number;
  totalCount: number;
} {
  const evaluated = evaluateVaccineSchedule(dob, records, now);
  const overdue = evaluated.filter((e) => e.status === 'overdue');
  const dueSoon = evaluated.filter((e) => e.status === 'due_soon');
  const pending = evaluated.filter((e) => e.status !== 'given');
  const completedCount = evaluated.length - pending.length;

  const firstPending = pending[0] ?? null;
  const nextMilestoneDateKey = firstPending ? firstPending.dueDateKey : null;
  const nextMilestoneLabel = firstPending ? firstPending.item.stageLabel : null;
  const nextMilestoneItems = firstPending
    ? pending.filter((e) => e.item.stageLabel === firstPending.item.stageLabel)
    : [];

  return {
    overdue,
    dueSoon,
    nextMilestoneDateKey,
    nextMilestoneLabel,
    nextMilestoneItems,
    completedCount,
    totalCount: evaluated.length,
  };
}
