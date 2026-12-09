import { expect, test } from '@jest/globals';
import { themes } from '../src/theme';

test.each(['light', 'dark'] as const)('%s navigation and Paper use matching surfaces and text', mode => {
  const { navigation, paper } = themes[mode];
  expect(paper.dark).toBe(mode === 'dark');
  expect(navigation.dark).toBe(paper.dark);
  expect(navigation.colors.background).toBe(paper.colors.background);
  expect(navigation.colors.card).toBe(paper.colors.surface);
  expect(navigation.colors.text).toBe(paper.colors.onSurface);
  expect(navigation.colors.primary).toBe(paper.colors.primary);
});
