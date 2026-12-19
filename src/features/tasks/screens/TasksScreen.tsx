import { BottomSheetModal, BottomSheetTextInput } from '@gorhom/bottom-sheet';
import {
  ArrowRight,
  Bell,
  Calendar,
  Check,
  Plus,
  Trash2,
} from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  SectionList,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  REMINDER_OFFSET_DUE_TIME,
  TaskRecord,
  buildDefaultTaskTimeValue,
  buildTaskDueDate,
  formatTaskDueLabel,
  getTaskReminderSummary,
  groupPendingTasks,
  resolveAdaptiveReminderOffsets,
} from '@/domain/types/task';
import { TaskTimePicker } from '@/features/tasks/components/TaskTimePicker';
import { TarsyBottomSheet, useResponsive } from '@/shared';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  createTaskWithReminders,
  deleteTaskWithReminders,
  retryTaskReminder,
  toggleTaskStatusWithReminders,
  updateTaskWithReminders,
} from '@/store/slices/tasksSlice';
import { colors, spacing, tabularNumsStyle } from '@/theme';
import { styles } from './TasksScreen.styles';

type TaskFilter = 'pending' | 'overdue' | 'completed' | 'all';

/**
 * Tasks & Reminders screen backed by Redux + MMKV + Notifee local trigger scheduling.
 */
export function TasksScreen() {
  const dispatch = useAppDispatch();
  const tasks = useAppSelector(state => state.tasks.items);
  const insets = useSafeAreaInsets();
  const { normalize, normalizeFont, isTablet } = useResponsive();

  const [filter, setFilter] = useState<TaskFilter>('pending');

  const newTaskSheetRef = useRef<BottomSheetModal>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const [hasDueDate, setHasDueDate] = useState(true);
  const [draftDueDate, setDraftDueDate] = useState<Date>(() =>
    buildTaskDueDate(buildDefaultTaskTimeValue()),
  );
  const [hasPickedDate, setHasPickedDate] = useState(false);
  const [hasPickedTime, setHasPickedTime] = useState(false);
  const [draftSmartReminders, setDraftSmartReminders] = useState(true);
  const [draftDueTime, setDraftDueTime] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const horizontalPadding = isTablet ? normalize(48) : spacing.pageMargin;
  const maxWidth = isTablet ? normalize(680) : undefined;

  const counts = useMemo(() => {
    const nowMs = Date.now();
    const overdue = tasks.filter(
      t =>
        t.status === 'pending' &&
        Boolean(t.dueAt) &&
        new Date(t.dueAt!).getTime() <= nowMs,
    ).length;
    const pending = tasks.filter(
      t =>
        t.status === 'pending' &&
        (!t.dueAt || new Date(t.dueAt).getTime() > nowMs),
    ).length;
    const completed = tasks.filter(t => t.status === 'completed').length;
    return { pending, overdue, completed, all: tasks.length };
  }, [tasks]);

  const pendingSections = useMemo(
    () =>
      groupPendingTasks(tasks).filter(section => section.key !== 'overdue'),
    [tasks],
  );

  const filteredTasks = useMemo(() => {
    if (filter === 'all') {
      return tasks;
    }
    if (filter === 'overdue') {
      const nowMs = Date.now();
      return tasks
        .filter(
          t =>
            t.status === 'pending' &&
            Boolean(t.dueAt) &&
            new Date(t.dueAt!).getTime() <= nowMs,
        )
        .sort(
          (a, b) =>
            new Date(a.dueAt!).getTime() - new Date(b.dueAt!).getTime(),
        );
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
    setEditingTaskId(null);
    setDraftTitle('');
    setDraftNotes('');
    setHasDueDate(true);
    setDraftDueDate(buildTaskDueDate(buildDefaultTaskTimeValue()));
    setHasPickedDate(false);
    setHasPickedTime(false);
    setDraftSmartReminders(true);
    setDraftDueTime(false);
    setFormError(null);
    newTaskSheetRef.current?.present();
  };

  const handleOpenReschedule = (task: TaskRecord) => {
    const now = new Date();
    const existingDue = task.dueAt ? new Date(task.dueAt) : null;
    const hasValidDue =
      existingDue !== null && !Number.isNaN(existingDue.getTime());

    setEditingTaskId(task.id);
    setDraftTitle(task.title);
    setDraftNotes(task.notes ?? '');
    setHasDueDate(Boolean(task.dueAt));
    setDraftDueDate(
      hasValidDue
        ? existingDue
        : buildTaskDueDate(buildDefaultTaskTimeValue(now), now),
    );
    setHasPickedDate(hasValidDue);
    setHasPickedTime(hasValidDue);
    setDraftSmartReminders(true);
    setDraftDueTime(task.reminderOffsets.includes(REMINDER_OFFSET_DUE_TIME));
    setFormError(null);
    newTaskSheetRef.current?.present();
  };

  const editingTask = useMemo(
    () =>
      editingTaskId
        ? tasks.find(task => task.id === editingTaskId) ?? null
        : null,
    [editingTaskId, tasks],
  );

  const handleCreateTask = () => {
    const title = draftTitle.trim();
    if (!title) {
      setFormError('Please enter a task title.');
      return;
    }

    const now = new Date();
    let dueAt: string | null = null;
    if (hasDueDate) {
      if (!hasPickedDate || !hasPickedTime) {
        setFormError(
          'Please select both a due date and time (or switch to No due date).',
        );
        return;
      }
      if (draftDueDate.getTime() <= now.getTime()) {
        setFormError(
          'Please pick a future time (or switch to No due date).',
        );
        return;
      }
      dueAt = draftDueDate.toISOString();
    }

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

    if (editingTaskId) {
      dispatch(
        updateTaskWithReminders({
          id: editingTaskId,
          patch: {
            title,
            notes: draftNotes.trim() || null,
            dueAt,
            reminderOffsets,
          },
        }),
      );
    } else {
      dispatch(
        createTaskWithReminders({
          title,
          notes: draftNotes.trim() || null,
          dueAt,
          reminderOffsets,
        }),
      );
    }
    setEditingTaskId(null);
    setFilter('pending');
    newTaskSheetRef.current?.dismiss();
  };

  const renderTaskCard = ({ item }: { item: TaskRecord }) => {
    const isCompleted = item.status === 'completed';
    const dueLabel = formatTaskDueLabel(item.dueAt);
    const hasScheduleError = !isCompleted && Boolean(item.lastScheduleError);
    const isOverdue =
      !isCompleted &&
      Boolean(item.dueAt) &&
      new Date(item.dueAt!).getTime() <= Date.now();
    const hasReminder =
      !isCompleted &&
      !hasScheduleError &&
      !isOverdue &&
      Boolean(item.dueAt) &&
      item.reminderOffsets.length > 0;

    return (
      <Pressable
        onPress={() => handleOpenReschedule(item)}
        accessibilityRole="button"
        accessibilityLabel={`Open ${item.title}`}
        style={({ pressed }) => [
          styles.taskCard,
          isCompleted && styles.taskCardCompleted,
          isOverdue && styles.taskCardOverdue,
          pressed && styles.pressedOpacity,
        ]}
      >
        <View style={styles.taskBody}>
          <Text
            style={[
              styles.taskTitle,
              isCompleted && styles.taskTitleCompleted,
            ]}
          >
            {item.title}
          </Text>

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
                (hasScheduleError || isOverdue) && styles.reminderBadgeError,
              ]}
            >
              <Bell
                size={normalize(11)}
                color={
                  hasScheduleError || isOverdue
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
                  (hasScheduleError || isOverdue) && styles.reminderTextError,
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

        <View style={styles.cardRightAction}>
          <ArrowRight
            size={normalize(15)}
            color={colors.onPrimary}
            strokeWidth={2.2}
          />
        </View>
      </Pressable>
    );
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
            { key: 'overdue', label: `Overdue · ${counts.overdue}` },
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
                numberOfLines={1}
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
      {filter === 'pending' ? (
        <SectionList
          sections={pendingSections}
          keyExtractor={item => item.id}
          stickySectionHeadersEnabled={false}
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
              <Text style={styles.emptyTitle}>Nothing pending</Text>
              <Text style={styles.emptyBody}>
                Tap + New to create a task manually or ask TARSY in Chat &amp;
                Voice.
              </Text>
            </View>
          }
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHeaderRow}>
              <Text
                style={[
                  styles.sectionHeaderText,
                  tabularNumsStyle,
                  section.key === 'overdue' && styles.sectionHeaderOverdue,
                ]}
              >
                {`${section.title} · ${section.data.length}`}
              </Text>
            </View>
          )}
          renderItem={renderTaskCard}
        />
      ) : (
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
          renderItem={renderTaskCard}
        />
      )}

      {/* New / Reschedule Task Gorhom Bottom Sheet */}
      <TarsyBottomSheet
        ref={newTaskSheetRef}
        title={editingTaskId ? 'Reschedule Task' : 'New Task'}
        onDismiss={() => setEditingTaskId(null)}
        closeAccessibilityLabel="Cancel new task"
      >
        <Text style={[styles.fieldLabel, styles.firstFieldLabel]}>
          Task title
        </Text>
        <BottomSheetTextInput
          value={draftTitle}
          onChangeText={text => {
            setDraftTitle(text);
            if (formError) {
              setFormError(null);
            }
          }}
          placeholder="e.g., Buy vegetables and milk"
          placeholderTextColor={colors.outlineVariant}
          style={styles.input}
        />

        <Text style={styles.fieldLabel}>Notes (optional)</Text>
        <BottomSheetTextInput
          value={draftNotes}
          onChangeText={setDraftNotes}
          placeholder="Checklist, items, or extra details..."
          placeholderTextColor={colors.outlineVariant}
          multiline
          numberOfLines={3}
          scrollEnabled
          style={[styles.input, styles.notesInput]}
        />

        <TaskTimePicker
          hasDueDate={hasDueDate}
          onToggleDueDate={enabled => {
            setHasDueDate(enabled);
            if (formError) {
              setFormError(null);
            }
          }}
          dueDate={draftDueDate}
          hasPickedDate={hasPickedDate}
          hasPickedTime={hasPickedTime}
          onChangeDueDate={(next, picked) => {
            setDraftDueDate(next);
            if (picked.date) {
              setHasPickedDate(true);
            }
            if (picked.time) {
              setHasPickedTime(true);
            }
            if (formError) {
              setFormError(null);
            }
          }}
          includeDueTime={draftDueTime}
        />

        {hasDueDate ? (
          <View style={styles.togglesCard}>
            <View style={styles.toggleRow}>
              <View style={styles.toggleCopy}>
                <Text style={styles.toggleTitle}>Smart reminders</Text>
                <Text style={styles.toggleSub}>
                  24h &amp; 1h before (≥24h) · 2h &amp; 10m before (&lt;24h)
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
                  Also notify right at scheduled time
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

        {formError ? <Text style={styles.errorText}>{formError}</Text> : null}

        <Pressable
          onPress={handleCreateTask}
          accessibilityRole="button"
          accessibilityLabel="Save Task"
          style={({ pressed }) => [
            styles.savePrimaryBtn,
            pressed && styles.pressedOpacity,
          ]}
        >
          <Text style={styles.savePrimaryBtnText}>
            {editingTaskId ? 'Save Changes' : 'Save Task'}
          </Text>
        </Pressable>

        {editingTask ? (
          <View style={styles.sheetActionsRow}>
            <Pressable
              onPress={() => {
                handleToggleComplete(editingTask.id);
                setEditingTaskId(null);
                newTaskSheetRef.current?.dismiss();
              }}
              accessibilityRole="button"
              accessibilityLabel={`Mark ${editingTask.title} as ${
                editingTask.status === 'completed' ? 'pending' : 'completed'
              }`}
              style={({ pressed }) => [
                styles.sheetSecondaryBtn,
                pressed && styles.pressedOpacity,
              ]}
            >
              <Check
                size={normalize(15)}
                color={colors.onBackground}
                strokeWidth={2.2}
              />
              <Text style={styles.sheetSecondaryBtnText}>
                {editingTask.status === 'completed'
                  ? 'Mark Pending'
                  : 'Mark Completed'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                handleDeleteTask(editingTask.id);
                setEditingTaskId(null);
                newTaskSheetRef.current?.dismiss();
              }}
              accessibilityRole="button"
              accessibilityLabel={`Delete ${editingTask.title}`}
              style={({ pressed }) => [
                styles.sheetDeleteBtn,
                pressed && styles.pressedOpacity,
              ]}
            >
              <Trash2
                size={normalize(15)}
                color={colors.error}
                strokeWidth={1.9}
              />
              <Text style={styles.sheetDeleteBtnText}>Delete</Text>
            </Pressable>
          </View>
        ) : null}
      </TarsyBottomSheet>
    </View>
  );
}
