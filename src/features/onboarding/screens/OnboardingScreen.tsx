import LottieView from 'lottie-react-native';
import { ArrowLeft, ArrowRight } from 'lucide-react-native';
import { ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  FlatList,
  KeyboardAvoidingView,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { sanitizeUserName } from '@/domain/types/user';
import { OnboardingIllustration } from '@/features/onboarding/components/OnboardingIllustration';
import { StepIndicator } from '@/features/onboarding/components/StepIndicator';
import {
  ONBOARDING_SLIDES,
  OnboardingSlideData,
} from '@/features/onboarding/data/onboardingData';
import { useResponsive } from '@/shared';
import { useAppDispatch } from '@/store/hooks';
import { completeOnboarding } from '@/store/slices/userSlice';
import { colors, spacing } from '@/theme';
import { styles } from './OnboardingScreen.styles';

const LAST_STEP_INDEX = ONBOARDING_SLIDES.length - 1;

/**
 * Three-step editorial onboarding experience introducing TARSY and capturing the user's name.
 */
export function OnboardingScreen() {
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const { screenWidth, normalize, normalizeFont, isTablet } = useResponsive();

  const listRef = useRef<FlatList<OnboardingSlideData>>(null);
  const personalizeScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const nameInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [currentStep, setCurrentStep] = useState(0);
  const [nameInput, setNameInput] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [isInputFocused, setIsInputFocused] = useState(false);

  const horizontalPadding = isTablet ? normalize(48) : spacing.pageMargin;
  const maxContentWidth = isTablet ? normalize(520) : screenWidth;
  const headerHeight = normalize(56);
  const keyboardOffset = insets.top + headerHeight;

  const goToStep = useCallback(
    (step: number) => {
      const clamped = Math.max(0, Math.min(LAST_STEP_INDEX, step));
      setCurrentStep(clamped);
      listRef.current?.scrollToIndex({ index: clamped, animated: true });
    },
    [],
  );

  const handleSkip = useCallback(() => {
    goToStep(LAST_STEP_INDEX);
  }, [goToStep]);

  const handleBack = useCallback(() => {
    goToStep(currentStep - 1);
  }, [currentStep, goToStep]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (currentStep > 0) {
          goToStep(currentStep - 1);
          return true;
        }
        return false;
      },
    );
    return () => subscription.remove();
  }, [currentStep, goToStep]);

  const handleLaunch = useCallback(() => {
    const cleaned = sanitizeUserName(nameInput);
    if (cleaned.length < 1) {
      setNameError('Please enter the name you want TARSY to call you.');
      nameInputRef.current?.focus();
      return;
    }
    setNameError(null);
    dispatch(completeOnboarding(cleaned));
  }, [dispatch, nameInput]);

  const handleMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = event.nativeEvent.contentOffset.x;
      const nextIndex = Math.round(offsetX / screenWidth);
      if (nextIndex >= 0 && nextIndex <= LAST_STEP_INDEX) {
        setCurrentStep(nextIndex);
      }
    },
    [screenWidth],
  );

  const renderSlide = useCallback(
    ({ item, index }: { item: OnboardingSlideData; index: number }) => {
      if (item.id === 'personalize') {
        return (
          <KeyboardAvoidingView
            style={[styles.slidePage, { width: screenWidth }]}
            behavior="padding"
            keyboardVerticalOffset={keyboardOffset}
          >
            <ScrollView
              ref={personalizeScrollRef}
              style={styles.fullWidth}
              contentContainerStyle={[
                styles.personalizeScrollContent,
                styles.centeredContainer,
                {
                  paddingHorizontal: horizontalPadding,
                  maxWidth: maxContentWidth,
                },
              ]}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.personalizeMain}>
                <Text style={styles.tagText}>{item.tag}</Text>
                <Text
                  style={[
                    styles.personalizeHeadline,
                    {
                      fontSize: normalizeFont(32),
                      lineHeight: normalizeFont(38),
                    },
                  ]}
                >
                  {item.headline}
                </Text>
                <Text style={styles.personalizeSubtitle}>{item.subtitle}</Text>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Your name</Text>
                  <TextInput
                    ref={nameInputRef}
                    value={nameInput}
                    onChangeText={text => {
                      setNameInput(text);
                      if (nameError) {
                        setNameError(null);
                      }
                    }}
                    onFocus={() => {
                      setIsInputFocused(true);
                      setTimeout(() => {
                        personalizeScrollRef.current?.scrollToEnd({
                          animated: true,
                        });
                      }, 100);
                    }}
                    onBlur={() => setIsInputFocused(false)}
                    onSubmitEditing={handleLaunch}
                    placeholder="e.g., Alex"
                    placeholderTextColor={colors.outlineVariant}
                    autoCapitalize="words"
                    autoCorrect={false}
                    maxLength={32}
                    returnKeyType="done"
                    accessibilityLabel="Your name"
                    style={[
                      styles.nameInput,
                      {
                        height: normalize(52),
                        borderColor: nameError
                          ? colors.error
                          : isInputFocused
                            ? colors.secondary
                            : colors.outline,
                      },
                    ]}
                  />
                  {nameError ? (
                    <Text style={styles.errorText}>{nameError}</Text>
                  ) : null}
                </View>

                <Pressable
                  onPress={handleLaunch}
                  accessibilityRole="button"
                  accessibilityLabel={item.ctaLabel}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    { height: normalize(52) },
                    pressed && styles.primaryButtonPressed,
                  ]}
                >
                  <Text style={styles.primaryButtonText}>{item.ctaLabel}</Text>
                  <ArrowRight
                    size={normalize(18)}
                    color={colors.onPrimary}
                    strokeWidth={2}
                  />
                </Pressable>
              </View>

              <Text style={styles.footerTelemetry}>
                LOCAL-FIRST · PRIVATE TO THIS DEVICE
              </Text>
            </ScrollView>
          </KeyboardAvoidingView>
        );
      }

      return (
        <View
          style={[
            styles.slidePage,
            {
              width: screenWidth,
              paddingHorizontal: horizontalPadding,
            },
          ]}
        >
          <View
            style={[
              styles.introContentWrapper,
              styles.fullWidth,
              { maxWidth: maxContentWidth },
            ]}
          >
            <View style={styles.introCenterBlock}>
              <Text style={[styles.tagText, styles.centeredText]}>
                {item.tag}
              </Text>
              <Text
                style={[
                  styles.introHeadline,
                  {
                    fontSize: normalizeFont(36),
                    lineHeight: normalizeFont(42),
                  },
                ]}
              >
                {item.headline}
              </Text>
              <Text style={styles.introSubtitle}>{item.subtitle}</Text>
            </View>

            <View style={styles.bottomActionGroup}>
              {item.bottomVisual === 'memory-lottie' &&
              item.bottomLottieSource ? (
                <View
                  style={styles.bottomLottieWrapper}
                  accessibilityLabel="Remember animation"
                >
                  <LottieView
                    source={item.bottomLottieSource}
                    autoPlay
                    loop
                    style={{
                      width: normalize(210),
                      height: normalize(210),
                    }}
                  />
                </View>
              ) : null}

              {item.bottomVisual === 'voice-waveform' ? (
                <View
                  style={[
                    styles.bottomWaveformWrapper,
                    { height: normalize(210), paddingTop: normalize(20) },
                  ]}
                >
                  <OnboardingIllustration />
                </View>
              ) : null}

              <Pressable
                onPress={() => goToStep(index + 1)}
                accessibilityRole="button"
                accessibilityLabel={item.ctaLabel}
                style={({ pressed }) => [
                  styles.primaryButton,
                  { height: normalize(52) },
                  pressed && styles.primaryButtonPressed,
                ]}
              >
                <Text style={styles.primaryButtonText}>{item.ctaLabel}</Text>
                <ArrowRight
                  size={normalize(18)}
                  color={colors.onPrimary}
                  strokeWidth={2}
                />
              </Pressable>
            </View>
          </View>
        </View>
      );
    },
    [
      goToStep,
      handleLaunch,
      horizontalPadding,
      isInputFocused,
      keyboardOffset,
      maxContentWidth,
      nameError,
      nameInput,
      normalize,
      normalizeFont,
      screenWidth,
    ],
  );

  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === LAST_STEP_INDEX;

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      {/* Top navigation & progress header */}
      <View
        style={[
          styles.header,
          {
            paddingHorizontal: horizontalPadding,
            height: headerHeight,
          },
        ]}
      >
        {isFirstStep ? (
          <StepIndicator
            totalSteps={ONBOARDING_SLIDES.length}
            currentStep={currentStep}
          />
        ) : (
          <Pressable
            onPress={handleBack}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={styles.backButton}
          >
            <ArrowLeft
              size={normalize(20)}
              color={colors.onBackground}
              strokeWidth={1.8}
            />
          </Pressable>
        )}

        {!isFirstStep ? (
          <View style={styles.centeredIndicator}>
            <StepIndicator
              totalSteps={ONBOARDING_SLIDES.length}
              currentStep={currentStep}
            />
          </View>
        ) : null}

        {!isLastStep ? (
          <Pressable
            onPress={handleSkip}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Skip"
          >
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
        ) : (
          <View style={styles.headerSpacer} />
        )}
      </View>

      {/* Paged 3-screen onboarding carousel */}
      <FlatList
        ref={listRef}
        data={ONBOARDING_SLIDES}
        keyExtractor={item => item.id}
        renderItem={renderSlide}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        keyboardShouldPersistTaps="handled"
        getItemLayout={(_, index) => ({
          length: screenWidth,
          offset: screenWidth * index,
          index,
        })}
      />
    </View>
  );
}
