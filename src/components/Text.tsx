import { Text as RNText, TextProps as RNTextProps } from 'react-native';

import { colors, typography } from '@/theme';

type Variant = keyof typeof typography;

export type TextProps = RNTextProps & { variant?: Variant; muted?: boolean };

export function Text({ variant = 'body', muted, style, ...rest }: TextProps) {
  return (
    <RNText
      style={[typography[variant], { color: muted ? colors.textMuted : colors.text }, style]}
      {...rest}
    />
  );
}
