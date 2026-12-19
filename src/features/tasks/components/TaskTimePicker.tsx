import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import { Bell, Calendar, ChevronDown, Clock } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import {
  REMINDER_OFFSET_DAY_BEFORE,
  REMINDER_OFFSET_TWO_HOURS_BEFORE,
  formatTaskDueLabel,
  resolveAdaptiveReminderOffsets,
  resolveDuePresetIso,
} from '@/domain/types/task';
import {
  normalize,
  normalizeVertical,
  responsiveText,
  useResponsive,
} from '@/shared/utils/responsive';
import {
  borders,
  colors,
  fontFamilies,
  radius,
  spacing,
  tabularNumsStyle,
  typography,
} from '@/theme';

interface TaskTimePickerProps {
  hasDueDate: boolean;
  onToggleDueDate: (enabled: boolean) => void;
  dueDate: Date;
  hasPickedDate: boolean;
  hasPickedTime: boolean;
  onChangeDueDate: (next: Date, picked: { date?: boolean; time?: boolean }) => void;
  includeDueTime: boolean;
}

const QUICK_SHORTCUTS = [
  { label: 'In 30m', kind: 'relative', minutes: 30 },
  { label: 'In 1h', kind: 'preset', preset: 'In 1 hour' },
  { label: 'Today 7 PM', kind: 'preset', preset: 'Today, 7:00 PM' },
  { label: 'Tomorrow 9 AM', kind: 'preset', preset: 'Tomorrow, 9:00 AM' },
  { label: 'Tomorrow 7 PM', kind: 'preset', preset: 'Tomorrow, 7:00 PM' },
] as const;

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

function formatDateButtonLabel(date: Date, now: Date): string {
  const startToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const startTarget = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).getTime();
  const dayDiff = Math.round((startTarget - startToday) / 86_400_000);
  const datePart = `${MONTHS_SHORT[date.getMonth()]} ${date.getDate()}`;
  if (dayDiff === 0) {
    return `Today · ${datePart}`;
  }
  if (dayDiff === 1) {
    return `Tomorrow · ${datePart}`;
  }
  return datePart;
}

function formatTimeButtonLabel(date: Date): string {
  const hours24 = date.getHours();
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 || 12;
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours12}:${minutes} ${period}`;
}

function mergeDatePart(base: Date, pickedDate: Date): Date {
  const next = new Date(base.getTime());
  next.setFullYear(
    pickedDate.getFullYear(),
    pickedDate.getMonth(),
    pickedDate.getDate(),
  );
  next.setSeconds(0, 0);
  return next;
}

function mergeTimePart(base: Date, pickedTime: Date): Date {
  const next = new Date(base.getTime());
  next.setHours(pickedTime.getHours(), pickedTime.getMinutes(), 0, 0);
  return next;
}

function describeReminderPlan(
  dueDate: Date,
  now: Date,
  includeDueTime: boolean,
): string {
  const offsets = resolveAdaptiveReminderOffsets(
    dueDate.toISOString(),
    now,
    includeDueTime,
  );
  if (offsets.includes(REMINDER_OFFSET_DAY_BEFORE)) {
    return includeDueTime
      ? '24h, 1h before & due time'
      : '24 hr & 1 hr before';
  }
  if (offsets.includes(REMINDER_OFFSET_TWO_HOURS_BEFORE)) {
    return includeDueTime
      ? '2h, 10m before & due time'
      : '2 hr & 10 min before';
  }
  return 'At exact due time';
}

/**
 * Compact Date & Time selector opening native OS DateTimePicker dialogs so the Bottom Sheet stays non-scrollable.
 */
export function TaskTimePicker({
  hasDueDate,
  onToggleDueDate,
  dueDate,
  hasPickedDate,
  hasPickedTime,
  onChangeDueDate,
  includeDueTime,
}: TaskTimePickerProps) {
  const { normalize: n } = useResponsive();
  const [iosPickerMode, setIosPickerMode] = useState<'date' | 'time' | null>(
    null,
  );

  const now = new Date();
  const hasFullSelection = hasPickedDate && hasPickedTime;
  const isPastTime =
    hasDueDate && hasFullSelection && dueDate.getTime() <= now.getTime();
  const formattedDue = formatTaskDueLabel(dueDate.toISOString(), now);

  const openPicker = (mode: 'date' | 'time') => {
    if (Platform.OS === 'android') {
      const startOfToday = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
      );
      DateTimePickerAndroid.open({
        value: dueDate,
        mode,
        is24Hour: false,
        ...(mode === 'date' ? { minimumDate: startOfToday } : {}),
        onValueChange: (_event, selected) => {
          onChangeDueDate(
            mode === 'date'
              ? mergeDatePart(dueDate, selected)
              : mergeTimePart(dueDate, selected),
            mode === 'date' ? { date: true } : { time: true },
          );
        },
      });
      return;
    }

    setIosPickerMode(prev => (prev === mode ? null : mode));
  };

  return (
    <View style={styles.container}>
      <View style={styles.topHeader}>
        <Text style={styles.sectionTitle}>Due date &amp; time</Text>

        <View style={styles.modeSwitch}>
          <Pressable
            onPress={() => onToggleDueDate(true)}
            accessibilityRole="button"
            accessibilityLabel="Schedule due time"
            style={[styles.modePill, hasDueDate && styles.modePillActive]}
          >
            <Text
              style={[
                styles.modePillText,
                hasDueDate && styles.modePillTextActive,
              ]}
            >
              Scheduled
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setIosPickerMode(null);
              onToggleDueDate(false);
            }}
            accessibilityRole="button"
            accessibilityLabel="No due date"
            style={[styles.modePill, !hasDueDate && styles.modePillActive]}
          >
            <Text
              style={[
                styles.modePillText,
                !hasDueDate && styles.modePillTextActive,
              ]}
            >
              No due date
            </Text>
          </Pressable>
        </View>
      </View>

      {hasDueDate ? (
        <>
          {/* Compact Native Date & Time Picker Buttons */}
          <View style={styles.pickersRow}>
            <Pressable
              onPress={() => openPicker('date')}
              accessibilityRole="button"
              accessibilityLabel="Select due date"
              style={({ pressed }) => [
                styles.pickerButton,
                pressed && styles.pressed,
              ]}
            >
              <Calendar
                size={n(15)}
                color={colors.secondary}
                strokeWidth={1.9}
              />
              <Text
                style={[
                  styles.pickerButtonText,
                  tabularNumsStyle,
                  !hasPickedDate && styles.pickerPlaceholderText,
                ]}
                numberOfLines={1}
              >
                {hasPickedDate
                  ? formatDateButtonLabel(dueDate, now)
                  : 'Select date'}
              </Text>
              <ChevronDown
                size={n(14)}
                color={colors.onSurfaceVariant}
                strokeWidth={2}
              />
            </Pressable>

            <Pressable
              onPress={() => openPicker('time')}
              accessibilityRole="button"
              accessibilityLabel="Select due time"
              style={({ pressed }) => [
                styles.pickerButton,
                styles.timePickerButton,
                pressed && styles.pressed,
              ]}
            >
              <Clock
                size={n(15)}
                color={colors.secondary}
                strokeWidth={1.9}
              />
              <Text
                style={[
                  styles.pickerButtonText,
                  tabularNumsStyle,
                  !hasPickedTime && styles.pickerPlaceholderText,
                ]}
                numberOfLines={1}
              >
                {hasPickedTime ? formatTimeButtonLabel(dueDate) : 'Select time'}
              </Text>
              <ChevronDown
                size={n(14)}
                color={colors.onSurfaceVariant}
                strokeWidth={2}
              />
            </Pressable>
          </View>

          {/* Quick Shortcuts */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {QUICK_SHORTCUTS.map(item => (
              <Pressable
                key={item.label}
                onPress={() => {
                  if (item.kind === 'relative') {
                    const target = new Date(
                      Date.now() + item.minutes * 60_000,
                    );
                    target.setSeconds(0, 0);
                    onChangeDueDate(target, { date: true, time: true });
                  } else {
                    const iso = resolveDuePresetIso(item.preset, new Date());
                    if (iso) {
                      onChangeDueDate(new Date(iso), { date: true, time: true });
                    }
                  }
                }}
                style={({ pressed }) => [
                  styles.chip,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.chipText}>{item.label}</Text>
              </Pressable>
            ))}
          </ScrollView>

          {Platform.OS === 'ios' && iosPickerMode ? (
            <View style={styles.iosPickerWrap}>
              <DateTimePicker
                value={dueDate}
                mode={iosPickerMode}
                display="spinner"
                minimumDate={iosPickerMode === 'date' ? now : undefined}
                onValueChange={(_event, selected) => {
                  onChangeDueDate(
                    iosPickerMode === 'date'
                      ? mergeDatePart(dueDate, selected)
                      : mergeTimePart(dueDate, selected),
                    iosPickerMode === 'date' ? { date: true } : { time: true },
                  );
                }}
              />
            </View>
          ) : null}

          {/* 1-Line Schedule & Reminder Telemetry */}
          <View
            style={[
              styles.summaryPill,
              isPastTime && styles.summaryPillWarning,
            ]}
          >
            <Bell
              size={n(13)}
              color={isPastTime ? colors.error : colors.onSecondaryContainer}
              strokeWidth={1.9}
            />
            <Text
              style={[
                styles.summaryText,
                tabularNumsStyle,
                isPastTime && styles.summaryTextWarning,
              ]}
              numberOfLines={1}
            >
              {!hasFullSelection
                ? 'Choose a date and time to schedule reminders'
                : isPastTime
                  ? `${formattedDue} is in the past — pick a later time`
                  : `${formattedDue} · Alerts: ${describeReminderPlan(
                      dueDate,
                      now,
                      includeDueTime,
                    )}`}
            </Text>
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: normalizeVertical(spacing.gutterSm + 4),
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: normalize(spacing.gutterSm),
    marginBottom: normalizeVertical(spacing.gutterSm),
  },
  sectionTitle: {
    ...responsiveText(typography.labelLg),
    fontFamily: fontFamilies.sansSemiBold,
    color: colors.onBackground,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceContainer,
    borderRadius: radius.full,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    padding: normalize(2),
  },
  modePill: {
    paddingHorizontal: normalize(10),
    paddingVertical: normalizeVertical(3),
    borderRadius: radius.full,
  },
  modePillActive: {
    backgroundColor: colors.primary,
  },
  modePillText: {
    ...responsiveText(typography.labelSm),
    color: colors.onSurfaceVariant,
  },
  modePillTextActive: {
    color: colors.onPrimary,
  },
  pickersRow: {
    flexDirection: 'row',
    gap: normalize(spacing.gutterSm),
  },
  pickerButton: {
    flex: 1.15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(7),
    backgroundColor: colors.surfaceContainer,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: normalize(radius.default),
    paddingHorizontal: normalize(spacing.gutterSm + 4),
    paddingVertical: normalizeVertical(10),
  },
  timePickerButton: {
    flex: 0.95,
  },
  pickerButtonText: {
    ...responsiveText(typography.titleMd),
    fontSize: 14,
    lineHeight: 18,
    color: colors.onBackground,
    flex: 1,
  },
  pickerPlaceholderText: {
    color: colors.onSurfaceVariant,
    fontFamily: fontFamilies.sansRegular,
  },
  chipsRow: {
    gap: normalize(6),
    paddingTop: normalizeVertical(spacing.gutterSm),
  },
  chip: {
    paddingHorizontal: normalize(10),
    paddingVertical: normalizeVertical(5),
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainer,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
  },
  chipText: {
    ...responsiveText(typography.labelSm),
    color: colors.onSurfaceVariant,
  },
  iosPickerWrap: {
    marginTop: normalizeVertical(spacing.gutterSm),
    backgroundColor: colors.surfaceContainer,
    borderRadius: normalize(radius.md),
    overflow: 'hidden',
  },
  summaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(7),
    backgroundColor: colors.secondaryContainer,
    borderRadius: normalize(radius.default),
    paddingHorizontal: normalize(spacing.gutterSm + 4),
    paddingVertical: normalizeVertical(7),
    marginTop: normalizeVertical(spacing.gutterSm),
  },
  summaryPillWarning: {
    backgroundColor: colors.surfaceContainerHigh,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.error,
  },
  summaryText: {
    ...responsiveText(typography.labelSm),
    color: colors.onSecondaryContainer,
    flex: 1,
  },
  summaryTextWarning: {
    color: colors.error,
  },
  pressed: {
    opacity: 0.72,
  },
});
