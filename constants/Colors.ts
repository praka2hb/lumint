/**
 * Creator Platform Colors - Using Zinc and White color scheme
 * Focused on clean, modern design for optimal user experience
 */

const tintColorLight = '#18181b'; // Zinc-900
const tintColorDark = '#ffffff'; // White

export const Colors = {
  light: {
    text: '#18181b', // Zinc-900
    background: '#ffffff', // White
    tint: tintColorLight,
    icon: '#71717a', // Zinc-500
    tabIconDefault: '#a1a1aa', // Zinc-400
    tabIconSelected: tintColorLight,
    // Additional creator platform colors
    cardBackground: '#fafafa', // Zinc-50
    border: '#e4e4e7', // Zinc-200
    accent: '#6366f1', // Indigo-500 for live indicators
  },
  dark: {
    text: '#fafafa', // Zinc-50
    background: '#09090b', // Zinc-950
    tint: tintColorDark,
    icon: '#71717a', // Zinc-500
    tabIconDefault: '#52525b', // Zinc-600
    tabIconSelected: tintColorDark,
    // Additional creator platform colors
    cardBackground: '#18181b', // Zinc-900
    border: '#27272a', // Zinc-800
    accent: '#6366f1', // Indigo-500 for live indicators
  },
};
