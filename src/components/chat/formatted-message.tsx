import { StyleSheet, Text, View } from 'react-native';

import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Clean markdown formatter for AI replies:
 * renders **bold**, *italic*, ***bold italic***, inline `code`, headings,
 * horizontal rules, bullet lists (incl. nested indentation), and numbered lists.
 */
export function FormattedMessage({
  text,
  textColor,
  showCursor = false,
}: {
  text: string;
  textColor: string;
  showCursor?: boolean;
}) {
  const theme = useTheme();
  const lines = text.split('\n');

  return (
    <View style={styles.wrap}>
      {lines.map((rawLine, idx) => {
        const line = rawLine.trimEnd();
        const isLast = idx === lines.length - 1;
        if (!line.trim()) {
          return <View key={idx} style={styles.spacer} />;
        }

        if (/^---+$/.test(line.trim())) {
          return <View key={idx} style={[styles.rule, { backgroundColor: theme.border }]} />;
        }

        const bulletMatch = line.match(/^(\s*)[-*•]\s+(.*)$/);
        if (bulletMatch) {
          const indentLevel = Math.min(2, Math.floor(bulletMatch[1].length / 2));
          return (
            <View key={idx} style={[styles.bulletRow, { paddingLeft: 2 + indentLevel * 14 }]}>
              <View style={[styles.dot, { backgroundColor: theme.primary }]} />
              <Text selectable style={[styles.body, styles.flex, { color: textColor }]}>
                {renderInlineFormatting(bulletMatch[2])}
                {showCursor && isLast ? ' ▍' : ''}
              </Text>
            </View>
          );
        }

        const numMatch = line.match(/^\s*(\d+\.)\s+(.*)$/);
        if (numMatch) {
          return (
            <View key={idx} style={styles.bulletRow}>
              <Text selectable style={[styles.num, { color: theme.primaryText }]}>
                {numMatch[1]}
              </Text>
              <Text selectable style={[styles.body, styles.flex, { color: textColor }]}>
                {renderInlineFormatting(numMatch[2])}
                {showCursor && isLast ? ' ▍' : ''}
              </Text>
            </View>
          );
        }

        const headingMatch = line.match(/^#{1,4}\s+(.*)$/);
        if (headingMatch) {
          return (
            <Text key={idx} selectable style={[styles.heading, { color: textColor }]}>
              {headingMatch[1].replace(/\*+/g, '')}
              {showCursor && isLast ? ' ▍' : ''}
            </Text>
          );
        }

        return (
          <Text key={idx} selectable style={[styles.body, { color: textColor }]}>
            {renderInlineFormatting(line)}
            {showCursor && isLast ? ' ▍' : ''}
          </Text>
        );
      })}
    </View>
  );
}

function renderInlineFormatting(segment: string) {
  const parts = segment.split(/(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('***') && part.endsWith('***') && part.length > 6) {
      return (
        <Text key={i} style={[styles.bold, styles.italic]}>
          {part.slice(3, -3)}
        </Text>
      );
    }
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
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <Text key={i} style={styles.code}>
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
  rule: { height: 1, marginVertical: 4 },
  flex: { flex: 1 },
  heading: {
    fontFamily: Fonts.display,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginTop: 4,
  },
  body: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '400',
  },
  bold: {
    fontFamily: Fonts.sans,
    fontWeight: '700',
  },
  italic: {
    fontFamily: Fonts.sans,
    fontStyle: 'italic',
    opacity: 0.88,
  },
  code: {
    fontFamily: Fonts.mono,
    fontSize: 13,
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
    marginTop: 8,
  },
  num: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '700',
    minWidth: 18,
  },
});
