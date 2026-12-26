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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { FormattedMessage } from '@/components/chat/formatted-message';
import { buildKitchenPrompt, PantrySheet } from '@/components/pantry/pantry-sheet';
import { ThemedText } from '@/components/themed-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CuteBabyAvatar } from '@/components/ui/cute-baby-avatar';
import { KeyboardScreen } from '@/components/ui/keyboard-screen';
import { Fonts, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { LANGUAGE_OPTIONS } from '@/i18n/translations';
import {
  buildAnonymizedBabyContext,
  GeminiApiError,
  sendGeminiChatMessage,
} from '@/services/gemini';
import { getGeminiApiKey, getGeminiKeySource } from '@/services/secrets';
import { generateId } from '@/services/storage';
import { useApp, useT } from '@/store/app-context';
import type { ChatMessage } from '@/types/models';
import { formatTimeShort, getBabyAgeBreakdown } from '@/utils/baby-age';
import { detectRedFlags } from '@/utils/safety';

export function ChatScreenBody() {
  const theme = useTheme();
  const router = useRouter();
  const t = useT();
  const insets = useSafeAreaInsets();
  const {
    profile,
    feedLogs,
    diaperLogs,
    chatMessages,
    settings,
    queuedChatPrompt,
    clearQueuedChatPrompt,
    appendChatMessages,
    clearChatMessages,
  } = useApp();

  const [apiKey, setApiKey] = useState('');
  const [keySource, setKeySource] = useState<'user' | 'env' | 'none'>('none');
  const [checkedKey, setCheckedKey] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showContext, setShowContext] = useState(false);
  const [showKitchen, setShowKitchen] = useState(false);
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);
  const [streamingVisibleText, setStreamingVisibleText] = useState('');

  const listRef = useRef<FlatList<ChatMessage>>(null);
  const streamIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamTokensRef = useRef<string[]>([]);
  const requestAbortRef = useRef<AbortController | null>(null);
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userScrolledUpRef = useRef(false);
  const chatMessagesRef = useRef(chatMessages);
  chatMessagesRef.current = chatMessages;
  const sendingRef = useRef(false);
  const lastQueuedPromptRef = useRef<string | null>(null);

  const stopStreamAnimation = useCallback(() => {
    if (streamIntervalRef.current) {
      clearInterval(streamIntervalRef.current);
      streamIntervalRef.current = null;
    }
    streamTokensRef.current = [];
    setStreamingMsgId(null);
    setStreamingVisibleText('');
  }, []);

  const abortActiveRequest = useCallback(() => {
    if (requestAbortRef.current) {
      requestAbortRef.current.abort();
      requestAbortRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);
      if (requestAbortRef.current) requestAbortRef.current.abort();
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    };
  }, []);

  const scrollToBottom = useCallback((animated = true) => {
    if (userScrolledUpRef.current) return;
    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    scrollTimeoutRef.current = setTimeout(() => {
      listRef.current?.scrollToEnd({ animated });
    }, 80);
  }, []);

  const startSmoothReveal = useCallback(
    (msgId: string, fullText: string) => {
      stopStreamAnimation();
      const tokens = fullText.split(/(\s+)/);
      if (tokens.length <= 6) return;
      streamTokensRef.current = tokens;
      userScrolledUpRef.current = false;
      let cursor = 6;
      setStreamingMsgId(msgId);
      setStreamingVisibleText(tokens.slice(0, cursor).join(''));
      const step = Math.max(3, Math.ceil(tokens.length / 55));
      streamIntervalRef.current = setInterval(() => {
        const allTokens = streamTokensRef.current;
        cursor = Math.min(allTokens.length, cursor + step);
        setStreamingVisibleText(allTokens.slice(0, cursor).join(''));
        if (!userScrolledUpRef.current) {
          listRef.current?.scrollToEnd({ animated: false });
        }
        if (cursor >= allTokens.length) {
          stopStreamAnimation();
        }
      }, 45);
    },
    [stopStreamAnimation]
  );

  const handleSend = useCallback(
    async (overrideText?: string) => {
      const text = (overrideText ?? draft).trim();
      if (!text || sendingRef.current) return;

      const priorHistory = chatMessagesRef.current;
      userScrolledUpRef.current = false;

      const userMsg: ChatMessage = {
        id: generateId('msg_u'),
        role: 'user',
        text,
        createdAt: new Date().toISOString(),
      };

      const immediateMessages: ChatMessage[] = [userMsg];
      const redFlag = detectRedFlags(text);
      if (redFlag.isRedFlag) {
        immediateMessages.push({
          id: generateId('msg_rf'),
          role: 'assistant',
          text: `Urgent Safety Check: You mentioned ${redFlag.reasons.join(', ')}. Please contact your pediatrician right away or call emergency services (108 / 112 in India) — especially for young infants. Do not wait for an AI response before seeking care.`,
          createdAt: new Date().toISOString(),
          isRedFlagWarning: true,
        });
      }

      appendChatMessages(immediateMessages);
      if (!overrideText) setDraft('');
      scrollToBottom(true);

      const keyToUse = apiKey || (await getGeminiApiKey());
      if (!keyToUse) {
        appendChatMessages([
          {
            id: generateId('msg_err'),
            role: 'assistant',
            text: 'Connect your free Google AI Studio Gemini API key in Baby Settings to receive live answers. Offline feeding guides are always available in the Log tab.',
            createdAt: new Date().toISOString(),
            isError: true,
            retryText: text,
            errorCode: 'missing_key',
          },
        ]);
        scrollToBottom(true);
        return;
      }

      abortActiveRequest();
      const abortController = new AbortController();
      requestAbortRef.current = abortController;
      sendingRef.current = true;
      setSending(true);
      scrollToBottom(true);

      try {
        const reply = await sendGeminiChatMessage({
          apiKey: keyToUse,
          modelId: settings.geminiModelId,
          history: priorHistory,
          userText: text,
          profile,
          feedLogs,
          diaperLogs,
          language: settings.language,
          volumeUnit: settings.volumeUnit,
          signal: abortController.signal,
        });
        if (abortController.signal.aborted) return;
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
        scrollToBottom(true);
      } catch (err) {
        if (err instanceof GeminiApiError && err.code === 'aborted') {
          return;
        }
        const errorCode = err instanceof GeminiApiError ? err.code : 'unknown';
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
            retryText: text,
            errorCode,
          },
        ]);
        scrollToBottom(true);
      } finally {
        if (requestAbortRef.current === abortController) {
          requestAbortRef.current = null;
          sendingRef.current = false;
          setSending(false);
        }
      }
    },
    [
      abortActiveRequest,
      apiKey,
      appendChatMessages,
      diaperLogs,
      draft,
      feedLogs,
      profile,
      scrollToBottom,
      settings.geminiModelId,
      settings.language,
      settings.volumeUnit,
      startSmoothReveal,
    ]
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void Promise.all([getGeminiApiKey(), getGeminiKeySource()]).then(([k, src]) => {
        if (active) {
          setApiKey(k);
          setKeySource(src);
          setCheckedKey(true);
        }
      });
      return () => {
        active = false;
        stopStreamAnimation();
        abortActiveRequest();
      };
    }, [abortActiveRequest, stopStreamAnimation])
  );

  useEffect(() => {
    if (!queuedChatPrompt || !checkedKey) return;
    if (lastQueuedPromptRef.current === queuedChatPrompt) return;
    lastQueuedPromptRef.current = queuedChatPrompt;
    clearQueuedChatPrompt();
    void handleSend(queuedChatPrompt);
  }, [checkedKey, clearQueuedChatPrompt, handleSend, queuedChatPrompt]);

  useEffect(() => {
    if (!queuedChatPrompt) {
      lastQueuedPromptRef.current = null;
    }
  }, [queuedChatPrompt]);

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
        'When are salt and honey safe for babies?',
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

  const langBadgeLabel = useMemo(() => {
    const found = LANGUAGE_OPTIONS.find((l) => l.code === settings.language);
    return found ? found.nativeLabel : 'English';
  }, [settings.language]);

  const handlePantryItems = (items: string[]) => {
    const prompt = buildKitchenPrompt(items, profile);
    void handleSend(prompt);
  };

  const handleCopy = async (msg: ChatMessage) => {
    let copied = false;
    try {
      await Clipboard.setStringAsync(msg.text);
      copied = true;
    } catch {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(msg.text);
          copied = true;
        } catch {
          copied = false;
        }
      }
    }
    if (copied) {
      setCopiedId(msg.id);
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = setTimeout(() => setCopiedId(null), 1600);
    }
  };

  const confirmClear = () => {
    const performClear = () => {
      stopStreamAnimation();
      abortActiveRequest();
      sendingRef.current = false;
      setSending(false);
      clearChatMessages();
    };
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || window.confirm('Clear all saved conversation messages?')) {
        performClear();
      }
      return;
    }
    Alert.alert('Clear chat history?', 'All saved messages on this device will be removed.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: performClear },
    ]);
  };

  const needsSettingsAction = (item: ChatMessage) =>
    item.errorCode === 'missing_key' ||
    item.errorCode === 'invalid_key' ||
    item.errorCode === 'model_not_found' ||
    !apiKey;

  const composerBottomPad =
    Platform.OS === 'web'
      ? Spacing.three
      : Math.max(Spacing.two, insets.bottom);

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: theme.background }]}>
      <KeyboardScreen offset={Platform.OS === 'ios' ? 8 : 0}>
        <View style={styles.container}>
          {/* Clean Header */}
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <View style={styles.headerText}>
              <View style={styles.titleRow}>
                <ThemedText type="subtitle">{t.aiTitle}</ThemedText>
                <Badge label={langBadgeLabel} tone="lavender" />
                {keySource === 'env' ? <Badge label="Env Key" tone="info" /> : null}
              </View>
              <ThemedText type="caption" themeColor="textSecondary">
                {t.aiSubtitle}
              </ThemedText>
            </View>
            <View style={styles.headerActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open kitchen pantry picker"
                hitSlop={6}
                onPress={() => setShowKitchen(true)}
                style={[styles.iconBtn, { backgroundColor: theme.eggSoft }]}>
                <AppIcon name="utensils" size={17} color={theme.eggText} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Toggle privacy context"
                hitSlop={6}
                onPress={() => setShowContext((v) => !v)}
                style={[
                  styles.iconBtn,
                  { backgroundColor: showContext ? theme.infoSoft : theme.backgroundElement },
                ]}>
                <AppIcon name="info" size={18} color={showContext ? theme.infoText : theme.textSecondary} />
              </Pressable>
              {chatMessages.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Clear conversation"
                  hitSlop={6}
                  onPress={confirmClear}
                  style={[styles.iconBtn, { backgroundColor: theme.backgroundElement }]}>
                  <AppIcon name="trash" size={17} color={theme.textSecondary} />
                </Pressable>
              ) : null}
            </View>
          </View>

          {/* Compact Disclaimer Bar (no clipping!) */}
          <Pressable
            accessibilityRole="button"
            onPress={() => setShowContext((v) => !v)}
            style={[styles.disclaimerBar, { backgroundColor: theme.infoSoft }]}>
            <AppIcon name="shield" size={14} color={theme.infoText} />
            <ThemedText type="caption" style={{ flex: 1, color: theme.infoText }}>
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
                  {buildAnonymizedBabyContext(profile, feedLogs, diaperLogs, settings.language, settings.volumeUnit)}
                </ThemedText>
              </Card>
            </View>
          ) : null}

          {checkedKey && !apiKey ? (
            <View style={styles.padH}>
              <Card tone="eggSoft" style={styles.keyBanner}>
                <AppIcon name="key" size={18} color={theme.eggText} />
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
            onScrollBeginDrag={() => {
              userScrolledUpRef.current = true;
            }}
            onContentSizeChange={() => {
              if ((chatMessages.length > 0 || sending) && !userScrolledUpRef.current) {
                listRef.current?.scrollToEnd({ animated: false });
              }
            }}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <CuteBabyAvatar size={74} />
                <ThemedText type="section" style={{ textAlign: 'center' }}>
                  {t.aiEmptyTitle}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
                  {t.aiEmptySub}
                </ThemedText>
                <Button
                  title="Pick Kitchen Items"
                  variant="secondary"
                  icon="utensils"
                  size="sm"
                  disabled={sending}
                  onPress={() => setShowKitchen(true)}
                />
                <View style={styles.promptGrid}>
                  {quickPrompts.map((p) => (
                    <Pressable
                      key={p}
                      accessibilityRole="button"
                      disabled={sending}
                      onPress={() => void handleSend(p)}
                      style={({ pressed }) => [
                        styles.promptRow,
                        {
                          backgroundColor: theme.surface,
                          borderColor: theme.border,
                          opacity: sending ? 0.5 : pressed ? 0.8 : 1,
                        },
                      ]}>
                      <ThemedText type="smallBold" style={{ flex: 1 }}>
                        {p}
                      </ThemedText>
                      <AppIcon name="chevronRight" size={16} color={theme.primaryText} />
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
                        <AppIcon name="warning" size={15} color={theme.dangerText} />
                        <ThemedText type="smallBold" style={{ color: theme.dangerText }}>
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
                        text={isStreaming ? streamingVisibleText : item.text}
                        showCursor={isStreaming}
                        textColor={item.isRedFlagWarning ? theme.dangerText : theme.text}
                      />
                    )}

                    <View style={styles.bubbleFooter}>
                      <ThemedText
                        type="caption"
                        style={{ color: isUser ? theme.onTint : theme.textMuted }}>
                        {formatTimeShort(item.createdAt)}
                      </ThemedText>
                      {!isUser ? (
                        <View style={styles.bubbleActions}>
                          {isStreaming ? (
                            <Pressable
                              accessibilityRole="button"
                              hitSlop={8}
                              onPress={stopStreamAnimation}>
                              <ThemedText type="caption" style={{ color: theme.primaryText, fontWeight: '700' }}>
                                Show all
                              </ThemedText>
                            </Pressable>
                          ) : null}
                          {item.isError && needsSettingsAction(item) ? (
                            <Pressable
                              accessibilityRole="button"
                              hitSlop={8}
                              onPress={() => router.push('/profile')}>
                              <ThemedText type="caption" style={{ color: theme.primaryText, fontWeight: '700' }}>
                                Open Settings
                              </ThemedText>
                            </Pressable>
                          ) : null}
                          {item.isError && item.retryText ? (
                            <Pressable
                              accessibilityRole="button"
                              disabled={sending}
                              hitSlop={8}
                              onPress={() => void handleSend(item.retryText)}>
                              <ThemedText type="caption" style={{ color: theme.eggText, fontWeight: '700' }}>
                                {t.retry}
                              </ThemedText>
                            </Pressable>
                          ) : null}
                          <Pressable
                            accessibilityRole="button"
                            hitSlop={8}
                            onPress={() => void handleCopy(item)}
                            style={styles.copyBtn}>
                            <AppIcon name="copy" size={13} color={theme.primaryText} />
                            <ThemedText type="caption" style={{ color: theme.primaryText, fontWeight: '600' }}>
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

          {/* Compact Horizontal Suggested Questions */}
          {chatMessages.length > 0 ? (
            <View style={[styles.stripWrap, { borderTopColor: theme.border }]}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                style={styles.stripScroll}
                contentContainerStyle={styles.stripContent}>
                <Pressable
                  accessibilityRole="button"
                  disabled={sending}
                  onPress={() => setShowKitchen(true)}
                  style={({ pressed }) => [
                    styles.pillPrompt,
                    {
                      backgroundColor: theme.eggSoft,
                      borderColor: theme.egg,
                      opacity: sending ? 0.5 : pressed ? 0.75 : 1,
                    },
                  ]}>
                  <View style={styles.pillPromptInner}>
                    <AppIcon name="utensils" size={12} color={theme.eggText} />
                    <ThemedText type="caption" numberOfLines={1} style={{ color: theme.eggText, fontWeight: '700' }}>
                      Pantry
                    </ThemedText>
                  </View>
                </Pressable>
                {quickPrompts.map((p) => (
                  <Pressable
                    key={p}
                    accessibilityRole="button"
                    disabled={sending}
                    onPress={() => void handleSend(p)}
                    style={({ pressed }) => [
                      styles.pillPrompt,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                        opacity: sending ? 0.5 : pressed ? 0.75 : 1,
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
                paddingBottom: composerBottomPad,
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
                    const native = e.nativeEvent as unknown as {
                      key?: string;
                      shiftKey?: boolean;
                      isComposing?: boolean;
                      keyCode?: number;
                    };
                    if (native.isComposing || native.keyCode === 229) return;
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

      <PantrySheet
        visible={showKitchen}
        onClose={() => setShowKitchen(false)}
        profile={profile}
        onSubmitItems={handlePantryItems}
      />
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
    width: 40,
    height: 40,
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
  keyBanner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  messageList: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    gap: Spacing.three,
    flexGrow: 1,
  },
  emptyWrap: {
    paddingTop: Spacing.five,
    alignItems: 'center',
    gap: Spacing.three,
  },
  promptGrid: { width: '100%', gap: Spacing.two, marginTop: Spacing.one },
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
  bubbleActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexWrap: 'wrap', justifyContent: 'flex-end' },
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
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  pillPromptInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  inputBar: {
    flexGrow: 0,
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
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
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
