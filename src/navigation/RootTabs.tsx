import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { EatScreen } from '@/screens/EatScreen';
import { HomeScreen } from '@/screens/HomeScreen';
import { PartnersScreen } from '@/screens/PartnersScreen';
import { ProfileScreen } from '@/screens/ProfileScreen';
import { TrainScreen } from '@/screens/TrainScreen';
import { colors } from '@/theme';

const Tab = createBottomTabNavigator();

export function RootTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.primary }}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Partners" component={PartnersScreen} />
      <Tab.Screen name="Train" component={TrainScreen} />
      <Tab.Screen name="Eat" component={EatScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
