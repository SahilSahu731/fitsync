import React from "react";
import { ActivityIndicator, Text, View, type TextProps } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { MotionPressable as Pressable } from "./motion";
import { C } from "@/src/constants/theme";

type TxtProps = TextProps & {
  weight?: "regular" | "medium" | "semibold" | "bold" | "extra";
  className?: string;
};
const fonts = {
  regular: "font-sans",
  medium: "font-sans-medium",
  semibold: "font-sans-semibold",
  bold: "font-sans-bold",
  extra: "font-sans-bold",
};
export function Txt({ weight = "regular", className = "", ...props }: TxtProps) {
  const hasColor =
    /\btext-(?:ink|bg|brand|muted|subtle|amber|teal|violet|coral|danger|white|black|\[#)/.test(
      className,
    );
  // A display face passed in className replaces the body weight instead of competing with it.
  const hasFont = /\bfont-(?:display|sans)/.test(className);
  return (
    <Text
      {...props}
      className={`${hasFont ? "" : fonts[weight]} ${hasColor ? "" : "text-ink"} ${className}`}
    />
  );
}

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <View className={`overflow-hidden rounded-card bg-panel p-6 ${className}`}>{children}</View>
  );
}

export function Pill({
  label,
  active = false,
  onPress,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      className={`min-h-11 items-center justify-center rounded-full px-5 py-3 ${active ? "bg-ink" : "bg-panel"}`}
    >
      <Txt weight="medium" className={`text-xs ${active ? "text-bg" : "text-muted"}`}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function PrimaryButton({
  title,
  onPress,
  loading = false,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  dark?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      className={`min-h-14 flex-row items-center justify-center rounded-full px-6 py-4 ${disabled && !loading ? "bg-elevated" : "bg-brand active:bg-brand-deep"}`}
    >
      {loading ? (
        <ActivityIndicator color={C.brandInk} />
      ) : (
        <Txt weight="bold" className={`text-sm ${disabled ? "text-muted" : "text-brand-ink"}`}>
          {title}
        </Txt>
      )}
    </Pressable>
  );
}

export function SectionHeading({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View className="mb-4 flex-row items-center justify-between gap-4">
      <Txt
        accessibilityRole="header"
        className="flex-1 font-display-heavy text-2xl uppercase tracking-[0.2px]"
      >
        {title}
      </Txt>
      {action && (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          className="min-h-11 flex-row items-center justify-center gap-1"
        >
          <Txt weight="medium" className="text-xs text-muted">
            {action}
          </Txt>
          <MaterialCommunityIcons name="arrow-right" size={15} color={C.muted} />
        </Pressable>
      )}
    </View>
  );
}

export function PageHeading({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <View className="mb-4">
      <View className="flex-row items-center justify-between gap-4">
        <View className="min-w-0 flex-1">
          {eyebrow && (
            <Txt weight="bold" className="mb-1 text-[10px] uppercase tracking-[2px] text-brand">
              {eyebrow}
            </Txt>
          )}
          <Txt
            accessibilityRole="header"
            className="font-display-italic text-[40px] uppercase leading-[44px] tracking-[-0.5px]"
          >
            {title}
          </Txt>
        </View>
        {action}
      </View>
      {subtitle && <Txt className="max-w-sm text-xs text-muted">{subtitle}</Txt>}
    </View>
  );
}
