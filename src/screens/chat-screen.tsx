import * as Clipboard from 'expo-clipboard';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { FormattedMessage } from '@/components/chat/formatted-message';
import { ThemedText } from '@/components/themed-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { ClearableInput } from '@/components/ui/clearable-input';
import { KeyboardScreen } from '@/components/ui/keyboard-screen';
import { Fonts, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getLanguageNameForAI } from '@/i18n/translations';
import {
  buildAnonymizedBabyContext,
  GeminiApiError,
  sendGeminiChatMessage,
} from '@/services/gemini';
import { getGeminiApiKey } from '@/services/secrets';
import { generateId } from '@/services/storage';
import { useApp, useT } from '@/store/app-context';
import type { ChatMessage } from '@/types/models';
import { formatTimeShort, getBabyAgeBreakdown } from '@/utils/baby-age';
import { detectRedFlags } from '@/utils/safety';

const PANTRY_VEGS = ['Carrot', 'Potato', 'Sweet Potato', 'Pumpkin', 'Spinach', 'Tomato', 'Green Beans', 'Beetroot', 'Banana', 'Apple'];
const PANTRY_GRAINS = ['Rice', 'Finger Millet', 'Oats', 'Semolina', 'Yellow Moong Lentils', 'Whole Wheat Flour'];
const PANTRY_DAIRY = ['Curd', 'Paneer', 'Ghee'];
const PANTRY_EGG = ['Egg'];
const PANTRY_NONVEG = ['Chicken', 'Mild White Fish'];

export function ChatScreenBody() {
  const theme = useTheme();
  const router = useRouter();
  const t = useT();
  const {
    profile,
    feedLogs,
    diaperLogs,
    chatMessages,
    settings,
    appendChatMessages,
    clearChatMessages,
  } = useApp();

  const [apiKey, setApiKey] = useState('');
  const [checkedKey, setCheckedKey] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showContext, setShowContext] = useState(false);
  const [showKitchen, setShowKitchen] = useState(false);
  const [selectedGroceries, setSelectedGroceries] = useState<string[]>([]);
  const [customGrocery, setCustomGrocery] = useState('');
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);
  const [streamingWordCount, setStreamingWordCount] = useState(0);
  const [lastUserQuestion, setLastUserQuestion] = useState<string>('');
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const streamIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopStreamAnimation = useCallback(() => {
    if (streamIntervalRef.current) {
      clearInterval(streamIntervalRef.current);
      streamIntervalRef.current = null;
    }
    setStreamingMsgId(null);
    setStreamingWordCount(0);
  }, []);

  useEffect(() => {
    return () => {
      if (streamIntervalRef.current) {
        clearInterval(streamIntervalRef.current);
      }
    };
  }, []);

  const startSmoothReveal = useCallback(
    (msgId: string, fullText: string) => {
      stopStreamAnimation();
      const tokens = fullText.split(/(\s+)/);
      if (tokens.length <= 4) return;
      setStreamingMsgId(msgId);
      setStreamingWordCount(4);
      let cursor = 4;
      const step = Math.max(2, Math.ceil(tokens.length / 90));
      streamIntervalRef.current = setInterval(() => {
        cursor = Math.min(tokens.length, cursor + step);
        setStreamingWordCount(cursor);
        listRef.current?.scrollToEnd({ animated: false });
        if (cursor >= tokens.length) {
          stopStreamAnimation();
        }
      }, 28);
    },
    [stopStreamAnimation]
  );

  const proteinOptions = useMemo(() => {
    const diet = profile?.dietPreference ?? 'non_veg';
    if (diet === 'veg') return PANTRY_DAIRY;
    if (diet === 'eggetarian') return [...PANTRY_DAIRY, ...PANTRY_EGG];
    return [...PANTRY_DAIRY, ...PANTRY_EGG, ...PANTRY_NONVEG];
  }, [profile?.dietPreference]);

  const toggleGrocery = (item: string) => {
    setSelectedGroceries((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleSuggestFromKitchen = () => {
    const extras = customGrocery
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const allItems = [...selectedGroceries, ...extras];
    if (allItems.length === 0) return;
    const regionLabel =
      profile?.regionPreference === 'south_india'
        ? 'South Indian'
        : profile?.regionPreference === 'north_india'
          ? 'North Indian'
          : 'South or North Indian';
    const prompt =
      age.months < 6
        ? `I have these items at home: ${allItems.join(', ')}. My baby is under 6 months, so please explain briefly what is safe for baby now (exclusive milk) and suggest a nourishing ${regionLabel} meal I can cook for myself with these ingredients to support recovery and milk supply, plus key nutrients.`
        : `I have these ingredients at home: ${allItems.join(', ')}. Please suggest 1–2 age-safe ${regionLabel} baby meal recipes for a ${age.label} baby, with exact texture/cooking steps, choking safety tips, and key nutrients (iron, protein, calcium, vitamins) in each dish.`;
    setShowKitchen(false);
    setSelectedGroceries([]);
    setCustomGrocery('');
    void handleSend(prompt);
  };

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void getGeminiApiKey().then((k) => {
        if (active) {
          setApiKey(k);
          setCheckedKey(true);
        }
      });
      return () => {
        active = false;
      };
    }, [])
  );

  const age = profile ? getBabyAgeBreakdown(profile.dob) : { months: 0, label: 'newborn' };

  const quickPrompts = useMemo(() => {
    if (age.months < 6) {
      return [
        'Why is my baby cluster feeding at night?',
        'How to feed expressed milk with a spouted cup?',
        'Foods that support milk supply?',
        'Milk storage safety in warm weather?',
      ];
    }
    if (age.months < 12) {
      return [
        'Iron-rich first solid foods for my baby?',
        'How to safely introduce egg or lentils?',
        'When is salt or honey safe for babies?',
        'Helping baby adjust to textured foods?',
      ];
    }
    return [
      'Balanced toddler lunchbox ideas?',
      'Daily cow milk limit after 1 year?',
      'Protein-rich vegetarian dinner ideas?',
      'Vitamin B12 and iron food sources?',
    ];
  }, [age.months]);

  const scrollToBottom = () => {
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  };

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? draft).trim();
    if (!text || sending) return;

    const userMsg: ChatMessage = {
      id: generateId('msg_u'),
      role: 'user',
      text,
      createdAt: new Date().toISOString(),
    };

    const redFlag = detectRedFlags(text);
    const immediateMessages: ChatMessage[] = [userMsg];
    if (redFlag.isRedFlag) {
      immediateMessages.push({
        id: generateId('msg_rf'),
        role: 'assistant',
        text: `Urgent Safety Check: You mentioned ${redFlag.reasons.join(', ')}. Please contact your pediatrician right away or visit the nearest emergency department — especially for young infants. Do not wait for an AI response before seeking care.`,
        createdAt: new Date().toISOString(),
        isRedFlagWarning: true,
      });
    }

    appendChatMessages(immediateMessages);
    setLastUserQuestion(text);
    setDraft('');
    scrollToBottom();

    const keyToUse = apiKey || (await getGeminiApiKey());
    if (!keyToUse) {
      appendChatMessages([
        {
          id: generateId('msg_err'),
          role: 'assistant',
          text: 'Connect your free Google AI Studio Gemini API key in Baby Settings to receive live answers. Offline feeding guides are always available in the Log tab.',
          createdAt: new Date().toISOString(),
          isError: true,
        },
      ]);
      scrollToBottom();
      return;
    }

    setSending(true);
    scrollToBottom();
    try {
      const reply = await sendGeminiChatMessage({
        apiKey: keyToUse,
        modelId: settings.geminiModelId,
        history: [...chatMessages, userMsg],
        userText: text,
        profile,
        feedLogs,
        diaperLogs,
        language: settings.language,
      });
      const assistantId = generateId('msg_a');
      appendChatMessages([
        {
          id: assistantId,
          role: 'assistant',
          text: reply,
          createdAt: new Date().toISOString(),
        },
      ]);
      startSmoothReveal(assistantId, reply);
      scrollToBottom();
    } catch (err) {
      const message =
        err instanceof GeminiApiError
          ? err.message
          : 'Could not reach the AI service right now. Please try again.';
      appendChatMessages([
        {
          id: generateId('msg_err'),
          role: 'assistant',
          text: message,
          createdAt: new Date().toISOString(),
          isError: true,
        },
      ]);
      scrollToBottom();
    } finally {
      setSending(false);
    }
  };

  const handleCopy = async (msg: ChatMessage) => {
    try {
      await Clipboard.setStringAsync(msg.text);
    } catch {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(msg.text);
      }
    }
    setCopiedId(msg.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const confirmClear = () => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || window.confirm('Clear all saved conversation messages?')) {
        clearChatMessages();
      }
      return;
    }
    Alert.alert('Clear chat history?', 'All saved messages on this device will be removed.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clearChatMessages },
    ]);
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: theme.background }]}>
      <KeyboardScreen offset={Platform.OS === 'ios' ? 8 : 0}>
        <View style={styles.container}>
          {/* Clean Header */}
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <View style={styles.headerText}>
              <View style={styles.titleRow}>
                <ThemedText type="subtitle">{t.aiTitle}</ThemedText>
                <Badge label={getLanguageNameForAI(settings.language).split(' ')[0]} tone="primary" />
              </View>
              <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
                {t.aiSubtitle}
              </ThemedText>
            </View>
            <View style={styles.headerActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="What's in my kitchen?"
                onPress={() => setShowKitchen((v) => !v)}
                style={[
                  styles.iconBtn,
                  { backgroundColor: showKitchen ? theme.eggSoft : theme.backgroundElement },
                ]}>
                <AppIcon name="utensils" size={17} color={showKitchen ? theme.egg : theme.textSecondary} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Toggle privacy context"
                onPress={() => setShowContext((v) => !v)}
                style={[
                  styles.iconBtn,
                  { backgroundColor: showContext ? theme.infoSoft : theme.backgroundElement },
                ]}>
                <AppIcon name="info" size={18} color={showContext ? theme.info : theme.textSecondary} />
              </Pressable>
              {chatMessages.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Clear conversation"
                  onPress={confirmClear}
                  style={[styles.iconBtn, { backgroundColor: theme.backgroundElement }]}>
                  <AppIcon name="trash" size={17} color={theme.textSecondary} />
                </Pressable>
              ) : null}
            </View>
          </View>

          {/* Compact Disclaimer Bar */}
          <Pressable
            accessibilityRole="button"
            onPress={() => setShowContext((v) => !v)}
            style={[styles.disclaimerBar, { backgroundColor: theme.infoSoft }]}>
            <AppIcon name="shield" size={14} color={theme.info} />
            <ThemedText type="caption" style={{ flex: 1, color: theme.info }} numberOfLines={2}>
              {t.aiDisclaimer}
            </ThemedText>
          </Pressable>

          {showContext ? (
            <View style={styles.padH}>
              <Card tone="subtle" style={{ gap: 4 }}>
                <ThemedText type="caption" style={{ fontWeight: '700' }}>
                  PRIVACY-SAFE CONTEXT (NO NAME OR CONTACT INFO)
                </ThemedText>
                <ThemedText selectable type="caption" themeColor="textSecondary">
                  {buildAnonymizedBabyContext(profile, feedLogs, diaperLogs, settings.language)}
                </ThemedText>
              </Card>
            </View>
          ) : null}

          {/* Kitchen Grocery Selector Toggle Strip */}
          <Pressable
            accessibilityRole="button"
            onPress={() => setShowKitchen((v) => !v)}
            style={[
              styles.kitchenStrip,
              { backgroundColor: showKitchen ? theme.eggSoft : theme.backgroundElement, borderColor: theme.border },
            ]}>
            <AppIcon name="utensils" size={15} color={theme.egg} />
            <ThemedText type="caption" style={{ flex: 1, fontWeight: '600', color: theme.text }}>
              What’s in my kitchen? {selectedGroceries.length > 0 ? `(${selectedGroceries.length} picked)` : '— pick items for a recipe & nutrients'}
            </ThemedText>
            <AppIcon name={showKitchen ? 'close' : 'chevronRight'} size={15} color={theme.textSecondary} />
          </Pressable>

          {showKitchen ? (
            <Animated.View entering={FadeInDown.duration(220)} style={styles.padH}>
              <Card tone="eggSoft" style={styles.kitchenCard}>
                <ScrollView
                  nestedScrollEnabled
                  style={styles.kitchenScroll}
                  contentContainerStyle={{ gap: Spacing.two }}>
                  <ThemedText type="caption" style={{ fontWeight: '700', color: theme.egg }}>
                    VEGETABLES & FRUIT
                  </ThemedText>
                  <View style={styles.kitchenChips}>
                    {PANTRY_VEGS.map((item) => (
                      <Chip
                        key={item}
                        label={item}
                        selected={selectedGroceries.includes(item)}
                        onPress={() => toggleGrocery(item)}
                        tone="veg"
                      />
                    ))}
                  </View>

                  <ThemedText type="caption" style={{ fontWeight: '700', color: theme.egg }}>
                    GRAINS & LENTILS
                  </ThemedText>
                  <View style={styles.kitchenChips}>
                    {PANTRY_GRAINS.map((item) => (
                      <Chip
                        key={item}
                        label={item}
                        selected={selectedGroceries.includes(item)}
                        onPress={() => toggleGrocery(item)}
                        tone="primary"
                      />
                    ))}
                  </View>

                  <ThemedText type="caption" style={{ fontWeight: '700', color: theme.egg }}>
                    {profile?.dietPreference === 'veg' ? 'DAIRY' : 'DAIRY, EGG & NON-VEG'}
                  </ThemedText>
                  <View style={styles.kitchenChips}>
                    {proteinOptions.map((item) => (
                      <Chip
                        key={item}
                        label={item}
                        selected={selectedGroceries.includes(item)}
                        onPress={() => toggleGrocery(item)}
                        tone={item === 'Chicken' || item === 'Mild White Fish' ? 'nonVeg' : 'egg'}
                      />
                    ))}
                  </View>

                  <ClearableInput
                    value={customGrocery}
                    onChangeText={setCustomGrocery}
                    surfaceTone="surface"
                    placeholder="Other items (e.g., bottle gourd, drumstick, apple)"
                  />
                </ScrollView>
                <View style={styles.kitchenActions}>
                  {selectedGroceries.length > 0 || customGrocery.trim().length > 0 ? (
                    <Button
                      title="Clear"
                      variant="ghost"
                      size="sm"
                      onPress={() => {
                        setSelectedGroceries([]);
                        setCustomGrocery('');
                      }}
                    />
                  ) : null}
                  <Button
                    title="Suggest Meal & Nutrition"
                    icon="sparkles"
                    size="sm"
                    disabled={sending || (selectedGroceries.length === 0 && !customGrocery.trim())}
                    onPress={handleSuggestFromKitchen}
                    style={{ flex: 1 }}
                  />
                </View>
              </Card>
            </Animated.View>
          ) : null}

          {checkedKey && !apiKey ? (
            <View style={styles.padH}>
              <Card tone="eggSoft" style={styles.keyBanner}>
                <AppIcon name="key" size={18} color={theme.egg} />
                <View style={{ flex: 1, gap: 2 }}>
                  <ThemedText type="smallBold">Connect your free Gemini API key</ThemedText>
                  <ThemedText type="caption" themeColor="textSecondary">
                    Add a free key from Google AI Studio inside Baby Settings.
                  </ThemedText>
                </View>
                <Button
                  title={t.setup}
                  size="sm"
                  variant="secondary"
                  onPress={() => router.push('/profile')}
                />
              </Card>
            </View>
          ) : null}

          {/* Conversation List */}
          <FlatList
            ref={listRef}
            data={chatMessages}
            keyExtractor={(item) => item.id}
            style={styles.flex}
            contentContainerStyle={styles.messageList}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            onContentSizeChange={() => {
              if (chatMessages.length > 0 || sending) {
                listRef.current?.scrollToEnd({ animated: false });
              }
            }}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <View style={[styles.emptyIcon, { backgroundColor: theme.primarySoft }]}>
                  <AppIcon name="sparkles" size={26} color={theme.primary} />
                </View>
                <ThemedText type="section" style={{ textAlign: 'center' }}>
                  {t.aiEmptyTitle}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center', maxWidth: 320 }}>
                  {t.aiEmptySub}
                </ThemedText>
                <View style={styles.promptGrid}>
                  {quickPrompts.map((p) => (
                    <Pressable
                      key={p}
                      accessibilityRole="button"
                      onPress={() => void handleSend(p)}
                      style={({ pressed }) => [
                        styles.promptRow,
                        {
                          backgroundColor: theme.surface,
                          borderColor: theme.border,
                          opacity: pressed ? 0.8 : 1,
                        },
                      ]}>
                      <ThemedText type="small" style={{ flex: 1 }}>
                        {p}
                      </ThemedText>
                      <AppIcon name="chevronRight" size={16} color={theme.primary} />
                    </Pressable>
                  ))}
                </View>
              </View>
            }
            ListFooterComponent={
              sending ? (
                <View style={[styles.bubbleRow, styles.bubbleLeft, { marginTop: Spacing.two }]}>
                  <View
                    style={[
                      styles.thinkingBubble,
                      { backgroundColor: theme.surface, borderColor: theme.border },
                    ]}>
                    <ActivityIndicator size="small" color={theme.primary} />
                    <ThemedText type="small" themeColor="textSecondary">
                      {t.aiThinking}
                    </ThemedText>
                  </View>
                </View>
              ) : undefined
            }
            renderItem={({ item }) => {
              const isUser = item.role === 'user';
              const isStreaming = !isUser && streamingMsgId === item.id;
              const visibleText = isStreaming
                ? item.text.split(/(\s+)/).slice(0, streamingWordCount).join('')
                : item.text;
              return (
                <Animated.View
                  entering={FadeInDown.duration(220)}
                  style={[styles.bubbleRow, isUser ? styles.bubbleRight : styles.bubbleLeft]}>
                  <View
                    style={[
                      styles.bubble,
                      isUser
                        ? { backgroundColor: theme.primary }
                        : item.isRedFlagWarning
                          ? { backgroundColor: theme.dangerSoft, borderColor: theme.danger, borderWidth: 1.5 }
                          : item.isError
                            ? { backgroundColor: theme.eggSoft, borderColor: theme.egg, borderWidth: 1 }
                            : { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1 },
                    ]}>
                    {item.isRedFlagWarning ? (
                      <View style={styles.flagHead}>
                        <AppIcon name="warning" size={15} color={theme.danger} />
                        <ThemedText type="smallBold" style={{ color: theme.danger }}>
                          Urgent Pediatric Warning
                        </ThemedText>
                      </View>
                    ) : null}

                    {isUser ? (
                      <ThemedText selectable type="default" style={{ color: theme.onTint }}>
                        {item.text}
                      </ThemedText>
                    ) : (
                      <FormattedMessage
                        text={isStreaming ? `${visibleText} ▍` : item.text}
                        textColor={item.isRedFlagWarning ? theme.danger : theme.text}
                      />
                    )}

                    <View style={styles.bubbleFooter}>
                      <ThemedText
                        type="caption"
                        style={{ color: isUser ? `${theme.onTint}CC` : theme.textMuted }}>
                        {formatTimeShort(item.createdAt)}
                      </ThemedText>
                      {!isUser ? (
                        <View style={styles.bubbleActions}>
                          {isStreaming ? (
                            <Pressable onPress={stopStreamAnimation}>
                              <ThemedText type="caption" style={{ color: theme.primary, fontWeight: '700' }}>
                                Show all
                              </ThemedText>
                            </Pressable>
                          ) : null}
                          {item.isError && !apiKey ? (
                            <Pressable onPress={() => router.push('/profile')}>
                              <ThemedText type="caption" style={{ color: theme.primary, fontWeight: '700' }}>
                                Open Settings
                              </ThemedText>
                            </Pressable>
                          ) : null}
                          {item.isError && apiKey && lastUserQuestion ? (
                            <Pressable onPress={() => void handleSend(lastUserQuestion)}>
                              <ThemedText type="caption" style={{ color: theme.egg, fontWeight: '700' }}>
                                {t.retry}
                              </ThemedText>
                            </Pressable>
                          ) : null}
                          <Pressable
                            onPress={() => void handleCopy(item)}
                            style={styles.copyBtn}>
                            <AppIcon name="copy" size={13} color={theme.primary} />
                            <ThemedText type="caption" style={{ color: theme.primary, fontWeight: '600' }}>
                              {copiedId === item.id ? t.copied : t.copy}
                            </ThemedText>
                          </Pressable>
                        </View>
                      ) : null}
                    </View>
                  </View>
                </Animated.View>
              );
            }}
          />

          {/* Compact Horizontal Suggested Questions (fixed height, no vertical stretching!) */}
          {chatMessages.length > 0 ? (
            <View style={[styles.stripWrap, { borderTopColor: theme.border }]}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                style={styles.stripScroll}
                contentContainerStyle={styles.stripContent}>
                {quickPrompts.map((p) => (
                  <Pressable
                    key={p}
                    accessibilityRole="button"
                    onPress={() => void handleSend(p)}
                    style={({ pressed }) => [
                      styles.pillPrompt,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}>
                    <ThemedText type="caption" numberOfLines={1} style={{ color: theme.textSecondary }}>
                      {p}
                    </ThemedText>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ) : null}

          {/* Responsive Composer */}
          <View
            style={[
              styles.inputBar,
              {
                backgroundColor: theme.surface,
                borderTopColor: theme.border,
              },
            ]}>
            <View
              style={[
                styles.chatInputWrap,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: inputFocused ? theme.primary : theme.border,
                },
              ]}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                onFocus={() => setInputFocused(true)}
                onBlur={() => setInputFocused(false)}
                placeholder={t.aiPlaceholder}
                placeholderTextColor={theme.textMuted}
                multiline
                maxLength={800}
                onKeyPress={(e) => {
                  if (Platform.OS === 'web') {
                    const native = e.nativeEvent as unknown as { key?: string; shiftKey?: boolean };
                    if (native.key === 'Enter' && !native.shiftKey) {
                      e.preventDefault();
                      void handleSend();
                    }
                  }
                }}
                style={[
                  styles.chatInput,
                  { color: theme.text },
                  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as never) : null,
                ]}
              />
              {draft.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Clear message"
                  hitSlop={8}
                  onPress={() => setDraft('')}
                  style={[styles.clearChatBtn, { backgroundColor: theme.backgroundSelected }]}>
                  <AppIcon name="close" size={14} color={theme.textSecondary} />
                </Pressable>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send message"
              disabled={sending || !draft.trim()}
              onPress={() => void handleSend()}
              style={({ pressed }) => [
                styles.sendBtn,
                {
                  backgroundColor: theme.primary,
                  opacity: sending || !draft.trim() ? 0.4 : pressed ? 0.8 : 1,
                },
                Platform.OS === 'web' && !sending && draft.trim()
                  ? ({ cursor: 'pointer' } as never)
                  : null,
              ]}>
              {sending ? (
                <ActivityIndicator size="small" color={theme.onTint} />
              ) : (
                <AppIcon name="send" size={19} color={theme.onTint} />
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardScreen>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  container: { flex: 1, maxWidth: MaxContentWidth, width: '100%', alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: 1,
  },
  headerText: { flex: 1, gap: 2 },
  headerActions: { flexDirection: 'row', gap: Spacing.two },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disclaimerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  padH: { paddingHorizontal: Spacing.four, paddingTop: Spacing.two },
  kitchenStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderBottomWidth: 1,
  },
  kitchenCard: { gap: Spacing.two },
  kitchenScroll: { maxHeight: 210 },
  kitchenChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  kitchenActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  keyBanner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  messageList: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    gap: Spacing.three,
    flexGrow: 1,
  },
  emptyWrap: {
    paddingTop: Spacing.six,
    alignItems: 'center',
    gap: Spacing.three,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promptGrid: { width: '100%', gap: Spacing.two, marginTop: Spacing.two },
  promptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    minHeight: 46,
  },
  bubbleRow: { flexDirection: 'row' },
  bubbleRight: { justifyContent: 'flex-end' },
  bubbleLeft: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '86%',
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    gap: 6,
  },
  thinkingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two + 2,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  flagHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bubbleFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.three,
    marginTop: 2,
  },
  bubbleActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  copyBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stripWrap: {
    flexGrow: 0,
    flexShrink: 0,
    borderTopWidth: 1,
    paddingVertical: 8,
  },
  stripScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  stripContent: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.two,
    alignItems: 'center',
  },
  pillPrompt: {
    height: 34,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  inputBar: {
    flexGrow: 0,
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderTopWidth: 1,
  },
  chatInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.25,
    borderRadius: Radius.xl,
    borderCurve: 'continuous',
    paddingLeft: Spacing.four,
    paddingRight: Spacing.two,
    gap: 6,
    minHeight: 44,
  },
  chatInput: {
    fontFamily: Fonts.sans,
    flex: 1,
    paddingVertical: 10,
    fontSize: 15,
    maxHeight: 112,
    minHeight: 40,
  },
  clearChatBtn: {
    width: 24,
    height: 24,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
