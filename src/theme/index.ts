import { DarkTheme, DefaultTheme } from 'expo-router';
import { MD3DarkTheme, MD3LightTheme } from 'react-native-paper';

export const layout = {
  grid: 8,
  gutter: 16,
  radius: { medium: 12, large: 16 },
  minTouchTarget: 48,
} as const;

const light = {
  primary: '#166534', accent: '#22C55E', text: '#0F172A', secondaryText: '#64748B',
  background: '#F8FAFC', surface: '#FFFFFF', border: '#E1E8ED',
  error: '#DC2626', warning: '#F59E0B',
};

const dark = {
  primary: '#9CE9AC', accent: '#4ADE80', text: '#F1F5F9', secondaryText: '#BAC7D3',
  background: '#101820', surface: '#19242E', border: '#344452',
  error: '#FCA5A5', warning: '#FFD477',
};

function createTheme(tokens: typeof light, isDark: boolean) {
  const paper = isDark ? MD3DarkTheme : MD3LightTheme;
  const navigation = isDark ? DarkTheme : DefaultTheme;
  return {
    tokens,
    paper: {
      ...paper,
      colors: {
        ...paper.colors,
        primary: tokens.primary, onPrimary: isDark ? dark.background : light.surface,
        secondary: tokens.accent, onSecondary: light.text,
        background: tokens.background, onBackground: tokens.text,
        surface: tokens.surface, onSurface: tokens.text, onSurfaceVariant: tokens.secondaryText,
        error: tokens.error, onError: isDark ? dark.background : light.surface,
      },
    },
    navigation: {
      ...navigation,
      colors: {
        ...navigation.colors, primary: tokens.primary, background: tokens.background,
        card: tokens.surface, text: tokens.text, border: tokens.border, notification: tokens.error,
      },
    },
  };
}

export const themes = { light: createTheme(light, false), dark: createTheme(dark, true) };
