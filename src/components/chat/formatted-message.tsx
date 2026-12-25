import { StyleSheet, Text, View } from 'react-native';

import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Clean Helvetica Neue formatter for AI replies:
 * renders **bold**, *italic*, headings, bullet lists, and numbered lists
 * with zero raw asterisk leaks.
 */
export function FormattedMessage({
  text,
  textColor,
}: {
  text: string;
  textColor: string;
}) {
  const theme = useTheme();
  const lines = text.split('\n');

  return (
    <View style={styles.wrap}>
      {lines.map((rawLine, idx) => {
        const line = rawLine.trimEnd();
        if (!line.trim()) {
          return <View key={idx} style={styles.spacer} />;
        }

        const bulletMatch = line.match(/^\s*[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <View key={idx} style={styles.bulletRow}>
              <View style={[styles.dot, { backgroundColor: theme.primary }]} />
              <Text selectable style={[styles.body, styles.flex, { color: textColor }]}>
                {renderInlineFormatting(bulletMatch[1])}
              </Text>
            </View>
          );
        }

        const numMatch = line.match(/^\s*(\d+\.)\s+(.*)$/);
        if (numMatch) {
          return (
            <View key={idx} style={styles.bulletRow}>
              <Text selectable style={[styles.num, { color: theme.primary }]}>
                {numMatch[1]}
              </Text>
              <Text selectable style={[styles.body, styles.flex, { color: textColor }]}>
                {renderInlineFormatting(numMatch[2])}
              </Text>
            </View>
          );
        }

        const headingMatch = line.match(/^#{1,3}\s+(.*)$/);
        if (headingMatch) {
          return (
            <Text key={idx} selectable style={[styles.heading, { color: textColor }]}>
              {headingMatch[1].replace(/\*\*/g, '').replace(/\*/g, '')}
            </Text>
          );
        }

        return (
          <Text key={idx} selectable style={[styles.body, { color: textColor }]}>
            {renderInlineFormatting(line)}
          </Text>
        );
      })}
    </View>
  );
}

function renderInlineFormatting(segment: string) {
  // Tokenize **bold** and *italic* segments cleanly
  const parts = segment.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <Text key={i} style={styles.bold}>
          {part.slice(2, -2)}
        </Text>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <Text key={i} style={styles.italic}>
          {part.slice(1, -1)}
        </Text>
      );
    }
    return part;
  });
}

const styles = StyleSheet.create({
  wrap: { gap: 4 },
  spacer: { height: 6 },
  flex: { flex: 1 },
  heading: {
    fontFamily: Fonts.display,
    fontSize: 15.5,
    lineHeight: 21,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginTop: 4,
  },
  body: {
    fontFamily: Fonts.sans,
    fontSize: 14.5,
    lineHeight: 21.5,
    fontWeight: '400',
  },
  bold: {
    fontFamily: Fonts.sans,
    fontWeight: '700',
  },
  italic: {
    fontFamily: Fonts.sans,
    fontStyle: 'italic',
    opacity: 0.85,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    paddingLeft: 2,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginTop: 8.5,
  },
  num: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 21.5,
    fontWeight: '700',
    minWidth: 18,
  },
});
