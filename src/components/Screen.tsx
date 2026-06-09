import { SafeAreaView, View, ViewStyle } from 'react-native';

import { colors, spacing } from '@/theme';

export function Screen({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[{ flex: 1, padding: spacing.lg }, style]}>{children}</View>
    </SafeAreaView>
  );
}
