import { Pressable, ViewStyle } from 'react-native';

import { Text } from './Text';

import { colors, radii, spacing } from '@/theme';

export type ButtonProps = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  style?: ViewStyle;
};

export function Button({ title, onPress, disabled, style }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        {
          backgroundColor: colors.primary,
          borderRadius: radii.md,
          paddingVertical: spacing.md,
          paddingHorizontal: spacing.lg,
          opacity: disabled ? 0.5 : 1,
          alignItems: 'center',
        },
        style,
      ]}
    >
      <Text variant="heading" style={{ color: colors.primaryText }}>
        {title}
      </Text>
    </Pressable>
  );
}
