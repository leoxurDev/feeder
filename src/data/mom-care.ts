export interface MomEncouragement {
  id: string;
  text: string;
  tip: string;
}

export const MOM_ENCOURAGEMENTS: MomEncouragement[] = [
  {
    id: 'm1',
    text: 'You are doing an extraordinary job, one calm feed at a time.',
    tip: 'Drop your shoulders, unclench your jaw, and take three slow breaths.',
  },
  {
    id: 'm2',
    text: 'Your baby does not need perfection — only your warm, steady presence.',
    tip: 'Sip a glass of warm water right next to you while feeding.',
  },
  {
    id: 'm3',
    text: 'Rest is productive too. Every quiet pause helps your body heal and recharge.',
    tip: 'Try leaning your head gently side to side for 20 seconds after burping.',
  },
  {
    id: 'm4',
    text: 'Feeding days can feel long, yet every cuddle builds deep trust and comfort.',
    tip: 'Keep a nourishing snack (nuts, fruit, or roasted oats) within arm reach.',
  },
  {
    id: 'm5',
    text: 'Ask for help freely — sharing the load gives your baby a happier, steadier parent.',
    tip: 'A 10-minute solo shower or balcony breeze can reset your whole afternoon.',
  },
  {
    id: 'm6',
    text: 'Small routines add up to big strength. You know your baby better than anyone.',
    tip: 'Roll both wrists and stretch your upper back gently between sessions.',
  },
  {
    id: 'm7',
    text: 'Hard nights always pass. You are stronger and gentler than you realize.',
    tip: 'Dim the lights softly during night feeds so both of you drift back peacefully.',
  },
  {
    id: 'm8',
    text: 'Nourishing yourself matters just as much as nourishing your little one.',
    tip: 'Pair your next feed with a warm drink and a comfy cushion behind your lower back.',
  },
];

export function getGreetingForHour(hour: number): {
  title: string;
  subtitle: string;
  icon: 'sun' | 'moon' | 'sparkles';
} {
  if (hour >= 5 && hour < 12) {
    return {
      title: 'Good morning',
      subtitle: 'Fresh light, slow breaths, and a calm start together.',
      icon: 'sun',
    };
  }
  if (hour >= 12 && hour < 17) {
    return {
      title: 'Good afternoon',
      subtitle: 'Remember a warm meal and a glass of water for yourself.',
      icon: 'sun',
    };
  }
  if (hour >= 17 && hour < 21) {
    return {
      title: 'Good evening',
      subtitle: 'Wind down gently — loosen your shoulders and rest your back.',
      icon: 'sparkles',
    };
  }
  return {
    title: 'Peaceful night',
    subtitle: 'Soft lighting, quiet voices — you are doing wonderfully tonight.',
    icon: 'moon',
  };
}
