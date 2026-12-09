import React, { useEffect } from "react";
import { View } from "react-native";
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
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Circle, Defs, LinearGradient, Line, Rect, Stop } from "react-native-svg";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { C } from "@/src/constants/theme";
import { useReducedAppMotion } from "@/src/components/motion";
import { GlowOrb } from "@/src/components/athletic";
import { Txt } from "@/src/components/ui";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function useLoop(
  reduced: boolean,
  factory: (value: SharedValue<number>) => void,
  initial = 0,
): SharedValue<number> {
  const value = useSharedValue(initial);
  useEffect(() => {
    if (reduced) return;
    factory(value);
    return () => cancelAnimation(value);
    // The factory is a stable description of the loop for this component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, value]);
  return value;
}

function Chip({
  icon,
  label,
  value,
  tone,
  phase,
  style,
}: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  value: string;
  tone: "lime" | "dark";
  phase: number;
  style: object;
}) {
  const reduced = useReducedAppMotion();
  const drift = useLoop(reduced, (v) => {
    v.value = withDelay(
      phase,
      withRepeat(withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }), -1, true),
    );
  });
  const animated = useAnimatedStyle(() => ({
    transform: [{ translateY: -6 + drift.value * 12 }],
  }));
  const lime = tone === "lime";
  return (
    <Animated.View
      style={[{ position: "absolute" }, style, animated]}
      className={`flex-row items-center gap-2 rounded-2xl py-2 pl-2 pr-3 ${lime ? "bg-brand" : "border border-white/10 bg-elevated"}`}
    >
      <View
        className={`h-7 w-7 items-center justify-center rounded-xl ${lime ? "bg-brand-ink" : "bg-white/10"}`}
      >
        <MaterialCommunityIcons name={icon} size={15} color={lime ? C.brand : C.ink} />
      </View>
      <View>
        <Txt
          weight="bold"
          className={`text-[8px] uppercase tracking-[1.4px] ${lime ? "text-brand-ink" : "text-muted"}`}
        >
          {label}
        </Txt>
        <Txt
          className={`font-display-italic text-[17px] leading-[19px] uppercase ${lime ? "text-brand-ink" : "text-ink"}`}
        >
          {value}
        </Txt>
      </View>
    </Animated.View>
  );
}

/**
 * Sign-in hero: a barbell in the middle of a training ring. The bar rises and
 * settles like a rep while the lime arc fills, then the set repeats.
 * Purely decorative; hidden from screen readers.
 */
export function AuthHeroArt({ size }: { size: number }) {
  const reduced = useReducedAppMotion();
  const ring = size * 0.74;
  const r = ring / 2 - 10;
  const circumference = 2 * Math.PI * r;

  const spin = useLoop(reduced, (v) => {
    v.value = withRepeat(withTiming(1, { duration: 24000, easing: Easing.linear }), -1, false);
  });
  const sweep = useLoop(
    reduced,
    (v) => {
      v.value = withRepeat(
        withSequence(
          withTiming(0.82, { duration: 2200, easing: Easing.out(Easing.cubic) }),
          withDelay(900, withTiming(0.82, { duration: 1 })),
          withTiming(0, { duration: 600, easing: Easing.in(Easing.cubic) }),
        ),
        -1,
        false,
      );
    },
    0.82,
  );
  const rep = useLoop(reduced, (v) => {
    v.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) }),
        withDelay(160, withTiming(0, { duration: 900, easing: Easing.inOut(Easing.quad) })),
        withDelay(260, withTiming(0, { duration: 1 })),
      ),
      -1,
      false,
    );
  });

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value * 360}deg` }],
  }));
  const counterSpinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-spin.value * 540}deg` }],
  }));
  const repStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -rep.value * size * 0.09 }, { scale: 1 + rep.value * 0.03 }],
  }));
  const arcProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - sweep.value),
  }));

  const barWidth = ring * 0.86;
  const barHeight = ring * 0.34;

  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{ width: size, height: size * 0.92 }}
      className="items-center justify-center"
    >
      <GlowOrb
        size={size * 1.15}
        opacity={0.26}
        style={{ left: -size * 0.075, top: -size * 0.12 }}
      />

      {/* Outer dashed track, slowly rotating */}
      <Animated.View
        style={[{ position: "absolute", width: ring + 44, height: ring + 44 }, spinStyle]}
      >
        <Svg width={ring + 44} height={ring + 44}>
          <Circle
            cx={(ring + 44) / 2}
            cy={(ring + 44) / 2}
            r={(ring + 44) / 2 - 2}
            stroke="#FFFFFF"
            strokeOpacity={0.14}
            strokeWidth={1.5}
            strokeDasharray="2 10"
            fill="none"
          />
        </Svg>
      </Animated.View>

      {/* Tick marks, counter-rotating for depth */}
      <Animated.View
        style={[{ position: "absolute", width: ring - 30, height: ring - 30 }, counterSpinStyle]}
      >
        <Svg width={ring - 30} height={ring - 30}>
          {Array.from({ length: 36 }, (_, i) => {
            const angle = (i / 36) * Math.PI * 2;
            const c = (ring - 30) / 2;
            const outer = c - 2;
            const inner = c - (i % 3 === 0 ? 12 : 6);
            return (
              <Line
                key={i}
                x1={c + Math.cos(angle) * inner}
                y1={c + Math.sin(angle) * inner}
                x2={c + Math.cos(angle) * outer}
                y2={c + Math.sin(angle) * outer}
                stroke={i % 3 === 0 ? C.brand : "#FFFFFF"}
                strokeOpacity={i % 3 === 0 ? 0.5 : 0.12}
                strokeWidth={i % 3 === 0 ? 2 : 1}
                strokeLinecap="round"
              />
            );
          })}
        </Svg>
      </Animated.View>

      {/* Progress ring: the set filling up */}
      <View style={{ position: "absolute", width: ring, height: ring }}>
        <Svg width={ring} height={ring} style={{ transform: [{ rotate: "-90deg" }] }}>
          <Defs>
            <LinearGradient id="auth-arc" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={C.brand} />
              <Stop offset="1" stopColor={C.teal} />
            </LinearGradient>
          </Defs>
          <Circle
            cx={ring / 2}
            cy={ring / 2}
            r={r}
            stroke="#FFFFFF"
            strokeOpacity={0.07}
            strokeWidth={14}
            fill="none"
          />
          <AnimatedCircle
            cx={ring / 2}
            cy={ring / 2}
            r={r}
            stroke="url(#auth-arc)"
            strokeWidth={14}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${circumference} ${circumference}`}
            animatedProps={arcProps}
          />
        </Svg>
      </View>

      {/* The barbell, doing reps */}
      <Animated.View style={repStyle}>
        <Svg width={barWidth} height={barHeight} viewBox="0 0 300 120">
          <Rect x="20" y="55" width="260" height="10" rx="5" fill="#FFFFFF" />
          <Rect x="122" y="52" width="56" height="16" rx="4" fill="#FFFFFF" fillOpacity={0.35} />
          {/* left plates */}
          <Rect x="40" y="10" width="26" height="100" rx="7" fill={C.brand} />
          <Rect x="70" y="26" width="16" height="68" rx="5" fill="#FFFFFF" />
          <Rect x="22" y="40" width="14" height="40" rx="4" fill="#FFFFFF" fillOpacity={0.5} />
          {/* right plates */}
          <Rect x="234" y="10" width="26" height="100" rx="7" fill={C.brand} />
          <Rect x="214" y="26" width="16" height="68" rx="5" fill="#FFFFFF" />
          <Rect x="264" y="40" width="14" height="40" rx="4" fill="#FFFFFF" fillOpacity={0.5} />
        </Svg>
      </Animated.View>

      <Chip
        icon="trophy-outline"
        label="New PR"
        value="120 kg"
        tone="lime"
        phase={0}
        style={{ left: size * 0.02, top: size * 0.12 }}
      />
      <Chip
        icon="fire"
        label="Streak"
        value="7 days"
        tone="dark"
        phase={700}
        style={{ right: size * 0.0, top: size * 0.4 }}
      />
      <Chip
        icon="chart-line-variant"
        label="Volume"
        value="12,450 kg"
        tone="dark"
        phase={1300}
        style={{ left: size * 0.08, bottom: size * 0.06 }}
      />
    </View>
  );
}
