import {
  Bell,
  ChevronRight,
  Download,
  Mic,
  Pencil,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  Volume2,
  X,
} from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import {
  AppState,
  Modal,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { sanitizeUserName } from '@/domain/types/user';
import {
  getReminderPermissionStatus,
  requestOrOpenNotificationSettings,
} from '@/services/notifications/reminderScheduler';
import { useResponsive } from '@/shared';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { reconcileTaskSchedules } from '@/store/slices/tasksSlice';
import { resetOnboarding, updateUserName } from '@/store/slices/userSlice';
import { colors, spacing } from '@/theme';
import { styles } from './SettingsScreen.styles';

/**
 * Structured Settings screen covering identity, voice & notification preferences, and local data controls.
 */
export function SettingsScreen() {
  const dispatch = useAppDispatch();
  const userState = useAppSelector(state => state.user);
  const memories = useAppSelector(state => state.memories.items);
  const tasks = useAppSelector(state => state.tasks.items);
  const insets = useSafeAreaInsets();
  const { normalize, normalizeFont, isTablet } = useResponsive();

  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState(userState.userName);
  const [nameError, setNameError] = useState<string | null>(null);

  const [reviewTranscript, setReviewTranscript] = useState(true);
  const [voiceReplies, setVoiceReplies] = useState(false);
  const [reminderChipLabel, setReminderChipLabel] = useState('READY');

  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isConfirmResetOpen, setIsConfirmResetOpen] = useState(false);

  const refreshPermissionChip = useCallback(async () => {
    const status = await getReminderPermissionStatus();
    if (!status.authorized) {
      setReminderChipLabel('PERMISSION OFF');
    } else if (status.pendingTriggerCount > 0) {
      setReminderChipLabel(`${status.pendingTriggerCount} ACTIVE`);
    } else {
      setReminderChipLabel('READY');
    }
  }, []);

  useEffect(() => {
    refreshPermissionChip();

    const subscription = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        refreshPermissionChip();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [refreshPermissionChip, tasks.length]);

  const displayName = userState.userName || 'Engineer';
  const horizontalPadding = isTablet ? normalize(48) : spacing.pageMargin;
  const maxWidth = isTablet ? normalize(640) : undefined;

  const handleCheckReminderPermission = async () => {
    const status = await requestOrOpenNotificationSettings();
    if (!status.authorized) {
      setReminderChipLabel('PERMISSION OFF');
      return;
    }
    await dispatch(reconcileTaskSchedules());
    await refreshPermissionChip();
  };

  const handleSaveName = () => {
    const cleaned = sanitizeUserName(draftName);
    if (!cleaned) {
      setNameError('Please enter a valid name.');
      return;
    }
    setNameError(null);
    dispatch(updateUserName(cleaned));
    setIsEditingName(false);
  };

  const exportPreviewJson = JSON.stringify(
    {
      app: 'Tarsy',
      storage: 'MMKV (local-first)',
      userProfile: {
        userName: userState.userName,
        hasCompletedOnboarding: userState.hasCompletedOnboarding,
        onboardingCompletedAt: userState.onboardingCompletedAt,
      },
      preferences: {
        reviewTranscriptBeforeAction: reviewTranscript,
        voiceRepliesEnabled: voiceReplies,
      },
      summary: {
        memoriesCount: memories.length,
        tasksCount: tasks.length,
        pendingTasksCount: tasks.filter(t => t.status === 'pending').length,
      },
    },
    null,
    2,
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          styles.centeredContainer,
          {
            paddingHorizontal: horizontalPadding,
            maxWidth,
            paddingBottom: insets.bottom + normalize(84),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Text
          style={[
            styles.title,
            {
              fontSize: normalizeFont(32),
              lineHeight: normalizeFont(38),
            },
          ]}
        >
          Settings
        </Text>

        {/* Section 1: Identity */}
        <Text style={styles.sectionLabel}>IDENTITY</Text>
        <View style={styles.groupCard}>
          <View style={styles.row}>
            <View style={styles.rowIconBox}>
              <User
                size={normalize(17)}
                color={colors.primary}
                strokeWidth={1.8}
              />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Display Name</Text>
              <Text style={styles.rowSub}>
                {`TARSY addresses you as ${displayName}`}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                setDraftName(userState.userName);
                setNameError(null);
                setIsEditingName(prev => !prev);
              }}
              accessibilityRole="button"
              accessibilityLabel="Edit Name"
              style={styles.pillAction}
            >
              <Pencil
                size={normalize(13)}
                color={colors.onBackground}
                strokeWidth={1.9}
              />
              <Text style={styles.pillActionText}>
                {isEditingName ? 'Close' : 'Edit'}
              </Text>
            </Pressable>
          </View>

          {isEditingName ? (
            <View style={styles.inlineEditor}>
              <TextInput
                value={draftName}
                onChangeText={text => {
                  setDraftName(text);
                  if (nameError) {
                    setNameError(null);
                  }
                }}
                placeholder="Enter your name"
                placeholderTextColor={colors.outlineVariant}
                autoCapitalize="words"
                maxLength={32}
                accessibilityLabel="Update your name"
                style={styles.editInput}
              />
              {nameError ? (
                <Text style={styles.errorText}>{nameError}</Text>
              ) : null}
              <View style={styles.editActions}>
                <Pressable
                  onPress={() => {
                    setDraftName(userState.userName);
                    setNameError(null);
                    setIsEditingName(false);
                  }}
                  style={styles.secondaryButton}
                >
                  <Text style={styles.secondaryButtonText}>Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={handleSaveName}
                  accessibilityRole="button"
                  accessibilityLabel="Save Name"
                  style={styles.saveButton}
                >
                  <Text style={styles.saveButtonText}>Save Name</Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          <View style={styles.divider} />

          <Pressable
            onPress={() => dispatch(resetOnboarding())}
            accessibilityRole="button"
            accessibilityLabel="Replay Onboarding"
            style={({ pressed }) => [
              styles.row,
              pressed && styles.rowPressed,
            ]}
          >
            <View style={styles.rowIconBox}>
              <RotateCcw
                size={normalize(17)}
                color={colors.secondary}
                strokeWidth={1.8}
              />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Replay Onboarding</Text>
              <Text style={styles.rowSub}>
                Walk through the 3-step welcome flow again
              </Text>
            </View>
            <ChevronRight
              size={normalize(17)}
              color={colors.onSurfaceVariant}
              strokeWidth={1.8}
            />
          </Pressable>
        </View>

        {/* Section 2: Voice & Notifications */}
        <Text style={styles.sectionLabel}>VOICE &amp; NOTIFICATIONS</Text>
        <View style={styles.groupCard}>
          <Pressable
            onPress={handleCheckReminderPermission}
            accessibilityRole="button"
            accessibilityLabel="Local Reminders Permission"
            style={({ pressed }) => [
              styles.row,
              pressed && styles.rowPressed,
            ]}
          >
            <View style={styles.rowIconBox}>
              <Bell
                size={normalize(17)}
                color={colors.secondary}
                strokeWidth={1.8}
              />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Local Reminders (Notifee)</Text>
              <Text style={styles.rowSub}>
                Day-before and due-time schedules on this device
              </Text>
            </View>
            <View style={styles.statusChip}>
              <Text style={styles.statusChipText}>{reminderChipLabel}</Text>
            </View>
          </Pressable>

          <View style={styles.divider} />

          <View style={styles.row}>
            <View style={styles.rowIconBox}>
              <Mic
                size={normalize(17)}
                color={colors.primary}
                strokeWidth={1.8}
              />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Review Voice Transcript</Text>
              <Text style={styles.rowSub}>
                Confirm speech text before saving or scheduling
              </Text>
            </View>
            <Switch
              value={reviewTranscript}
              onValueChange={setReviewTranscript}
              accessibilityLabel="Review Voice Transcript"
              trackColor={{
                false: colors.outlineVariant,
                true: colors.secondary,
              }}
              thumbColor={colors.background}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.row}>
            <View style={styles.rowIconBox}>
              <Volume2
                size={normalize(17)}
                color={colors.primary}
                strokeWidth={1.8}
              />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Spoken Replies (TTS)</Text>
              <Text style={styles.rowSub}>
                Read assistant answers aloud when using voice
              </Text>
            </View>
            <Switch
              value={voiceReplies}
              onValueChange={setVoiceReplies}
              accessibilityLabel="Spoken Replies"
              trackColor={{
                false: colors.outlineVariant,
                true: colors.secondary,
              }}
              thumbColor={colors.background}
            />
          </View>
        </View>

        {/* Section 3: AI & Data Controls */}
        <Text style={styles.sectionLabel}>AI &amp; DATA CONTROLS</Text>
        <View style={styles.groupCard}>
          <View style={styles.row}>
            <View style={styles.rowIconBox}>
              <Sparkles
                size={normalize(17)}
                color={colors.secondary}
                strokeWidth={1.8}
              />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>AI Provider</Text>
              <Text style={styles.rowSub}>
                Google Gemini API · Relevant snippets only
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.row}>
            <View style={styles.rowIconBox}>
              <ShieldCheck
                size={normalize(17)}
                color={colors.success}
                strokeWidth={1.8}
              />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Privacy &amp; Audio Storage</Text>
              <Text style={styles.rowSub}>
                No raw audio saved · Notes stay local-first
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <Pressable
            onPress={() => setIsExportOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Export Local Backup"
            style={({ pressed }) => [
              styles.row,
              pressed && styles.rowPressed,
            ]}
          >
            <View style={styles.rowIconBox}>
              <Download
                size={normalize(17)}
                color={colors.primary}
                strokeWidth={1.8}
              />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Export Local Backup</Text>
              <Text style={styles.rowSub}>
                Inspect JSON snapshot of your on-device profile
              </Text>
            </View>
            <ChevronRight
              size={normalize(17)}
              color={colors.onSurfaceVariant}
              strokeWidth={1.8}
            />
          </Pressable>

          <View style={styles.divider} />

          <Pressable
            onPress={() => setIsConfirmResetOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Clear Local Identity"
            style={({ pressed }) => [
              styles.row,
              pressed && styles.rowPressed,
            ]}
          >
            <View style={[styles.rowIconBox, styles.dangerIconBox]}>
              <Trash2
                size={normalize(17)}
                color={colors.error}
                strokeWidth={1.8}
              />
            </View>
            <View style={styles.rowBody}>
              <Text style={[styles.rowTitle, styles.dangerText]}>
                Reset Local Data
              </Text>
              <Text style={styles.rowSub}>
                Clear saved name and restart onboarding
              </Text>
            </View>
          </Pressable>
        </View>

        <Text style={styles.footerTelemetry}>
          TARSY v0.0.1 · LOCAL-FIRST · ON-DEVICE MMKV
        </Text>
      </ScrollView>

      {/* Export Preview Modal */}
      <Modal
        visible={isExportOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsExportOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Local Backup Preview</Text>
              <Pressable
                onPress={() => setIsExportOpen(false)}
                hitSlop={10}
                accessibilityLabel="Close backup preview"
              >
                <X
                  size={normalize(20)}
                  color={colors.onBackground}
                  strokeWidth={1.9}
                />
              </Pressable>
            </View>
            <View style={styles.codeBlock}>
              <Text style={styles.codeText}>{exportPreviewJson}</Text>
            </View>
          </View>
        </View>
      </Modal>

      {/* Destructive Confirmation Modal */}
      <Modal
        visible={isConfirmResetOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsConfirmResetOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Reset local data?</Text>
            <Text style={styles.confirmBody}>
              This clears your saved name from MMKV on this device and returns
              to the onboarding welcome screens.
            </Text>
            <View style={styles.editActions}>
              <Pressable
                onPress={() => setIsConfirmResetOpen(false)}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setIsConfirmResetOpen(false);
                  dispatch(resetOnboarding());
                }}
                accessibilityRole="button"
                accessibilityLabel="Confirm Reset"
                style={styles.dangerButton}
              >
                <Text style={styles.dangerButtonText}>Reset</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
