/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import "@/src/global.css";

import { Platform } from "react-native";

export const Colors = {
  light: {
    text: "#000000",
    background: "#ffffff",
    backgroundElement: "#F0F0F3",
    backgroundSelected: "#E0E1E6",
    textSecondary: "#60646C",
  },
  dark: {
    text: "#ffffff",
    background: "#000000",
    backgroundElement: "#212225",
    backgroundSelected: "#2E3135",
    textSecondary: "#B0B4BA",
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: "GoogleSans_400Regular",
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: "ui-serif",
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: "ui-rounded",
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: "ui-monospace",
  },
  default: {
    sans: "GoogleSans_400Regular",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "var(--font-display)",
    serif: "var(--font-serif)",
    rounded: "var(--font-rounded)",
    mono: "var(--font-mono)",
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

/**
 * FitSync "bold athletic" palette. Pure black keeps OLED screens cheap to
 * light; lime is the single energy colour, used for action and progress.
 */
export const C = {
  bg: "#000000",
  panel: "#111311",
  elevated: "#1B1E1B",
  border: "#2A2E29",
  brand: "#C5F460",
  /** Darker lime for gradients and pressed states. */
  brandDeep: "#8CC32E",
  /** Text that sits on a lime surface. */
  brandInk: "#0B1400",
  ink: "#FFFFFF",
  muted: "#A3A3A3",
  subtle: "#6E736C",
  amber: "#FFC83D",
  teal: "#5EEAD4",
  violet: "#8C9BFF",
  coral: "#FF7A59",
  danger: "#FF5A5F",
} as const;

/**
 * Font families. Google Sans carries the interface; Barlow Condensed is the
 * athletic display face for headlines, big numbers and labels.
 */
export const F = {
  regular: "GoogleSans_400Regular",
  medium: "GoogleSans_500Medium",
  semibold: "GoogleSans_600SemiBold",
  bold: "GoogleSans_700Bold",
  display: "BarlowCondensed_700Bold",
  displayHeavy: "BarlowCondensed_800ExtraBold",
  displayItalic: "BarlowCondensed_800ExtraBold_Italic",
  displayBlack: "BarlowCondensed_900Black_Italic",
} as const;

/** Shared motion timings so every screen moves with the same rhythm. */
export const Motion = {
  quick: 160,
  base: 280,
  slow: 520,
  stagger: 60,
} as const;
