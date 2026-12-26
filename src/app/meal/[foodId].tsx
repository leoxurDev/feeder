import { useLocalSearchParams } from 'expo-router';

import { MealDetailScreenBody } from '@/screens/meal-detail-screen';

export default function MealDetailRoute() {
  const { foodId } = useLocalSearchParams<{ foodId: string }>();
  const key = Array.isArray(foodId) ? foodId[0] ?? '' : foodId ?? '';
  return <MealDetailScreenBody key={key} foodId={key} />;
}
