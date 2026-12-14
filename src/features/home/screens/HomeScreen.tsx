import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import { ArrowRight, Bell, BookOpen, Mic, Sparkles } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MainTabParamList } from '@/app/navigation/MainNavigator';
import { getTimeOfDayGreeting } from '@/domain/types/user';
import { useResponsive } from '@/shared';
import { useAppSelector } from '@/store/hooks';
import { colors, spacing, tabularNumsStyle } from '@/theme';
import { styles } from './HomeScreen.styles';

type HomeNavProp = BottomTabNavigationProp<MainTabParamList, 'Home'>;

/**
 * Clean editorial TARSY Home workspace greeting the user by name with quick capture and overview cards.
 */
export function HomeScreen() {
  const navigation = useNavigation<HomeNavProp>();
  const userName = useAppSelector(state => state.user.userName);
  const insets = useSafeAreaInsets();
  const { normalizeFont, isTablet, normalize } = useResponsive();

  const greetingPrefix = getTimeOfDayGreeting();
  const displayName = userName || 'Engineer';

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: insets.top,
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
            paddingBottom: insets.bottom + normalize(84),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Personalized Instrument Serif greeting */}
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
          <Text style={styles.greetingName}>{`${displayName}.`}</Text>
        </Text>

        <Text style={styles.subtitle}>
          Your private second brain is ready on this device.
        </Text>

        {/* Quick Ask & Voice Capture Entry */}
        <View style={styles.quickAskCard}>
          <Pressable
            onPress={() => navigation.navigate('Assistant')}
            accessibilityRole="button"
            accessibilityLabel="Ask or capture a thought"
            style={styles.quickAskPromptButton}
          >
            <Sparkles
              size={normalize(18)}
              color={colors.secondary}
              strokeWidth={1.8}
            />
            <Text style={styles.quickAskPlaceholder} numberOfLines={1}>
              Ask TARSY or capture a thought...
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              navigation.navigate('Assistant', { startVoice: true })
            }
            accessibilityRole="button"
            accessibilityLabel="Start voice capture"
            style={({ pressed }) => [
              styles.quickMicButton,
              { width: normalize(40), height: normalize(40) },
              pressed && styles.pressedOpacity,
            ]}
          >
            <Mic size={normalize(18)} color={colors.onPrimary} strokeWidth={2} />
          </Pressable>
        </View>

        {/* Overview metrics */}
        <View style={styles.metricsRow}>
          <Pressable
            onPress={() => navigation.navigate('Memories')}
            style={({ pressed }) => [
              styles.metricCard,
              pressed && styles.pressedOpacity,
            ]}
          >
            <Text style={[styles.metricValue, tabularNumsStyle]}>0</Text>
            <Text style={styles.metricLabel}>Memories</Text>
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('Tasks')}
            style={({ pressed }) => [
              styles.metricCard,
              pressed && styles.pressedOpacity,
            ]}
          >
            <Text style={[styles.metricValue, tabularNumsStyle]}>0</Text>
            <Text style={styles.metricLabel}>Pending Tasks</Text>
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('Tasks')}
            style={({ pressed }) => [
              styles.metricCard,
              pressed && styles.pressedOpacity,
            ]}
          >
            <Text style={[styles.metricValue, tabularNumsStyle]}>0</Text>
            <Text style={styles.metricLabel}>Reminders</Text>
          </Pressable>
        </View>

        {/* Section: Today's Focus */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today&apos;s Focus</Text>
          <Pressable
            onPress={() => navigation.navigate('Tasks')}
            hitSlop={8}
            style={styles.sectionLink}
          >
            <Text style={styles.sectionLinkText}>View Tasks</Text>
            <ArrowRight
              size={normalize(14)}
              color={colors.secondary}
              strokeWidth={2}
            />
          </Pressable>
        </View>

        <View style={styles.featureCard}>
          <View style={styles.featureIconWrap}>
            <Bell
              size={normalize(18)}
              color={colors.secondary}
              strokeWidth={1.8}
            />
          </View>
          <View style={styles.featureCopy}>
            <Text style={styles.featureTitle}>No reminders due today</Text>
            <Text style={styles.featureBody}>
              Ask TARSY to schedule a reminder, or add one manually from Tasks.
            </Text>
          </View>
        </View>

        {/* Section: Memory Vault */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Knowledge</Text>
          <Pressable
            onPress={() => navigation.navigate('Memories')}
            hitSlop={8}
            style={styles.sectionLink}
          >
            <Text style={styles.sectionLinkText}>Open Vault</Text>
            <ArrowRight
              size={normalize(14)}
              color={colors.secondary}
              strokeWidth={2}
            />
          </Pressable>
        </View>

        <View style={styles.featureCard}>
          <View style={styles.featureIconWrap}>
            <BookOpen
              size={normalize(18)}
              color={colors.primary}
              strokeWidth={1.8}
            />
          </View>
          <View style={styles.featureCopy}>
            <Text style={styles.featureTitle}>
              Ready to save your first note
            </Text>
            <Text style={styles.featureBody}>
              Capture technical fixes, decisions, and ideas—all stored locally
              on this device.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
