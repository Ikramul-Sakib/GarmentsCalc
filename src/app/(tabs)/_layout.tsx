import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Tabs } from 'expo-router/js-tabs';
import { useTheme } from 'react-native-paper';

import { usePreferences } from '@/localization/preferences';

const tabs = [
  { name: 'index', title: 'home', icon: 'home-outline' },
  { name: 'calculators', title: 'calculators', icon: 'calculator' },
  { name: 'history', title: 'history', icon: 'history' },
  { name: 'favorites', title: 'favorites', icon: 'star-outline' },
  { name: 'settings', title: 'settings', icon: 'cog-outline' },
] as const;

export default function TabLayout() {
  const {labels}=usePreferences();
  const { colors } = useTheme();
  return (
    <Tabs screenOptions={{
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.onSurfaceVariant,
      tabBarLabelPosition: 'below-icon',
    }}>
      {tabs.map(({ name, title, icon }) => (
        <Tabs.Screen key={name} name={name} options={{
          title:labels[title],
          tabBarIcon: ({ focused, size }) => (
            <MaterialCommunityIcons name={icon} size={size}
              color={focused ? colors.primary : colors.onSurfaceVariant} />
          ),
        }} />
      ))}
    </Tabs>
  );
}
