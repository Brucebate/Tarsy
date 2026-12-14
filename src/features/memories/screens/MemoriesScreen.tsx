import { Plus, Search, Tag, Trash2, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '@/shared';
import { colors, spacing, tabularNumsStyle } from '@/theme';
import { styles } from './MemoriesScreen.styles';

type MemoryType =
  | 'technical_note'
  | 'decision'
  | 'learning'
  | 'idea'
  | 'personal_fact'
  | 'project_note';

interface MemoryItem {
  id: string;
  title: string;
  content: string;
  type: MemoryType;
  tags: string[];
  createdAtLabel: string;
}

const MEMORY_TYPE_LABELS: Record<MemoryType, string> = {
  technical_note: 'Technical',
  decision: 'Decision',
  learning: 'Learning',
  idea: 'Idea',
  personal_fact: 'Personal',
  project_note: 'Project',
};

const FILTER_OPTIONS: readonly { key: 'all' | MemoryType; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'technical_note', label: 'Technical' },
  { key: 'decision', label: 'Decision' },
  { key: 'learning', label: 'Learning' },
  { key: 'idea', label: 'Idea' },
  { key: 'project_note', label: 'Project' },
];

const INITIAL_MEMORIES: MemoryItem[] = [
  {
    id: 'mem-1',
    title: 'Android MMKV Nitro Autolinking Fix',
    content:
      'Add react-native-nitro-modules as a direct dependency in package.json so Gradle autolinking includes :react-native-nitro-modules for react-native-mmkv.',
    type: 'technical_note',
    tags: ['android', 'mmkv', 'gradle'],
    createdAtLabel: 'Dec 13, 2026',
  },
  {
    id: 'mem-2',
    title: 'Redux Toolkit + Repository Pattern',
    content:
      'Use Redux Toolkit for reactive UI/session state while keeping MMKV persistence behind SettingsRepository and domain interfaces for backend migration.',
    type: 'decision',
    tags: ['architecture', 'redux', 'mmkv'],
    createdAtLabel: 'Dec 12, 2026',
  },
  {
    id: 'mem-3',
    title: 'JavaScript Closures & Lexical Scope',
    content:
      'A closure captures variables from its lexical environment by reference, preserving state across function invocations even after the outer scope returns.',
    type: 'learning',
    tags: ['javascript', 'fundamentals'],
    createdAtLabel: 'Dec 11, 2026',
  },
];

/**
 * Memories vault screen with search, category filters, detail view, and manual creation.
 */
export function MemoriesScreen() {
  const insets = useSafeAreaInsets();
  const { normalize, normalizeFont, isTablet } = useResponsive();

  const [memories, setMemories] = useState<MemoryItem[]>(INITIAL_MEMORIES);
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | MemoryType>('all');
  const [selectedMemory, setSelectedMemory] = useState<MemoryItem | null>(null);

  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftType, setDraftType] = useState<MemoryType>('technical_note');
  const [draftTags, setDraftTags] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const horizontalPadding = isTablet ? normalize(48) : spacing.pageMargin;
  const maxWidth = isTablet ? normalize(680) : undefined;

  const filteredMemories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return memories.filter(item => {
      const matchesFilter =
        activeFilter === 'all' || item.type === activeFilter;
      if (!matchesFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        item.tags.some(t => t.toLowerCase().includes(q))
      );
    });
  }, [activeFilter, memories, query]);

  const handleOpenComposer = () => {
    setDraftTitle('');
    setDraftContent('');
    setDraftType('technical_note');
    setDraftTags('');
    setFormError(null);
    setIsComposerOpen(true);
  };

  const handleSaveMemory = () => {
    const title = draftTitle.trim();
    const content = draftContent.trim();
    if (!title || !content) {
      setFormError('Please provide both a title and note content.');
      return;
    }

    const parsedTags = draftTags
      .split(',')
      .map(tag => tag.trim().replace(/^#/, '').toLowerCase())
      .filter(Boolean);

    const newItem: MemoryItem = {
      id: `mem-${Date.now()}`,
      title,
      content,
      type: draftType,
      tags: parsedTags.length > 0 ? parsedTags : ['note'],
      createdAtLabel: 'Just now',
    };

    setMemories(prev => [newItem, ...prev]);
    setIsComposerOpen(false);
  };

  const handleDeleteMemory = (id: string) => {
    setMemories(prev => prev.filter(item => item.id !== id));
    if (selectedMemory?.id === id) {
      setSelectedMemory(null);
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
            onPress={() => setSelectedMemory(item)}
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
                  {item.createdAtLabel}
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
            <Text style={styles.cardContent} numberOfLines={2}>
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

      {/* Detail Modal */}
      <Modal
        visible={selectedMemory !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedMemory(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            {selectedMemory ? (
              <>
                <View style={styles.modalHeader}>
                  <View style={styles.typeBadge}>
                    <Text style={styles.typeBadgeText}>
                      {MEMORY_TYPE_LABELS[selectedMemory.type]}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => setSelectedMemory(null)}
                    hitSlop={10}
                    accessibilityLabel="Close memory details"
                  >
                    <X
                      size={normalize(20)}
                      color={colors.onBackground}
                      strokeWidth={1.9}
                    />
                  </Pressable>
                </View>

                <Text style={styles.modalTitle}>{selectedMemory.title}</Text>
                <Text style={[styles.modalMeta, tabularNumsStyle]}>
                  {`Saved ${selectedMemory.createdAtLabel}`}
                </Text>
                <Text style={styles.modalBody}>{selectedMemory.content}</Text>

                <View style={styles.tagsRow}>
                  {selectedMemory.tags.map(tag => (
                    <View key={tag} style={styles.tagPill}>
                      <Text style={styles.tagText}>{`#${tag}`}</Text>
                    </View>
                  ))}
                </View>
              </>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* New Memory Modal */}
      <Modal
        visible={isComposerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsComposerOpen(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior="padding"
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Memory</Text>
              <Pressable
                onPress={() => setIsComposerOpen(false)}
                hitSlop={10}
                accessibilityLabel="Cancel new memory"
              >
                <X
                  size={normalize(20)}
                  color={colors.onBackground}
                  strokeWidth={1.9}
                />
              </Pressable>
            </View>

            <Text style={styles.fieldLabel}>Title</Text>
            <TextInput
              value={draftTitle}
              onChangeText={text => {
                setDraftTitle(text);
                if (formError) {
                  setFormError(null);
                }
              }}
              placeholder="e.g., Fix Gradle autolinking error"
              placeholderTextColor={colors.outlineVariant}
              style={styles.input}
            />

            <Text style={styles.fieldLabel}>Type</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.typePickerRow}
            >
              {(Object.keys(MEMORY_TYPE_LABELS) as MemoryType[]).map(key => {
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
            </ScrollView>

            <Text style={styles.fieldLabel}>Note</Text>
            <TextInput
              value={draftContent}
              onChangeText={text => {
                setDraftContent(text);
                if (formError) {
                  setFormError(null);
                }
              }}
              placeholder="Write the solution, decision, or insight..."
              placeholderTextColor={colors.outlineVariant}
              multiline
              style={[styles.input, styles.multilineInput]}
            />

            <Text style={styles.fieldLabel}>Tags (comma separated)</Text>
            <TextInput
              value={draftTags}
              onChangeText={setDraftTags}
              placeholder="e.g., android, gradle, mmkv"
              placeholderTextColor={colors.outlineVariant}
              autoCapitalize="none"
              style={styles.input}
            />

            {formError ? (
              <Text style={styles.errorText}>{formError}</Text>
            ) : null}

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
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
