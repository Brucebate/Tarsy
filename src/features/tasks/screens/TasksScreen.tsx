import {
  Bell,
  Calendar,
  Check,
  Plus,
  Trash2,
  X,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  REMINDER_OFFSET_DUE_TIME,
  TASK_DUE_PRESETS,
  TaskDuePreset,
  formatTaskDueLabel,
  getTaskReminderSummary,
  resolveAdaptiveReminderOffsets,
  resolveDuePresetIso,
} from '@/domain/types/task';
import { useResponsive } from '@/shared';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  createTaskWithReminders,
  deleteTaskWithReminders,
  retryTaskReminder,
  toggleTaskStatusWithReminders,
} from '@/store/slices/tasksSlice';
import { colors, spacing, tabularNumsStyle } from '@/theme';
import { styles } from './TasksScreen.styles';

type TaskFilter = 'pending' | 'completed' | 'all';

/**
 * Tasks & Reminders screen backed by Redux + MMKV + Notifee local trigger scheduling.
 */
export function TasksScreen() {
  const dispatch = useAppDispatch();
  const tasks = useAppSelector(state => state.tasks.items);
  const insets = useSafeAreaInsets();
  const { normalize, normalizeFont, isTablet } = useResponsive();

  const [filter, setFilter] = useState<TaskFilter>('pending');

  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const [draftDue, setDraftDue] = useState<TaskDuePreset>(TASK_DUE_PRESETS[3]);
  const [draftSmartReminders, setDraftSmartReminders] = useState(true);
  const [draftDueTime, setDraftDueTime] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const horizontalPadding = isTablet ? normalize(48) : spacing.pageMargin;
  const maxWidth = isTablet ? normalize(680) : undefined;

  const counts = useMemo(() => {
    const pending = tasks.filter(t => t.status === 'pending').length;
    const completed = tasks.filter(t => t.status === 'completed').length;
    return { pending, completed, all: tasks.length };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    if (filter === 'all') {
      return tasks;
    }
    return tasks.filter(t => t.status === filter);
  }, [filter, tasks]);

  const handleToggleComplete = (id: string) =>
    dispatch(toggleTaskStatusWithReminders(id));

  const handleDeleteTask = (id: string) =>
    dispatch(deleteTaskWithReminders(id));

  const handleRetrySchedule = (id: string) =>
    dispatch(retryTaskReminder(id));

  const handleOpenComposer = () => {
    setDraftTitle('');
    setDraftNotes('');
    setDraftDue(TASK_DUE_PRESETS[3]);
    setDraftSmartReminders(true);
    setDraftDueTime(false);
    setFormError(null);
    setIsComposerOpen(true);
  };

  const handleCreateTask = () => {
    const title = draftTitle.trim();
    if (!title) {
      setFormError('Please enter a task title.');
      return;
    }

    const now = new Date();
    const dueAt = resolveDuePresetIso(draftDue, now);
    let reminderOffsets: number[] = [];
    if (dueAt) {
      if (draftSmartReminders) {
        reminderOffsets = resolveAdaptiveReminderOffsets(
          dueAt,
          now,
          draftDueTime,
        );
      } else if (draftDueTime) {
        reminderOffsets = [REMINDER_OFFSET_DUE_TIME];
      }
    }

    dispatch(
      createTaskWithReminders({
        title,
        notes: draftNotes.trim() || null,
        dueAt,
        reminderOffsets,
      }),
    );
    setFilter('pending');
    setIsComposerOpen(false);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          styles.centeredContainer,
          { paddingHorizontal: horizontalPadding, maxWidth },
        ]}
      >
        <Text
          style={[
            styles.title,
            {
              fontSize: normalizeFont(32),
              lineHeight: normalizeFont(38),
            },
          ]}
        >
          Tasks
        </Text>

        <Pressable
          onPress={handleOpenComposer}
          accessibilityRole="button"
          accessibilityLabel="New Task"
          style={({ pressed }) => [
            styles.addButton,
            pressed && styles.pressedOpacity,
          ]}
        >
          <Plus size={normalize(16)} color={colors.onPrimary} strokeWidth={2.2} />
          <Text style={styles.addButtonText}>New</Text>
        </Pressable>
      </View>

      {/* Filter Tabs */}
      <View
        style={[
          styles.tabsRow,
          styles.centeredContainer,
          { paddingHorizontal: horizontalPadding, maxWidth },
        ]}
      >
        {(
          [
            { key: 'pending', label: `Pending · ${counts.pending}` },
            { key: 'completed', label: `Completed · ${counts.completed}` },
            { key: 'all', label: `All · ${counts.all}` },
          ] as const
        ).map(tab => {
          const active = filter === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setFilter(tab.key)}
              style={[styles.filterTab, active && styles.filterTabActive]}
            >
              <Text
                style={[
                  styles.filterTabText,
                  tabularNumsStyle,
                  active && styles.filterTabTextActive,
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Tasks List */}
      <FlatList
        data={filteredTasks}
        keyExtractor={item => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          styles.centeredContainer,
          {
            paddingHorizontal: horizontalPadding,
            paddingBottom: insets.bottom + normalize(84),
            maxWidth,
          },
        ]}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Nothing here yet</Text>
            <Text style={styles.emptyBody}>
              Tap + New to create a task manually or ask TARSY in Chat &amp;
              Voice.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const isCompleted = item.status === 'completed';
          const dueLabel = formatTaskDueLabel(item.dueAt);
          const hasScheduleError = !isCompleted && Boolean(item.lastScheduleError);
          const hasReminder =
            !isCompleted &&
            !hasScheduleError &&
            Boolean(item.dueAt) &&
            item.reminderOffsets.length > 0;

          return (
            <View
              style={[
                styles.taskCard,
                isCompleted && styles.taskCardCompleted,
              ]}
            >
              <Pressable
                onPress={() => handleToggleComplete(item.id)}
                hitSlop={8}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isCompleted }}
                accessibilityLabel={`Mark ${item.title} as ${
                  isCompleted ? 'pending' : 'completed'
                }`}
                style={[
                  styles.checkbox,
                  isCompleted && styles.checkboxCompleted,
                ]}
              >
                {isCompleted ? (
                  <Check
                    size={normalize(14)}
                    color={colors.onPrimary}
                    strokeWidth={2.5}
                  />
                ) : null}
              </Pressable>

              <View style={styles.taskBody}>
                <View style={styles.taskTopRow}>
                  <Text
                    style={[
                      styles.taskTitle,
                      isCompleted && styles.taskTitleCompleted,
                    ]}
                  >
                    {item.title}
                  </Text>
                  <Pressable
                    onPress={() => handleDeleteTask(item.id)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Delete ${item.title}`}
                  >
                    <Trash2
                      size={normalize(15)}
                      color={colors.onSurfaceVariant}
                      strokeWidth={1.75}
                    />
                  </Pressable>
                </View>

                {item.notes ? (
                  <Text style={styles.taskNotes}>{item.notes}</Text>
                ) : null}

                <View style={styles.metaRow}>
                  {dueLabel ? (
                    <View style={styles.dueBadge}>
                      <Calendar
                        size={normalize(12)}
                        color={colors.onSurfaceVariant}
                        strokeWidth={1.8}
                      />
                      <Text style={[styles.dueText, tabularNumsStyle]}>
                        {dueLabel}
                      </Text>
                    </View>
                  ) : null}

                  <View
                    style={[
                      styles.reminderBadge,
                      hasReminder && styles.reminderBadgeActive,
                      hasScheduleError && styles.reminderBadgeError,
                    ]}
                  >
                    <Bell
                      size={normalize(11)}
                      color={
                        hasScheduleError
                          ? colors.error
                          : hasReminder
                            ? colors.onSecondaryContainer
                            : colors.onSurfaceVariant
                      }
                      strokeWidth={1.9}
                    />
                    <Text
                      style={[
                        styles.reminderText,
                        hasReminder && styles.reminderTextActive,
                        hasScheduleError && styles.reminderTextError,
                      ]}
                    >
                      {getTaskReminderSummary(item)}
                    </Text>
                  </View>
                </View>

                {hasScheduleError && item.lastScheduleError ? (
                  <View style={styles.scheduleErrorRow}>
                    <Text style={styles.scheduleErrorText}>
                      {item.lastScheduleError}
                    </Text>
                    <Pressable
                      onPress={() => handleRetrySchedule(item.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Retry reminder for ${item.title}`}
                      style={styles.retryButton}
                    >
                      <Text style={styles.retryButtonText}>Retry</Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            </View>
          );
        }}
      />

      {/* New Task & Reminder Modal */}
      <Modal
        visible={isComposerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsComposerOpen(false)}
      >
        <KeyboardAvoidingView style={styles.modalBackdrop} behavior="padding">
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Task &amp; Reminder</Text>
              <Pressable
                onPress={() => setIsComposerOpen(false)}
                hitSlop={10}
                accessibilityLabel="Cancel new task"
              >
                <X
                  size={normalize(20)}
                  color={colors.onBackground}
                  strokeWidth={1.9}
                />
              </Pressable>
            </View>

            <Text style={styles.fieldLabel}>Task title</Text>
            <TextInput
              value={draftTitle}
              onChangeText={text => {
                setDraftTitle(text);
                if (formError) {
                  setFormError(null);
                }
              }}
              placeholder="e.g., Revise closures tomorrow at 7 PM"
              placeholderTextColor={colors.outlineVariant}
              style={styles.input}
            />

            <Text style={styles.fieldLabel}>Notes (optional)</Text>
            <TextInput
              value={draftNotes}
              onChangeText={setDraftNotes}
              placeholder="Context or checklist details..."
              placeholderTextColor={colors.outlineVariant}
              multiline
              style={[styles.input, styles.notesInput]}
            />

            <Text style={styles.fieldLabel}>Due time</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.presetsRow}
            >
              {TASK_DUE_PRESETS.map(preset => {
                const active = draftDue === preset;
                return (
                  <Pressable
                    key={preset}
                    onPress={() => setDraftDue(preset)}
                    style={[
                      styles.presetChip,
                      active && styles.presetChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetChipText,
                        active && styles.presetChipTextActive,
                      ]}
                    >
                      {preset}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {draftDue !== 'No due date' ? (
              <View style={styles.togglesCard}>
                <View style={styles.toggleRow}>
                  <View style={styles.toggleCopy}>
                    <Text style={styles.toggleTitle}>Smart reminders</Text>
                    <Text style={styles.toggleSub}>
                      24 hr &amp; 1 hr before if ≥ 24h away; 2 hr &amp; 10 min before if &lt; 24h
                    </Text>
                  </View>
                  <Switch
                    value={draftSmartReminders}
                    onValueChange={setDraftSmartReminders}
                    trackColor={{
                      false: colors.outlineVariant,
                      true: colors.secondary,
                    }}
                    thumbColor={colors.background}
                  />
                </View>

                <View style={styles.divider} />

                <View style={styles.toggleRow}>
                  <View style={styles.toggleCopy}>
                    <Text style={styles.toggleTitle}>Exact deadline alert</Text>
                    <Text style={styles.toggleSub}>
                      Also notify right at the scheduled time
                    </Text>
                  </View>
                  <Switch
                    value={draftDueTime}
                    onValueChange={setDraftDueTime}
                    trackColor={{
                      false: colors.outlineVariant,
                      true: colors.secondary,
                    }}
                    thumbColor={colors.background}
                  />
                </View>
              </View>
            ) : null}

            {formError ? (
              <Text style={styles.errorText}>{formError}</Text>
            ) : null}

            <Pressable
              onPress={handleCreateTask}
              accessibilityRole="button"
              accessibilityLabel="Save Task"
              style={({ pressed }) => [
                styles.savePrimaryBtn,
                pressed && styles.pressedOpacity,
              ]}
            >
              <Text style={styles.savePrimaryBtnText}>Save Task</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
