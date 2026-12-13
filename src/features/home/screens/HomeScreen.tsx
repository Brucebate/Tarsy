import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  getTimeOfDayGreeting,
  sanitizeUserName,
} from '@/domain/types/user';
import { useResponsive } from '@/shared';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { resetOnboarding, updateUserName } from '@/store/slices/userSlice';
import {
  borders,
  colors,
  fontFamilies,
  radius,
  spacing,
  tabularNumsStyle,
  typography,
} from '@/theme';

/**
 * Post-onboarding personalized TARSY Home screen addressing the user by their saved name.
 */
export function HomeScreen() {
  const dispatch = useAppDispatch();
  const userName = useAppSelector(state => state.user.userName);
  const insets = useSafeAreaInsets();
  const { normalizeFont, isTablet, normalize } = useResponsive();

  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState(userName);

  const greetingPrefix = getTimeOfDayGreeting();
  const displayName = userName || 'Engineer';

  const handleSaveName = () => {
    const cleaned = sanitizeUserName(draftName);
    if (!cleaned) {
      return;
    }
    dispatch(updateUserName(cleaned));
    setIsEditingName(false);
  };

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
      <ScrollView
        contentContainerStyle={[
          styles.content,
          styles.centeredContainer,
          {
            paddingHorizontal: isTablet ? normalize(48) : spacing.pageMargin,
            maxWidth: isTablet ? normalize(640) : undefined,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.statusRow}>
          <View style={styles.statusDot} />
          <Text style={styles.statusTag}>TARSY CORE ONLINE · LOCAL-FIRST</Text>
        </View>

        <Text
          style={[
            styles.greetingHeadline,
            {
              fontSize: normalizeFont(36),
              lineHeight: normalizeFont(44),
            },
          ]}
        >
          {greetingPrefix},{' '}
          <Text style={styles.greetingName}>{displayName}.</Text>
        </Text>

        <Text style={styles.subtitle}>
          Your personal intelligence workspace is ready on this device.
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardTag}>ON-DEVICE STORAGE · MMKV</Text>
          <Text style={styles.cardTitle}>Personalized Identity Active</Text>
          <Text style={styles.cardBody}>
            {`TARSY will address you as ${displayName} across briefings, memory recall, and task reminders.`}
          </Text>

          <View style={styles.metricsRow}>
            <View style={styles.metricPill}>
              <Text style={[styles.metricValue, tabularNumsStyle]}>0</Text>
              <Text style={styles.metricLabel}>Memories</Text>
            </View>
            <View style={styles.metricPill}>
              <Text style={[styles.metricValue, tabularNumsStyle]}>0</Text>
              <Text style={styles.metricLabel}>Tasks</Text>
            </View>
          </View>
        </View>

        {isEditingName ? (
          <View style={styles.editCard}>
            <Text style={styles.editLabel}>Update your name</Text>
            <TextInput
              value={draftName}
              onChangeText={setDraftName}
              placeholder="Enter name"
              placeholderTextColor={colors.outlineVariant}
              autoCapitalize="words"
              maxLength={32}
              style={styles.editInput}
            />
            <View style={styles.editActions}>
              <Pressable
                onPress={() => {
                  setDraftName(userName);
                  setIsEditingName(false);
                }}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleSaveName} style={styles.saveButton}>
                <Text style={styles.saveButtonText}>Save Name</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.actionsRow}>
            <Pressable
              onPress={() => {
                setDraftName(userName);
                setIsEditingName(true);
              }}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>Edit Name</Text>
            </Pressable>
            <Pressable
              onPress={() => dispatch(resetOnboarding())}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>Replay Onboarding</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingTop: spacing.gutterXl,
    paddingBottom: spacing.gutterXl,
  },
  centeredContainer: {
    width: '100%',
    alignSelf: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
    marginBottom: spacing.gutterMd,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.secondary,
  },
  statusTag: {
    ...typography.monoSm,
    color: colors.secondary,
    letterSpacing: 0.8,
  },
  greetingHeadline: {
    fontFamily: fontFamilies.serifRegular,
    color: colors.onBackground,
    letterSpacing: -0.4,
    marginBottom: spacing.gutterSm,
  },
  greetingName: {
    fontFamily: fontFamilies.serifItalic,
    color: colors.secondary,
  },
  subtitle: {
    ...typography.bodyLg,
    color: colors.onSurfaceVariant,
    marginBottom: spacing.gutterLg,
  },
  card: {
    backgroundColor: colors.surfaceContainer,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: radius.md,
    padding: spacing.gutterLg,
    marginBottom: spacing.gutterLg,
  },
  cardTag: {
    ...typography.monoSm,
    color: colors.onSurfaceVariant,
    marginBottom: spacing.gutterSm,
  },
  cardTitle: {
    ...typography.titleLg,
    color: colors.onBackground,
    marginBottom: spacing.gutterXs + 2,
  },
  cardBody: {
    ...typography.bodyMd,
    color: colors.onSurfaceVariant,
    marginBottom: spacing.gutterMd,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.gutterSm + 4,
  },
  metricPill: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: radius.default,
    paddingVertical: spacing.gutterSm + 4,
    paddingHorizontal: spacing.gutterMd,
  },
  metricValue: {
    ...typography.titleLg,
    color: colors.onBackground,
  },
  metricLabel: {
    ...typography.labelSm,
    color: colors.onSurfaceVariant,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.gutterSm + 4,
  },
  secondaryButton: {
    flex: 1,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.background,
    borderRadius: radius.default,
    paddingVertical: spacing.gutterSm + 4,
    alignItems: 'center',
  },
  secondaryButtonText: {
    ...typography.labelLg,
    color: colors.onBackground,
  },
  editCard: {
    backgroundColor: colors.surfaceContainer,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: radius.md,
    padding: spacing.gutterMd,
    gap: spacing.gutterSm + 4,
  },
  editLabel: {
    ...typography.labelLg,
    fontFamily: fontFamilies.sansSemiBold,
    color: colors.onBackground,
  },
  editInput: {
    ...typography.bodyLg,
    color: colors.onBackground,
    backgroundColor: colors.background,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: radius.default,
    paddingHorizontal: spacing.gutterMd,
    paddingVertical: spacing.gutterSm + 2,
  },
  editActions: {
    flexDirection: 'row',
    gap: spacing.gutterSm + 4,
  },
  saveButton: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: radius.default,
    paddingVertical: spacing.gutterSm + 4,
    alignItems: 'center',
  },
  saveButtonText: {
    ...typography.labelLg,
    color: colors.onPrimary,
  },
});
