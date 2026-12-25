import { useLocalSearchParams } from 'expo-router';

import { MealDetailScreenBody } from '@/screens/meal-detail-screen';

export default function MealDetailRoute() {
  const { foodId } = useLocalSearchParams<{ foodId: string }>();
  return <MealDetailScreenBody foodId={foodId ?? ''} />;
}
