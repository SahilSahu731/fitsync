/**
 * FitSync "bold athletic" building blocks: condensed display type, ambient
 * glows, animated counters and rings, a ticker and the lime action button.
 *
 * Every looping animation runs on the UI thread through Reanimated and stops
 * when the system or in-app reduced-motion preference is on.
 */
import React, { useEffect, useState } from "react";
import { ActivityIndicator, TextInput, View, type LayoutChangeEvent } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { C, F } from "@/src/constants/theme";
import { MotionPressable, useReducedAppMotion } from "./motion";
import { Txt } from "./ui";

/* ------------------------------------------------------------------ type */

const displaySizes = {
  sm: "text-[22px] leading-[24px]",
  md: "text-[32px] leading-[34px]",
  lg: "text-[44px] leading-[44px]",
  xl: "text-[60px] leading-[58px]",
  hero: "text-[76px] leading-[72px]",
} as const;

/** Condensed, italic, uppercase headline: the athletic voice of the app. */
export function Display({
  children,
  size = "md",
  className = "",
  accent = false,
  header = false,
  numberOfLines,
}: {
  children: React.ReactNode;
  size?: keyof typeof displaySizes;
  className?: string;
  accent?: boolean;
  header?: boolean;
  numberOfLines?: number;
}) {
  return (
    <Txt
      accessibilityRole={header ? "header" : undefined}
      numberOfLines={numberOfLines}
      className={`font-display-black uppercase ${displaySizes[size]} ${accent ? "text-brand" : "text-ink"} ${className}`}
    >
      {children}
    </Txt>
  );
}

/** Small tracked label above headings and stats. */
export function Eyebrow({
  children,
  tone = "brand",
  className = "",
}: {
  children: React.ReactNode;
  tone?: "brand" | "muted";
  className?: string;
}) {
  return (
    <Txt
      weight="bold"
      className={`text-[10px] uppercase tracking-[2.4px] ${tone === "brand" ? "text-brand" : "text-muted"} ${className}`}
    >
      {children}
    </Txt>
  );
}

/* ---------------------------------------------------------------- glows */

let glowId = 0;

/**
 * A soft radial light. Static SVG, so it costs one draw and never re-renders.
 * Place it absolutely behind content.
 */
export function GlowOrb({
  size = 320,
  color = C.brand,
  opacity = 0.22,
  style,
}: {
  size?: number;
  color?: string;
  opacity?: number;
  style?: object;
}) {
  const [id] = useState(() => `glow-${glowId++}`);
  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[{ position: "absolute", width: size, height: size }, style]}
    >
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={opacity} />
            <Stop offset="0.55" stopColor={color} stopOpacity={opacity * 0.3} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={size} height={size} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Slowly breathing glow for hero areas. Falls back to a static glow. */
export function PulseGlow(props: React.ComponentProps<typeof GlowOrb>) {
  const reduced = useReducedAppMotion();
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (reduced) return;
    pulse.value = withRepeat(
      withTiming(1.12, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
    return () => cancelAnimation(pulse);
  }, [pulse, reduced]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: 0.75 + (pulse.value - 1) * 2,
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute" }, props.style as object, style]}
    >
      <GlowOrb {...props} style={{ position: "relative" }} />
    </Animated.View>
  );
}

/* -------------------------------------------------------------- numbers */

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

/**
 * Counts up to `value` on the UI thread. The text is a non-editable
 * TextInput so each frame updates natively without React re-renders.
 */
export function AnimatedNumber({
  value,
  duration = 900,
  delay = 0,
  decimals = 0,
  size = 40,
  color = C.ink,
  fontFamily = F.displayBlack,
  accessibilityLabel,
}: {
  value: number;
  duration?: number;
  delay?: number;
  decimals?: number;
  size?: number;
  color?: string;
  fontFamily?: string;
  accessibilityLabel?: string;
}) {
  const reduced = useReducedAppMotion();
  const shown = useSharedValue(reduced ? value : 0);
  useEffect(() => {
    shown.value = reduced
      ? value
      : withDelay(delay, withTiming(value, { duration, easing: Easing.out(Easing.cubic) }));
  }, [value, delay, duration, reduced, shown]);
  const formatted = value.toFixed(decimals);
  const animatedProps = useAnimatedProps(() => {
    const text = shown.value.toFixed(decimals);
    return { text, defaultValue: text } as never;
  });
  return (
    <AnimatedTextInput
      editable={false}
      caretHidden
      underlineColorAndroid="transparent"
      accessibilityLabel={accessibilityLabel ?? formatted}
      defaultValue={reduced ? formatted : (0).toFixed(decimals)}
      animatedProps={animatedProps}
      style={{
        color,
        fontFamily,
        fontSize: size,
        lineHeight: size * 1.02,
        padding: 0,
        margin: 0,
        includeFontPadding: false,
        minWidth: size * 0.5,
      }}
    />
  );
}

/* ---------------------------------------------------------------- rings */

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Progress ring that sweeps to `progress` (0–1) when it appears. */
export function ProgressRing({
  progress,
  size = 120,
  stroke = 10,
  color = C.brand,
  track = "rgba(255,255,255,0.08)",
  delay = 0,
  children,
}: {
  progress: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  delay?: number;
  children?: React.ReactNode;
}) {
  const reduced = useReducedAppMotion();
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const target = Math.max(0, Math.min(1, progress));
  const sweep = useSharedValue(reduced ? target : 0);
  useEffect(() => {
    sweep.value = reduced
      ? target
      : withDelay(delay, withTiming(target, { duration: 1100, easing: Easing.out(Easing.cubic) }));
  }, [target, delay, reduced, sweep]);
  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - sweep.value),
  }));
  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      <Svg
        width={size}
        height={size}
        style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}
      >
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={track}
          strokeWidth={stroke}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          animatedProps={animatedProps}
        />
      </Svg>
      {children}
    </View>
  );
}

/* --------------------------------------------------------------- ticker */

/**
 * An endless horizontal ticker. Content is rendered twice and shifted by one
 * copy's width, so the loop is seamless.
 */
export function Marquee({
  items,
  speed = 38,
  className = "",
}: {
  items: string[];
  /** Pixels per second. */
  speed?: number;
  className?: string;
}) {
  const reduced = useReducedAppMotion();
  const [width, setWidth] = useState(0);
  const offset = useSharedValue(0);
  useEffect(() => {
    if (!width || reduced) return;
    offset.value = 0;
    offset.value = withRepeat(
      withTiming(-width, { duration: (width / speed) * 1000, easing: Easing.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(offset);
  }, [width, speed, reduced, offset]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));
  const row = (copy: number) => (
    <View
      key={copy}
      className="flex-row items-center"
      onLayout={
        copy === 0
          ? (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)
          : undefined
      }
    >
      {items.map((item) => (
        <View key={`${copy}-${item}`} className="flex-row items-center">
          <Txt className="font-display-italic text-[17px] uppercase tracking-[0.5px] text-ink">
            {item}
          </Txt>
          <Txt className="mx-4 font-display-italic text-[15px] text-brand">✦</Txt>
        </View>
      ))}
    </View>
  );
  return (
    <View
      className={`overflow-hidden ${className}`}
      accessible
      accessibilityLabel={items.join(", ")}
    >
      <Animated.View
        className="flex-row"
        style={style}
        importantForAccessibility="no-hide-descendants"
      >
        {row(0)}
        {row(1)}
      </Animated.View>
    </View>
  );
}

/* --------------------------------------------------------------- action */

/**
 * The primary athletic call to action: lime, bold, with a breathing glow so
 * the next step is always obvious.
 */
export function LimeButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  icon = "arrow-right",
  busyTitle,
  glow = true,
  accessibilityLabel,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap | null;
  busyTitle?: string;
  glow?: boolean;
  accessibilityLabel?: string;
}) {
  const reduced = useReducedAppMotion();
  const halo = useSharedValue(0);
  const inactive = disabled || loading;
  useEffect(() => {
    if (reduced || !glow || inactive) {
      cancelAnimation(halo);
      halo.value = withTiming(0, { duration: 200 });
      return;
    }
    halo.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
    );
    return () => cancelAnimation(halo);
  }, [glow, halo, inactive, reduced]);
  const haloStyle = useAnimatedStyle(() => ({
    opacity: 0.18 + halo.value * 0.22,
    transform: [{ scaleX: 1 + halo.value * 0.03 }, { scaleY: 1 + halo.value * 0.12 }],
  }));
  return (
    <View>
      {glow && !disabled && (
        <Animated.View
          pointerEvents="none"
          className="absolute -inset-1 rounded-full bg-brand"
          style={haloStyle}
        />
      )}
      <MotionPressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityState={{ disabled: inactive, busy: loading }}
        disabled={inactive}
        onPress={onPress}
        className={`min-h-[60px] flex-row items-center justify-center gap-2.5 rounded-full px-6 py-4 ${disabled && !loading ? "bg-elevated" : "bg-brand active:bg-brand-deep"}`}
      >
        {loading && <ActivityIndicator size="small" color={C.brandInk} />}
        <Txt
          accessibilityLiveRegion="polite"
          className={`font-display-heavy text-[21px] uppercase tracking-[0.8px] ${disabled && !loading ? "text-muted" : "text-brand-ink"}`}
        >
          {loading && busyTitle ? busyTitle : title}
        </Txt>
        {!loading && icon && (
          <MaterialCommunityIcons name={icon} size={22} color={disabled ? C.muted : C.brandInk} />
        )}
      </MotionPressable>
    </View>
  );
}

/* ---------------------------------------------------------------- stats */

/** A big-number stat with a small label underneath. */
export function StatBlock({
  value,
  unit,
  label,
  delay = 0,
  accent = false,
}: {
  value: number;
  unit?: string;
  label: string;
  delay?: number;
  accent?: boolean;
}) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}${unit ? ` ${unit}` : ""}`}>
      <View className="flex-row items-end gap-1">
        <AnimatedNumber value={value} delay={delay} size={40} color={accent ? C.brand : C.ink} />
        {unit && (
          <Txt className="mb-1 font-display-heavy text-[15px] uppercase text-muted">{unit}</Txt>
        )}
      </View>
      <Eyebrow tone="muted" className="mt-1">
        {label}
      </Eyebrow>
    </View>
  );
}
