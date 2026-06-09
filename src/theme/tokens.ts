export const colors = {
  bg: '#ffffff',
  text: '#1c2530',
  textMuted: '#8a93a3',
  primary: '#2f6df6',
  primaryText: '#ffffff',
  surface: '#f3f6fa',
  border: '#e6ebf2',
  danger: '#e0556b',
  success: '#178a5c',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;
export const radii = { sm: 8, md: 12, lg: 18, pill: 999 } as const;
export const typography = {
  title: { fontSize: 22, fontWeight: '800' as const },
  heading: { fontSize: 16, fontWeight: '700' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  caption: { fontSize: 12, fontWeight: '400' as const },
};
