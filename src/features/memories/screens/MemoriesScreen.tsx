import { BottomSheetModal, BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { Plus, Search, Tag, Trash2, X } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ScrollView as GestureScrollView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MEMORY_TYPE_LABELS,
  MemoryRecord,
  MemoryType,
  formatMemoryDateLabel,
  normalizeMemoryTags,
  searchMemoryRecords,
} from '@/domain/types/memory';
import { TarsyBottomSheet, useResponsive } from '@/shared';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  createMemoryWithNotification,
  removeMemory,
} from '@/store/slices/memoriesSlice';
import { colors, spacing, tabularNumsStyle } from '@/theme';
import { styles } from './MemoriesScreen.styles';

const COMPOSER_MEMORY_TYPES: readonly MemoryType[] = [
  'personal_fact',
  'technical_note',
  'decision',
  'learning',
  'idea',
  'project_note',
];

const FILTER_OPTIONS: readonly { key: 'all' | MemoryType; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'personal_fact', label: 'Personal' },
  { key: 'technical_note', label: 'Technical' },
  { key: 'decision', label: 'Decision' },
  { key: 'learning', label: 'Learning' },
  { key: 'idea', label: 'Idea' },
  { key: 'project_note', label: 'Project' },
];

/**
 * Memories vault screen backed by Redux + MMKV with search, category filters, detail view, and creation.
 */
export function MemoriesScreen() {
  const dispatch = useAppDispatch();
  const memories = useAppSelector(state => state.memories.items);
  const insets = useSafeAreaInsets();
  const { normalize, normalizeFont, isTablet } = useResponsive();

  const newMemorySheetRef = useRef<BottomSheetModal>(null);
  const detailSheetRef = useRef<BottomSheetModal>(null);

  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | MemoryType>('all');
  const [selectedMemory, setSelectedMemory] = useState<MemoryRecord | null>(
    null,
  );

  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftType, setDraftType] = useState<MemoryType>('personal_fact');
  const [draftTags, setDraftTags] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const horizontalPadding = isTablet ? normalize(48) : spacing.pageMargin;
  const maxWidth = isTablet ? normalize(680) : undefined;

  const filteredMemories = useMemo(
    () => searchMemoryRecords(memories, query, activeFilter),
    [activeFilter, memories, query],
  );

  const previewTags = useMemo(
    () => normalizeMemoryTags(draftTags.split(',')).slice(0, 6),
    [draftTags],
  );

  const handleOpenComposer = () => {
    setDraftTitle('');
    setDraftContent('');
    setDraftType('personal_fact');
    setDraftTags('');
    setFormError(null);
    newMemorySheetRef.current?.present();
  };

  const handleOpenDetail = (memory: MemoryRecord) => {
    setSelectedMemory(memory);
    detailSheetRef.current?.present();
  };

  const handleSaveMemory = () => {
    const title = draftTitle.trim();
    const content = draftContent.trim();
    if (!title || !content) {
      setFormError('Please provide both a title and note content.');
      return;
    }

    const parsedTags = normalizeMemoryTags(draftTags.split(','));
    dispatch(
      createMemoryWithNotification({
        title,
        content,
        type: draftType,
        tags: parsedTags,
        source: 'user_entered',
      }),
    );
    newMemorySheetRef.current?.dismiss();
  };

  const handleDeleteMemory = (id: string) => {
    dispatch(removeMemory(id));
    if (selectedMemory?.id === id) {
      setSelectedMemory(null);
      detailSheetRef.current?.dismiss();
    }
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
          Memories
        </Text>

        <Pressable
          onPress={handleOpenComposer}
          accessibilityRole="button"
          accessibilityLabel="New Memory"
          style={({ pressed }) => [
            styles.addButton,
            pressed && styles.pressedOpacity,
          ]}
        >
          <Plus size={normalize(16)} color={colors.onPrimary} strokeWidth={2.2} />
          <Text style={styles.addButtonText}>New</Text>
        </Pressable>
      </View>

      {/* Search Bar */}
      <View
        style={[
          styles.searchSection,
          styles.centeredContainer,
          { paddingHorizontal: horizontalPadding, maxWidth },
        ]}
      >
        <View style={styles.searchBox}>
          <Search
            size={normalize(16)}
            color={colors.onSurfaceVariant}
            strokeWidth={1.8}
          />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search memories, tags, or fixes..."
            placeholderTextColor={colors.outlineVariant}
            accessibilityLabel="Search memories"
            style={styles.searchInput}
          />
          {query.length > 0 ? (
            <Pressable
              onPress={() => setQuery('')}
              hitSlop={8}
              accessibilityLabel="Clear search"
            >
              <X
                size={normalize(16)}
                color={colors.onSurfaceVariant}
                strokeWidth={1.8}
              />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Filter Chips */}
      <View
        style={[
          styles.filterRowWrap,
          styles.centeredContainer,
          { maxWidth },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[
            styles.filterScroll,
            { paddingHorizontal: horizontalPadding },
          ]}
        >
          {FILTER_OPTIONS.map(option => {
            const isActive = activeFilter === option.key;
            return (
              <Pressable
                key={option.key}
                onPress={() => setActiveFilter(option.key)}
                style={[
                  styles.filterChip,
                  isActive && styles.filterChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    isActive && styles.filterChipTextActive,
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Telemetry Count Bar */}
      <View
        style={[
          styles.countRow,
          styles.centeredContainer,
          { paddingHorizontal: horizontalPadding, maxWidth },
        ]}
      >
        <Text style={[styles.countText, tabularNumsStyle]}>
          {`${filteredMemories.length} ${
            filteredMemories.length === 1 ? 'MEMORY' : 'MEMORIES'
          }`}
        </Text>
        <Text style={styles.countText}>ON-DEVICE</Text>
      </View>

      {/* Memory Cards */}
      <FlatList
        data={filteredMemories}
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
            <Text style={styles.emptyTitle}>No matching memories</Text>
            <Text style={styles.emptyBody}>
              Try clearing your search filter or tap + New to save a note.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => handleOpenDetail(item)}
            style={({ pressed }) => [
              styles.memoryCard,
              pressed && styles.cardPressed,
            ]}
          >
            <View style={styles.cardHeader}>
              <View style={styles.typeBadge}>
                <Text style={styles.typeBadgeText}>
                  {MEMORY_TYPE_LABELS[item.type]}
                </Text>
              </View>

              <View style={styles.cardHeaderRight}>
                <Text style={[styles.dateText, tabularNumsStyle]}>
                  {formatMemoryDateLabel(item.createdAt)}
                </Text>
                <Pressable
                  onPress={() => handleDeleteMemory(item.id)}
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
            </View>

            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardContent} numberOfLines={3}>
              {item.content}
            </Text>

            <View style={styles.tagsRow}>
              <Tag
                size={normalize(12)}
                color={colors.onSurfaceVariant}
                strokeWidth={1.8}
              />
              {item.tags.map(tag => (
                <View key={tag} style={styles.tagPill}>
                  <Text style={styles.tagText}>{`#${tag}`}</Text>
                </View>
              ))}
            </View>
          </Pressable>
        )}
      />

      {/* Memory Detail Bottom Sheet */}
      <TarsyBottomSheet
        ref={detailSheetRef}
        eyebrow={
          selectedMemory
            ? MEMORY_TYPE_LABELS[selectedMemory.type].toUpperCase()
            : 'MEMORY'
        }
        title={selectedMemory?.title ?? 'Memory'}
        subtitle={
          selectedMemory
            ? `Saved ${formatMemoryDateLabel(selectedMemory.createdAt)}`
            : undefined
        }
        onDismiss={() => setSelectedMemory(null)}
        closeAccessibilityLabel="Close memory details"
      >
        {selectedMemory ? (
          <>
            <ScrollView
              style={styles.detailBodyScroll}
              showsVerticalScrollIndicator
            >
              <Text style={styles.detailBody}>{selectedMemory.content}</Text>
            </ScrollView>

            {selectedMemory.tags.length > 0 ? (
              <View style={styles.tagsRow}>
                <Tag
                  size={normalize(12)}
                  color={colors.onSurfaceVariant}
                  strokeWidth={1.8}
                />
                {selectedMemory.tags.map(tag => (
                  <View key={tag} style={styles.tagPill}>
                    <Text style={styles.tagText}>{`#${tag}`}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            <Pressable
              onPress={() => handleDeleteMemory(selectedMemory.id)}
              accessibilityRole="button"
              accessibilityLabel={`Delete ${selectedMemory.title}`}
              style={({ pressed }) => [
                styles.detailDeleteBtn,
                pressed && styles.pressedOpacity,
              ]}
            >
              <Trash2
                size={normalize(15)}
                color={colors.error}
                strokeWidth={1.8}
              />
              <Text style={styles.detailDeleteText}>Delete Memory</Text>
            </Pressable>
          </>
        ) : null}
      </TarsyBottomSheet>

      {/* New Memory Gorhom Bottom Sheet */}
      <TarsyBottomSheet
        ref={newMemorySheetRef}
        eyebrow="MEMORY VAULT"
        title="New Memory"
        subtitle="Store a note, preference, or key detail locally."
        closeAccessibilityLabel="Cancel new memory"
      >
        <Text style={[styles.fieldLabel, styles.firstFieldLabel]}>Category</Text>
        <GestureScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.typePickerRow}
        >
          {COMPOSER_MEMORY_TYPES.map(key => {
            const active = draftType === key;
            return (
              <Pressable
                key={key}
                onPress={() => setDraftType(key)}
                style={[
                  styles.filterChip,
                  active && styles.filterChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    active && styles.filterChipTextActive,
                  ]}
                >
                  {MEMORY_TYPE_LABELS[key]}
                </Text>
              </Pressable>
            );
          })}
        </GestureScrollView>

        <Text style={styles.fieldLabel}>Title</Text>
        <BottomSheetTextInput
          value={draftTitle}
          onChangeText={text => {
            setDraftTitle(text);
            if (formError) {
              setFormError(null);
            }
          }}
          placeholder="e.g., Apartment Wi-Fi & gate code"
          placeholderTextColor={colors.outlineVariant}
          style={styles.input}
        />

        <Text style={styles.fieldLabel}>Note details</Text>
        <BottomSheetTextInput
          value={draftContent}
          onChangeText={text => {
            setDraftContent(text);
            if (formError) {
              setFormError(null);
            }
          }}
          placeholder="Write all important details to remember..."
          placeholderTextColor={colors.outlineVariant}
          multiline
          numberOfLines={3}
          scrollEnabled
          style={[styles.input, styles.multilineInput]}
        />

        <Text style={styles.fieldLabel}>Tags (comma separated)</Text>
        <BottomSheetTextInput
          value={draftTags}
          onChangeText={setDraftTags}
          placeholder="e.g., home, wifi, routine"
          placeholderTextColor={colors.outlineVariant}
          autoCapitalize="none"
          style={styles.input}
        />

        {previewTags.length > 0 ? (
          <View style={styles.previewTagsRow}>
            {previewTags.map(tag => (
              <View key={tag} style={styles.tagPill}>
                <Text style={styles.tagText}>{`#${tag}`}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {formError ? <Text style={styles.errorText}>{formError}</Text> : null}

        <Pressable
          onPress={handleSaveMemory}
          accessibilityRole="button"
          accessibilityLabel="Save Memory"
          style={({ pressed }) => [
            styles.savePrimaryBtn,
            pressed && styles.pressedOpacity,
          ]}
        >
          <Text style={styles.savePrimaryBtnText}>Save Memory</Text>
        </Pressable>
      </TarsyBottomSheet>
    </View>
  );
}
