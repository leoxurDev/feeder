import { Stack } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppIcon } from '@/components/app-icon';
import { DiaperGuideIllustration } from '@/components/guides/diaper-guide-illustration';
import { ThemedText } from '@/components/themed-text';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { GUIDE_CATEGORY_LABELS, INDIAN_FEEDING_GUIDES } from '@/data/indian-guides';
import { useTheme } from '@/hooks/use-theme';
import { useApp } from '@/store/app-context';
import { Button } from '@/components/ui/button';

export function GuideDetailScreenBody({ topicId }: { topicId: string }) {
  const theme = useTheme();
  const { bookmarkedGuideIds, toggleGuideBookmark } = useApp();
  const topic = INDIAN_FEEDING_GUIDES.find((g) => g.id === topicId);

  if (!topic) {
    return (
      <View style={[styles.missing, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ title: 'Guide' }} />
        <EmptyState
          icon="book"
          title="Guide not found"
          description="Return to the Log tab to browse all Indian baby feeding guides."
        />
      </View>
    );
  }

  const isRed = topic.category === 'red_flags';
  const isSaved = bookmarkedGuideIds.includes(topic.id);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.scrollContent}>
      <Stack.Screen options={{ title: GUIDE_CATEGORY_LABELS[topic.category] }} />
      <View style={styles.inner}>
        <View style={styles.badges}>
          <Badge label={GUIDE_CATEGORY_LABELS[topic.category]} tone={isRed ? 'danger' : 'veg'} />
          <Badge label={`${topic.readMinutes} min read`} tone="neutral" />
          <Button
            title={isSaved ? 'Pinned' : 'Pin Guide'}
            icon={isSaved ? 'bookmarkFill' : 'bookmark'}
            variant={isSaved ? 'veg' : 'secondary'}
            size="sm"
            onPress={() => toggleGuideBookmark(topic.id)}
            style={{ marginLeft: 'auto' }}
          />
        </View>

        <ThemedText type="title">{topic.title}</ThemedText>
        <ThemedText type="default" themeColor="textSecondary">
          {topic.subtitle}
        </ThemedText>

        {topic.heroImageKey === 'diaper' ? (
          <Animated.View entering={FadeInDown.duration(280)}>
            <DiaperGuideIllustration />
          </Animated.View>
        ) : null}

        <Card tone={isRed ? 'dangerSoft' : 'primarySoft'} style={styles.takeaway}>
          <AppIcon
            name={isRed ? 'warning' : 'sparkles'}
            size={20}
            color={isRed ? theme.dangerText : theme.primaryText}
          />
          <View style={{ flex: 1, gap: 2 }}>
            <ThemedText type="caption" style={{ color: isRed ? theme.dangerText : theme.primaryText, fontWeight: '700' }}>
              KEY TAKEAWAY
            </ThemedText>
            <ThemedText type="smallBold">{topic.keyTakeaway}</ThemedText>
          </View>
        </Card>

        {topic.sections.map((sec) => (
          <Card key={sec.heading} style={styles.sectionCard}>
            <ThemedText type="section">{sec.heading}</ThemedText>
            {sec.bullets.map((b) => (
              <View key={b} style={styles.bulletRow}>
                <View style={[styles.dot, { backgroundColor: isRed ? theme.danger : theme.primary }]} />
                <ThemedText selectable type="default" style={{ flex: 1 }}>
                  {b}
                </ThemedText>
              </View>
            ))}
          </Card>
        ))}

        {topic.myths && topic.myths.length > 0 ? (
          <View style={styles.mythGroup}>
            <ThemedText type="section">Common Myths vs. Facts</ThemedText>
            {topic.myths.map((item) => (
              <Card key={item.myth} style={styles.mythCard}>
                <View style={styles.mythPart}>
                  <Badge label="MYTH" tone="danger" />
                  <ThemedText type="smallBold">{item.myth}</ThemedText>
                </View>
                <View style={[styles.divider, { backgroundColor: theme.border }]} />
                <View style={styles.mythPart}>
                  <Badge label="FACT" tone="veg" />
                  <ThemedText type="small" themeColor="textSecondary">
                    {item.fact}
                  </ThemedText>
                </View>
              </Card>
            ))}
          </View>
        ) : null}

        <ThemedText type="caption" themeColor="textMuted" style={styles.source}>
          {topic.sourceNote}
        </ThemedText>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, padding: Spacing.four, justifyContent: 'center' },
  scrollContent: { padding: Spacing.four, paddingBottom: 48, alignItems: 'center' },
  inner: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.four },
  badges: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' },
  takeaway: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  sectionCard: { gap: Spacing.three },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two + 2 },
  dot: { width: 7, height: 7, borderRadius: 4, marginTop: 8 },
  mythGroup: { gap: Spacing.three },
  mythCard: { gap: Spacing.three },
  mythPart: { gap: 6 },
  divider: { height: 1 },
  source: { textAlign: 'center', paddingTop: Spacing.two },
});
