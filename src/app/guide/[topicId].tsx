import { useLocalSearchParams } from 'expo-router';

import { GuideDetailScreenBody } from '@/screens/guide-detail-screen';

export default function GuideDetailRoute() {
  const { topicId } = useLocalSearchParams<{ topicId: string }>();
  return <GuideDetailScreenBody topicId={topicId ?? ''} />;
}
