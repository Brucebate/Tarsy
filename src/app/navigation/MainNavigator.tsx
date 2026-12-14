import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ComponentProps } from 'react';
import { FloatingTabBar } from '@/app/components/FloatingTabBar';
import { AssistantScreen } from '@/features/chat/screens/AssistantScreen';
import { HomeScreen } from '@/features/home/screens/HomeScreen';
import { MemoriesScreen } from '@/features/memories/screens/MemoriesScreen';
import { SettingsScreen } from '@/features/settings/screens/SettingsScreen';
import { TasksScreen } from '@/features/tasks/screens/TasksScreen';

export type MainTabParamList = {
  Home: undefined;
  Memories: undefined;
  Assistant: { startVoice?: boolean } | undefined;
  Tasks: undefined;
  Settings: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

const renderTabBar = (props: ComponentProps<typeof FloatingTabBar>) => (
  <FloatingTabBar {...props} />
);

/**
 * Primary 5-tab shell with Home, Memories, raised center Assistant Mic, Tasks, and Settings.
 */
export function MainNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="Home"
      tabBar={renderTabBar}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Memories" component={MemoriesScreen} />
      <Tab.Screen name="Assistant" component={AssistantScreen} />
      <Tab.Screen name="Tasks" component={TasksScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}
