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
import { useResponsive } from '@/shared';
import { colors, spacing, tabularNumsStyle } from '@/theme';
import { styles } from './TasksScreen.styles';

type TaskStatus = 'pending' | 'completed';
type TaskFilter = 'pending' | 'completed' | 'all';

interface TaskItem {
  id: string;
  title: string;
  notes: string | null;
  dueLabel: string | null;
  dayBeforeReminder: boolean;
  dueTimeReminder: boolean;
  status: TaskStatus;
}

const DUE_PRESETS = [
  'Today, 7:00 PM',
  'Tomorrow, 9:00 AM',
  'Tomorrow, 7:00 PM',
  'No due date',
] as const;

const INITIAL_TASKS: TaskItem[] = [
  {
    id: 'task-1',
    title: 'Revise JavaScript closures',
    notes: 'Review lexical scope, memory retention, and practical patterns.',
    dueLabel: 'Tomorrow, 7:00 PM',
    dayBeforeReminder: true,
    dueTimeReminder: true,
    status: 'pending',
  },
  {
    id: 'task-2',
    title: 'Test Notifee exact-alarm permission on Android',
    notes: 'Verify day-before and due-time triggers survive app restart.',
    dueLabel: 'Dec 16, 10:00 AM',
    dayBeforeReminder: false,
    dueTimeReminder: true,
    status: 'pending',
  },
  {
    id: 'task-3',
    title: 'Link Instrument Serif & Plus Jakarta Sans fonts',
    notes: 'Bundled static weights across Android and iOS.',
    dueLabel: 'Dec 12, 11:15 PM',
    dayBeforeReminder: false,
    dueTimeReminder: false,
    status: 'completed',
  },
];

function getReminderSummary(task: TaskItem): string {
  if (task.status === 'completed') {
    return 'TRIGGERS CANCELLED';
  }
  if (task.dayBeforeReminder && task.dueTimeReminder) {
    return 'DAY BEFORE · DUE TIME';
  }
  if (task.dayBeforeReminder) {
    return 'DAY BEFORE';
  }
  if (task.dueTimeReminder) {
    return 'DUE TIME';
  }
  return 'NO REMINDER';
}

/**
 * Tasks & Reminders screen supporting manual task creation, completion toggles, and reminder offsets.
 */
export function TasksScreen() {
  const insets = useSafeAreaInsets();
  const { normalize, normalizeFont, isTablet } = useResponsive();

  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);
  const [filter, setFilter] = useState<TaskFilter>('pending');

  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const [draftDue, setDraftDue] = useState<string>(DUE_PRESETS[2]);
  const [draftDayBefore, setDraftDayBefore] = useState(true);
  const [draftDueTime, setDraftDueTime] = useState(true);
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

  const handleToggleComplete = (id: string) => {
    setTasks(prev =>
      prev.map(task =>
        task.id === id
          ? {
              ...task,
              status: task.status === 'pending' ? 'completed' : 'pending',
            }
          : task,
      ),
    );
  };

  const handleDeleteTask = (id: string) => {
    setTasks(prev => prev.filter(task => task.id !== id));
  };

  const handleOpenComposer = () => {
    setDraftTitle('');
    setDraftNotes('');
    setDraftDue(DUE_PRESETS[2]);
    setDraftDayBefore(true);
    setDraftDueTime(true);
    setFormError(null);
    setIsComposerOpen(true);
  };

  const handleCreateTask = () => {
    const title = draftTitle.trim();
    if (!title) {
      setFormError('Please enter a task title.');
      return;
    }

    const hasDue = draftDue !== 'No due date';
    const newTask: TaskItem = {
      id: `task-${Date.now()}`,
      title,
      notes: draftNotes.trim() || null,
      dueLabel: hasDue ? draftDue : null,
      dayBeforeReminder: hasDue ? draftDayBefore : false,
      dueTimeReminder: hasDue ? draftDueTime : false,
      status: 'pending',
    };

    setTasks(prev => [newTask, ...prev]);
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
          const hasReminder =
            !isCompleted && (item.dayBeforeReminder || item.dueTimeReminder);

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
                  {item.dueLabel ? (
                    <View style={styles.dueBadge}>
                      <Calendar
                        size={normalize(12)}
                        color={colors.onSurfaceVariant}
                        strokeWidth={1.8}
                      />
                      <Text style={[styles.dueText, tabularNumsStyle]}>
                        {item.dueLabel}
                      </Text>
                    </View>
                  ) : null}

                  <View
                    style={[
                      styles.reminderBadge,
                      hasReminder && styles.reminderBadgeActive,
                    ]}
                  >
                    <Bell
                      size={normalize(11)}
                      color={
                        hasReminder
                          ? colors.onSecondaryContainer
                          : colors.onSurfaceVariant
                      }
                      strokeWidth={1.9}
                    />
                    <Text
                      style={[
                        styles.reminderText,
                        hasReminder && styles.reminderTextActive,
                      ]}
                    >
                      {getReminderSummary(item)}
                    </Text>
                  </View>
                </View>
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
              {DUE_PRESETS.map(preset => {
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
                    <Text style={styles.toggleTitle}>Day-before reminder</Text>
                    <Text style={styles.toggleSub}>
                      Notify 24 hours before due time
                    </Text>
                  </View>
                  <Switch
                    value={draftDayBefore}
                    onValueChange={setDraftDayBefore}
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
                    <Text style={styles.toggleTitle}>Due-time reminder</Text>
                    <Text style={styles.toggleSub}>
                      Notify right at the scheduled time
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
