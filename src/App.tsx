import { NavigationContainer } from '@react-navigation/native';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { initAnalytics, track } from '@/lib/analytics';
import { initSentry } from '@/lib/sentry';
import { RootTabs } from '@/navigation/RootTabs';

export default function App() {
  useEffect(() => {
    initSentry();
    initAnalytics();
    track('app_opened');
  }, []);
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <RootTabs />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
