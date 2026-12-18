import {
  BottomTabNavigationProp,
} from '@react-navigation/bottom-tabs';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { ArrowUp, Mic, Plus, RotateCcw, Square } from 'lucide-react-native';
import { ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { MainTabParamList } from '@/app/navigation/MainNavigator';
import { sanitizeUserName } from '@/domain/types/user';
import { processAssistantPrompt } from '@/services/ai/toolDispatcher';
import {
  cancelSpeechRecognition,
  isSpeechAvailable,
  requestMicrophonePermission,
  startSpeechRecognition,
  stopSpeechRecognition,
  subscribeToSpeechEvents,
} from '@/services/voice/speechToText';
import { useResponsive } from '@/shared';
import { store } from '@/store';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { AiCoreState, colors, spacing } from '@/theme';
import { styles } from './AssistantScreen.styles';

type AssistantRouteProp = RouteProp<MainTabParamList, 'Assistant'>;
type AssistantNavProp = BottomTabNavigationProp<MainTabParamList, 'Assistant'>;

interface ConversationTurn {
  id: string;
  userContent: string;
  assistantContent: string;
  usedVoice?: boolean;
  isThinking?: boolean;
  badge?: string;
  referencedTitles?: string[];
  isRefusal?: boolean;
  isError?: boolean;
}

const STARTER_PROMPTS = [
  'Remember how I fixed MMKV Nitro autolinking',
  'Remind me tomorrow at 7 PM to revise closures',
  'What did I decide for state management?',
] as const;

const QUICK_PREFIXES = ['Remember: ', 'Remind me: '] as const;

const INLINE_WAVE_TICKS = Array.from({ length: 16 }, (_, index) => ({
  id: `tick-${index}`,
  delay: (index % 5) * 75,
  maxScale: index % 3 === 0 ? 2.2 : index % 2 === 0 ? 1.8 : 1.45,
}));

function mergeVoiceTranscript(baseText: string, spokenText: string): string {
  const base = baseText.trimEnd();
  const spoken = spokenText.trim();
  if (!spoken) {
    return baseText;
  }
  if (!base) {
    return spoken;
  }
  return `${base} ${spoken}`;
}

/**
 * Full Chat & native Speech-to-Text UI with floating composer, bottom fade, and arrow loader.
 */
export function AssistantScreen() {
  const dispatch = useAppDispatch();
  const navigation = useNavigation<AssistantNavProp>();
  const route = useRoute<AssistantRouteProp>();
  const userName = useAppSelector(state => state.user.userName);
  const insets = useSafeAreaInsets();
  const { normalize, normalizeFont, normalizeVertical, isTablet } =
    useResponsive();

  const listRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const containerRef = useRef<ComponentRef<typeof View>>(null);
  const containerBottomRef = useRef(0);
  const pendingScrollTurnIdRef = useRef<string | null>(null);
  const reassertScrollRef = useRef<{ turnId: string; offset: number } | null>(
    null,
  );
  const contentHeightRef = useRef(0);
  const isKeyboardOpenRef = useRef(false);
  const isMountedRef = useRef(true);
  const usedVoiceRef = useRef(false);
  const turnCounterRef = useRef(0);
  const draftRef = useRef('');
  const draftBeforeVoiceRef = useRef('');
  const finalizeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const waveValues = useRef(
    INLINE_WAVE_TICKS.map(() => new Animated.Value(1)),
  ).current;

  const tabBarHeight = normalize(62);
  const restingBottomPadding = insets.bottom + tabBarHeight + spacing.gutterSm;
  const composerTranslateY = useRef(new Animated.Value(0)).current;

  const [turns, setTurns] = useState<ConversationTurn[]>([]);
  const [listHeight, setListHeight] = useState(0);
  const [restingListHeight, setRestingListHeight] = useState(0);
  const [lastTurnLayout, setLastTurnLayout] = useState<{
    id: string;
    y: number;
    height: number;
  } | null>(null);
  const [draft, setDraft] = useState('');
  draftRef.current = draft;
  const [coreState, setCoreState] = useState<AiCoreState>('IDLE');
  const [isFinalizingSpeech, setIsFinalizingSpeech] = useState(false);
  const [isResponding, setIsResponding] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [showQuickActions, setShowQuickActions] = useState(false);

  const displayName = userName || 'Engineer';
  const horizontalPadding = isTablet ? normalize(48) : spacing.pageMargin;
  const maxWidth = isTablet ? normalize(680) : undefined;
  const hasDraftText = draft.trim().length > 0;
  const isListening = coreState === 'LISTENING';
  const isTranscribing = isListening || isFinalizingSpeech;
  const showExpandedCard = hasDraftText || isFinalizingSpeech;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const clearFinalizeTimeout = useCallback(() => {
    if (finalizeTimeoutRef.current) {
      clearTimeout(finalizeTimeoutRef.current);
      finalizeTimeoutRef.current = null;
    }
  }, []);

  const beginVoiceCapture = useCallback(async () => {
    // Close keyboard immediately when switching to voice capture.
    inputRef.current?.blur();
    Keyboard.dismiss();
    setShowQuickActions(false);
    setVoiceNotice(null);

    const granted = await requestMicrophonePermission();
    if (!granted) {
      setVoiceNotice(
        'Microphone permission denied. You can still type your message below.',
      );
      return;
    }

    const available = await isSpeechAvailable();
    if (!available) {
      setVoiceNotice(
        'Speech recognition is unavailable on this device. You can type below.',
      );
      return;
    }

    clearFinalizeTimeout();
    draftBeforeVoiceRef.current = draftRef.current;
    setIsFinalizingSpeech(false);
    setCoreState('LISTENING');

    try {
      await startSpeechRecognition();
    } catch (error) {
      setCoreState('IDLE');
      setIsFinalizingSpeech(false);
      setVoiceNotice(
        error instanceof Error
          ? error.message
          : 'Unable to start speech recognition.',
      );
    }
  }, [clearFinalizeTimeout]);

  // Subscribe to real-time native Android SpeechRecognizer events.
  useEffect(() => {
    const unsubscribe = subscribeToSpeechEvents({
      onStart: () => {
        setVoiceNotice(null);
        setCoreState('LISTENING');
      },
      onPartialResult: text => {
        if (text.trim().length > 0) {
          usedVoiceRef.current = true;
        }
        setDraft(mergeVoiceTranscript(draftBeforeVoiceRef.current, text));
      },
      onResult: text => {
        if (text.trim().length > 0) {
          usedVoiceRef.current = true;
          setDraft(mergeVoiceTranscript(draftBeforeVoiceRef.current, text));
        }
        clearFinalizeTimeout();
        setIsFinalizingSpeech(false);
        setCoreState('IDLE');
      },
      onError: error => {
        // Ignore harmless client-cancel codes (5) when cancelling cleanly.
        if (error.code !== 5) {
          setVoiceNotice(error.message);
        }
        clearFinalizeTimeout();
        setIsFinalizingSpeech(false);
        setCoreState('IDLE');
      },
      onEnd: () => {
        clearFinalizeTimeout();
        setIsFinalizingSpeech(false);
        setCoreState('IDLE');
      },
    });

    return () => {
      unsubscribe();
      clearFinalizeTimeout();
      cancelSpeechRecognition().catch(() => {});
    };
  }, [clearFinalizeTimeout]);

  // Enter voice listening mode once when launched from Home's Mic shortcut.
  useEffect(() => {
    if (route.params?.startVoice) {
      navigation.setParams({ startVoice: undefined });
      beginVoiceCapture().catch(() => {});
    }
  }, [beginVoiceCapture, navigation, route.params?.startVoice]);

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const animateLift = (toValue: number, duration?: number) => {
      Animated.timing(composerTranslateY, {
        toValue,
        duration: duration && duration > 0 ? duration : 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    };

    const s1 = Keyboard.addListener(showEvent, event => {
      isKeyboardOpenRef.current = true;
      const keyboardTopY = event.endCoordinates?.screenY;
      const keyboardHeight = event.endCoordinates?.height ?? 0;

      const applyLift = (bottomY: number) => {
        const overlap =
          bottomY > 0 && typeof keyboardTopY === 'number'
            ? Math.max(bottomY - keyboardTopY, 0)
            : keyboardHeight;
        const targetBottom = overlap + spacing.gutterSm;
        const lift = Math.max(targetBottom - restingBottomPadding, 0);
        animateLift(-lift, event.duration);
      };

      if (containerRef.current?.measureInWindow) {
        containerRef.current.measureInWindow((_x, y, _w, h) => {
          const measuredBottom = y + h;
          containerBottomRef.current = measuredBottom;
          applyLift(measuredBottom);
        });
      } else {
        applyLift(containerBottomRef.current);
      }
    });

    const s2 = Keyboard.addListener(hideEvent, event => {
      isKeyboardOpenRef.current = false;
      animateLift(0, event.duration);
    });

    return () => {
      s1.remove();
      s2.remove();
    };
  }, [composerTranslateY, restingBottomPadding]);

  useEffect(() => {
    if (!isListening) {
      return;
    }

    const loops = waveValues.map((val, idx) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(INLINE_WAVE_TICKS[idx].delay),
          Animated.timing(val, {
            toValue: INLINE_WAVE_TICKS[idx].maxScale,
            duration: 340,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: 0.75,
            duration: 340,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      ),
    );
    loops.forEach(loop => loop.start());

    return () => {
      loops.forEach(loop => loop.stop());
    };
  }, [isListening, waveValues]);

  const executeTurnPrompt = async (params: {
    turnId: string;
    userText: string;
    usedVoice: boolean;
    priorTurns: ConversationTurn[];
  }) => {
    setCoreState('THINKING');
    setIsResponding(true);

    try {
      const recentHistory = params.priorTurns
        .filter(turn => !turn.isThinking && !turn.isError)
        .slice(-3)
        .flatMap(turn => [
          { role: 'user' as const, content: turn.userContent },
          { role: 'assistant' as const, content: turn.assistantContent },
        ]);

      const outcome = await processAssistantPrompt({
        userText: params.userText,
        userName: displayName,
        usedVoice: params.usedVoice,
        history: recentHistory,
        dispatch,
        getState: () => store.getState(),
      });

      if (!isMountedRef.current) {
        return;
      }

      setTurns(prev =>
        prev.map(turn =>
          turn.id === params.turnId
            ? {
                ...turn,
                assistantContent: outcome.replyText,
                badge: outcome.badge,
                referencedTitles: outcome.referencedTitles,
                isRefusal: outcome.isRefusal,
                isError: outcome.isError,
                isThinking: false,
              }
            : turn,
        ),
      );
    } finally {
      if (isMountedRef.current) {
        setIsResponding(false);
        setCoreState('IDLE');
      }
    }
  };

  const sendPrompt = async (rawText: string, fromStarter = false) => {
    const cleaned = sanitizeUserName(rawText);
    if (!cleaned || isTranscribing || isResponding) {
      return;
    }

    const usedVoice = fromStarter ? false : usedVoiceRef.current;
    const turnId = `turn-${Date.now()}-${turnCounterRef.current++}`;
    const newTurn: ConversationTurn = {
      id: turnId,
      userContent: cleaned,
      assistantContent: 'Thinking...',
      usedVoice,
      isThinking: true,
    };

    const wasKeyboardOpen = isKeyboardOpenRef.current;
    inputRef.current?.blur();
    Keyboard.dismiss();
    pendingScrollTurnIdRef.current = turnId;
    reassertScrollRef.current = wasKeyboardOpen
      ? { turnId, offset: 0 }
      : null;
    const priorTurns = turns;
    setTurns(prev => [...prev, newTurn]);
    setDraft('');
    draftBeforeVoiceRef.current = '';
    usedVoiceRef.current = false;
    setShowQuickActions(false);
    setVoiceNotice(null);

    await executeTurnPrompt({
      turnId,
      userText: cleaned,
      usedVoice,
      priorTurns,
    });
  };

  const handleRetryTurn = async (turnId: string) => {
    if (isTranscribing || isResponding) {
      return;
    }
    const targetIndex = turns.findIndex(turn => turn.id === turnId);
    if (targetIndex === -1) {
      return;
    }
    const targetTurn = turns[targetIndex];
    const priorTurns = turns.slice(0, targetIndex);

    setTurns(prev =>
      prev.map(turn =>
        turn.id === turnId
          ? {
              ...turn,
              assistantContent: 'Thinking...',
              badge: undefined,
              referencedTitles: undefined,
              isRefusal: false,
              isError: false,
              isThinking: true,
            }
          : turn,
      ),
    );

    await executeTurnPrompt({
      turnId,
      userText: targetTurn.userContent,
      usedVoice: Boolean(targetTurn.usedVoice),
      priorTurns,
    });
  };

  const handleStopListening = async () => {
    setCoreState('THINKING');
    setIsFinalizingSpeech(true);
    clearFinalizeTimeout();
    finalizeTimeoutRef.current = setTimeout(() => {
      setIsFinalizingSpeech(false);
      setCoreState('IDLE');
    }, 2000);

    try {
      await stopSpeechRecognition();
    } catch {
      clearFinalizeTimeout();
      setIsFinalizingSpeech(false);
      setCoreState('IDLE');
    }
  };

  const handleInsertPrefix = (prefix: string) => {
    setCoreState('IDLE');
    setShowQuickActions(false);
    setDraft(prev => (prev.trim() ? `${prefix}${prev.trimStart()}` : prefix));
    inputRef.current?.focus();
  };

  const actionCircleSize = normalize(40);
  const topTurnGap = normalizeVertical(spacing.gutterLg);
  const listBottomClearance = restingBottomPadding + normalize(104);
  const latestTurnId = turns[turns.length - 1]?.id;
  const spacerBaseHeight =
    restingListHeight > 0 ? restingListHeight : listHeight;
  const measuredLastTurnHeight = lastTurnLayout?.height ?? 0;
  const needsFooterSpacer =
    turns.length > 0 &&
    spacerBaseHeight > 0 &&
    topTurnGap + measuredLastTurnHeight + listBottomClearance < spacerBaseHeight;
  const footerSpacerHeight = needsFooterSpacer
    ? Math.max(
        spacerBaseHeight -
          measuredLastTurnHeight -
          topTurnGap * 2 -
          listBottomClearance,
        1,
      )
    : 0;

  const scrollLatestTurnToTop = useCallback(
    (contentHeight: number) => {
      const pendingId = pendingScrollTurnIdRef.current;
      if (!pendingId || pendingId !== latestTurnId) {
        return;
      }
      if (!lastTurnLayout || lastTurnLayout.id !== pendingId) {
        return;
      }
      if (listHeight <= 0 && restingListHeight <= 0) {
        return;
      }

      const targetOffset = Math.max(lastTurnLayout.y - topTurnGap, 0);
      const minRequiredContentHeight =
        targetOffset + Math.max(listHeight, 0) - 2;
      if (contentHeight < minRequiredContentHeight) {
        return;
      }

      pendingScrollTurnIdRef.current = null;
      if (reassertScrollRef.current?.turnId === pendingId) {
        reassertScrollRef.current = { turnId: pendingId, offset: targetOffset };
      }
      requestAnimationFrame(() => {
        listRef.current?.scrollTo({
          y: targetOffset,
          animated: true,
        });
      });
    },
    [lastTurnLayout, latestTurnId, listHeight, restingListHeight, topTurnGap],
  );

  useEffect(() => {
    if (contentHeightRef.current > 0) {
      scrollLatestTurnToTop(contentHeightRef.current);
    }
  }, [scrollLatestTurnToTop]);

  const renderPlusButton = () => (
    <Pressable
      onPress={() => setShowQuickActions(prev => !prev)}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Quick actions"
      style={({ pressed }) => [
        styles.plusButton,
        { width: normalize(36), height: normalize(36) },
        pressed && styles.pressedOpacity,
      ]}
    >
      <Plus size={normalize(20)} color={colors.primary} strokeWidth={1.9} />
      <View style={styles.plusDot} />
    </Pressable>
  );

  const renderRightControls = () => {
    if (isListening) {
      return (
        <View style={styles.rightActionsRow}>
          <Pressable
            onPress={handleStopListening}
            accessibilityRole="button"
            accessibilityLabel="Stop voice recording"
            style={({ pressed }) => [
              styles.stopCircleButton,
              {
                width: actionCircleSize,
                height: actionCircleSize,
              },
              pressed && styles.pressedOpacity,
            ]}
          >
            <Square
              size={normalize(14)}
              color={colors.primary}
              strokeWidth={2}
            />
          </Pressable>

          <View
            accessibilityRole="progressbar"
            accessibilityLabel="Transcribing speech"
            style={[
              styles.sendCircleButton,
              {
                width: actionCircleSize,
                height: actionCircleSize,
              },
            ]}
          >
            <ActivityIndicator size="small" color={colors.secondary} />
          </View>
        </View>
      );
    }

    if (isFinalizingSpeech) {
      return (
        <View style={styles.rightActionsRow}>
          <View
            style={[
              styles.micCircleButton,
              styles.micDisabled,
              {
                width: actionCircleSize,
                height: actionCircleSize,
              },
            ]}
          >
            <Mic
              size={normalize(19)}
              color={colors.onSurfaceVariant}
              strokeWidth={1.9}
            />
          </View>

          <View
            accessibilityRole="progressbar"
            accessibilityLabel="Transcribing speech"
            style={[
              styles.sendCircleButton,
              {
                width: actionCircleSize,
                height: actionCircleSize,
              },
            ]}
          >
            <ActivityIndicator size="small" color={colors.secondary} />
          </View>
        </View>
      );
    }

    if (hasDraftText) {
      return (
        <View style={styles.rightActionsRow}>
          <Pressable
            onPress={beginVoiceCapture}
            accessibilityRole="button"
            accessibilityLabel="Toggle voice input"
            style={({ pressed }) => [
              styles.micGhostButton,
              {
                width: actionCircleSize,
                height: actionCircleSize,
              },
              pressed && styles.pressedOpacity,
            ]}
          >
            <Mic
              size={normalize(19)}
              color={colors.primary}
              strokeWidth={1.9}
            />
          </Pressable>

          <Pressable
            onPress={() => sendPrompt(draft)}
            disabled={isResponding}
            accessibilityRole="button"
            accessibilityLabel="Send message"
            style={({ pressed }) => [
              styles.sendCircleButton,
              {
                width: actionCircleSize,
                height: actionCircleSize,
              },
              pressed && styles.pressedOpacity,
            ]}
          >
            {isResponding ? (
              <ActivityIndicator size="small" color={colors.secondary} />
            ) : (
              <ArrowUp
                size={normalize(18)}
                color={colors.onSecondaryContainer}
                strokeWidth={2.1}
              />
            )}
          </Pressable>
        </View>
      );
    }

    return (
      <View style={styles.rightActionsRow}>
        <Pressable
          onPress={beginVoiceCapture}
          accessibilityRole="button"
          accessibilityLabel="Toggle voice input"
          style={({ pressed }) => [
            styles.micCircleButton,
            {
              width: actionCircleSize,
              height: actionCircleSize,
            },
            pressed && styles.pressedOpacity,
          ]}
        >
          <Mic
            size={normalize(19)}
            color={colors.primary}
            strokeWidth={1.9}
          />
        </Pressable>
      </View>
    );
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Editorial header */}
      <View
        style={[
          styles.header,
          styles.centeredContainer,
          { paddingHorizontal: horizontalPadding, maxWidth },
        ]}
      >
        <Text
          style={[
            styles.headerTitle,
            {
              fontSize: normalizeFont(28),
              lineHeight: normalizeFont(34),
            },
          ]}
        >
          Chat &amp; Voice
        </Text>
      </View>

      <View
        ref={containerRef}
        onLayout={() => {
          containerRef.current?.measureInWindow?.((_x, y, _w, h) => {
            containerBottomRef.current = y + h;
          });
        }}
        style={styles.keyboardContainer}
      >
        <ScrollView
          ref={listRef}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onScrollBeginDrag={() => {
            pendingScrollTurnIdRef.current = null;
            reassertScrollRef.current = null;
          }}
          onLayout={event => {
            const nextHeight = event.nativeEvent.layout.height;
            setListHeight(nextHeight);
            if (!isKeyboardOpenRef.current) {
              setRestingListHeight(nextHeight);
              const pendingReassert = reassertScrollRef.current;
              if (
                pendingReassert &&
                pendingReassert.turnId === latestTurnId &&
                lastTurnLayout?.id === latestTurnId
              ) {
                const targetOffset = Math.max(
                  lastTurnLayout.y - topTurnGap,
                  0,
                );
                reassertScrollRef.current = null;
                requestAnimationFrame(() => {
                  listRef.current?.scrollTo({
                    y: targetOffset,
                    animated: true,
                  });
                });
              }
            }
          }}
          onContentSizeChange={(_width, height) => {
            contentHeightRef.current = height;
            scrollLatestTurnToTop(height);
          }}
          contentContainerStyle={[
            styles.listContent,
            styles.centeredContainer,
            {
              paddingHorizontal: horizontalPadding,
              paddingBottom: listBottomClearance,
              maxWidth,
            },
          ]}
        >
          {turns.length === 0 ? (
            <View style={styles.emptyBlock}>
              <Text style={styles.emptyHeadline}>
                {`How can I help, ${displayName}?`}
              </Text>
              <Text style={styles.emptySubtitle}>
                Tap the mic or type below to capture notes, recall past fixes,
                or set reminders.
              </Text>

              <View style={styles.chipsWrap}>
                {STARTER_PROMPTS.map(prompt => (
                  <Pressable
                    key={prompt}
                    onPress={() => sendPrompt(prompt, true)}
                    style={({ pressed }) => [
                      styles.starterChip,
                      pressed && styles.pressedOpacity,
                    ]}
                  >
                    <Text style={styles.starterChipText}>{prompt}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : (
            <>
              {turns.map((item, index) => {
                const isLastTurn = index === turns.length - 1;
                return (
                  <View
                    key={item.id}
                    style={styles.turnContainer}
                    onLayout={
                      isLastTurn
                        ? event => {
                            const { y, height } = event.nativeEvent.layout;
                            setLastTurnLayout(prev =>
                              prev &&
                              prev.id === item.id &&
                              Math.abs(prev.y - y) < 1 &&
                              Math.abs(prev.height - height) < 1
                                ? prev
                                : { id: item.id, y, height },
                            );
                          }
                        : undefined
                    }
                  >
                    <View style={[styles.messageRow, styles.messageRowUser]}>
                      <View style={styles.userBubble}>
                        <Text style={styles.userMessageText}>
                          {item.userContent}
                        </Text>
                      </View>
                    </View>

                    <View
                      style={[styles.messageRow, styles.messageRowAssistant]}
                    >
                      <View style={styles.assistantPlainBlock}>
                        {item.isThinking ? (
                          <View style={styles.thinkingRow}>
                            <ActivityIndicator
                              size="small"
                              color={colors.secondary}
                            />
                            <Text style={styles.thinkingText}>Thinking...</Text>
                          </View>
                        ) : (
                          <>
                            {item.badge ? (
                              <View
                                style={[
                                  styles.assistantBadge,
                                  item.isRefusal && styles.assistantBadgeGuard,
                                  item.isError && styles.assistantBadgeError,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.assistantBadgeText,
                                    item.isRefusal &&
                                      styles.assistantBadgeTextGuard,
                                    item.isError &&
                                      styles.assistantBadgeTextError,
                                  ]}
                                >
                                  {item.badge}
                                </Text>
                              </View>
                            ) : null}

                            <Text style={styles.assistantMessageText}>
                              {item.assistantContent}
                            </Text>

                            {item.referencedTitles &&
                            item.referencedTitles.length > 0 ? (
                              <Text style={styles.sourcesText}>
                                {`Sources: ${item.referencedTitles.join(' · ')}`}
                              </Text>
                            ) : null}

                            {item.isError ? (
                              <Pressable
                                onPress={() => handleRetryTurn(item.id)}
                                disabled={isResponding}
                                accessibilityRole="button"
                                accessibilityLabel="Retry message"
                                style={({ pressed }) => [
                                  styles.retryTurnButton,
                                  pressed && styles.pressedOpacity,
                                ]}
                              >
                                <RotateCcw
                                  size={normalize(13)}
                                  color={colors.onBackground}
                                  strokeWidth={2}
                                />
                                <Text style={styles.retryTurnButtonText}>
                                  Retry
                                </Text>
                              </Pressable>
                            ) : null}
                          </>
                        )}
                      </View>
                    </View>
                  </View>
                );
              })}
              {footerSpacerHeight > 0 ? (
                <View style={{ height: footerSpacerHeight }} />
              ) : null}
            </>
          )}
        </ScrollView>

        {/* Floating composer overlay with soft gradient fade behind */}
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.floatingOverlay,
            {
              paddingBottom: restingBottomPadding,
              transform: [{ translateY: composerTranslateY }],
            },
          ]}
        >
          <View pointerEvents="none" style={styles.fadeBackdrop}>
            <Svg width="100%" height="100%" preserveAspectRatio="none">
              <Defs>
                <LinearGradient id="composerFade" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={colors.background} stopOpacity="0" />
                  <Stop
                    offset="0.42"
                    stopColor={colors.background}
                    stopOpacity="0.82"
                  />
                  <Stop
                    offset="0.72"
                    stopColor={colors.background}
                    stopOpacity="1"
                  />
                  <Stop offset="1" stopColor={colors.background} stopOpacity="1" />
                </LinearGradient>
              </Defs>
              <Rect
                x="0"
                y="0"
                width="100%"
                height="100%"
                fill="url(#composerFade)"
              />
            </Svg>
          </View>

          <View
            pointerEvents="box-none"
            style={[
              styles.composerOuter,
              styles.centeredContainer,
              {
                paddingHorizontal: horizontalPadding,
                maxWidth,
              },
            ]}
          >
            {voiceNotice ? (
              <View style={styles.voiceNoticePill}>
                <Text style={styles.voiceNoticeText}>{voiceNotice}</Text>
              </View>
            ) : null}

            {showQuickActions ? (
              <View style={styles.quickActionsRow}>
                {QUICK_PREFIXES.map(prefix => (
                  <Pressable
                    key={prefix}
                    onPress={() => handleInsertPrefix(prefix)}
                    style={styles.quickActionPill}
                  >
                    <Text style={styles.quickActionText}>{prefix.trim()}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            <View
              style={[
                styles.composerShell,
                showExpandedCard
                  ? styles.composerShellExpanded
                  : styles.composerShellCompact,
                !showExpandedCard && { minHeight: normalize(56) },
              ]}
            >
              <View
                style={
                  showExpandedCard
                    ? styles.composerMainRowExpanded
                    : styles.composerMainRowCompact
                }
              >
                {!showExpandedCard ? (
                  <View key="inline-plus">{renderPlusButton()}</View>
                ) : null}

                {isListening && !hasDraftText ? (
                  <View
                    key="inline-waveform"
                    style={styles.inlineWaveformWrap}
                    accessibilityLabel="Voice waveform input"
                  >
                    {INLINE_WAVE_TICKS.map((tick, idx) => (
                      <Animated.View
                        key={tick.id}
                        style={[
                          styles.inlineWaveTick,
                          {
                            height: normalize(7),
                            transform: [{ scaleY: waveValues[idx] }],
                          },
                        ]}
                      />
                    ))}
                  </View>
                ) : (
                  <TextInput
                    key="ask-tarsy-input"
                    ref={inputRef}
                    value={draft}
                    onChangeText={nextText => {
                      if (!nextText.trim()) {
                        usedVoiceRef.current = false;
                      }
                      setDraft(nextText);
                    }}
                    placeholder="Ask TARSY"
                    placeholderTextColor={colors.onSurfaceVariant}
                    multiline
                    editable={!isTranscribing}
                    maxLength={1000}
                    accessibilityLabel="Ask TARSY"
                    style={[
                      styles.composerInput,
                      showExpandedCard && styles.composerInputExpanded,
                    ]}
                  />
                )}

                {!showExpandedCard ? (
                  <View key="inline-controls">{renderRightControls()}</View>
                ) : null}
              </View>

              {showExpandedCard ? (
                <View style={styles.expandedBottomRow}>
                  {renderPlusButton()}
                  {renderRightControls()}
                </View>
              ) : null}
            </View>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}
