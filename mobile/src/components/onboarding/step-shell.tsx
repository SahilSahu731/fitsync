import React, { useEffect } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, {
  Easing,
  FadeInDown,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { C } from "@/src/constants/theme";
import { Txt } from "@/src/components/ui";
import { Eyebrow, GlowOrb, LimeButton } from "@/src/components/athletic";
import { STEPS } from "./config";

const stepEntrance = FadeInDown.duration(320)
  .springify()
  .damping(20)
  .reduceMotion(ReduceMotion.System);
const pad = (value: number) => String(value).padStart(2, "0");

type Props = {
  step: number;
  editing: boolean;
  saving: boolean;
  transitioning: boolean;
  onBack: () => void;
  onNext: () => void;
  onSkip: () => void;
  children: React.ReactNode;
};

function ProgressBar({ step }: { step: number }) {
  const fill = useSharedValue((step + 1) / STEPS.length);
  useEffect(() => {
    fill.value = withTiming((step + 1) / STEPS.length, {
      duration: 420,
      easing: Easing.out(Easing.cubic),
      reduceMotion: ReduceMotion.System,
    });
  }, [fill, step]);
  const style = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: STEPS.length, now: step + 1 }}
      accessibilityLabel="Setup progress"
      className="h-1.5 overflow-hidden rounded-full bg-white/10"
    >
      <Animated.View className="h-full rounded-full bg-brand" style={style} />
    </View>
  );
}

export function StepShell({
  step,
  editing,
  saving,
  transitioning,
  onBack,
  onNext,
  onSkip,
  children,
}: Props) {
  const busy = saving || transitioning;
  const last = step === STEPS.length - 1;
  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg">
      <GlowOrb size={380} opacity={0.12} style={{ right: -190, top: -150 }} />
      <View className="px-6 pb-4 pt-2">
        <View className="mb-4 flex-row items-center justify-between">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={editing ? "Back to review" : "Previous step"}
            disabled={busy || (step === 0 && !editing)}
            onPress={onBack}
            className={`h-11 w-11 items-center justify-center rounded-full bg-white/5 active:opacity-50 ${step === 0 && !editing ? "opacity-0" : "opacity-100"}`}
          >
            <MaterialCommunityIcons name="arrow-left" size={22} color={C.ink} />
          </Pressable>
          <Eyebrow tone="muted">{STEPS[step].label}</Eyebrow>
          <View className="w-11 flex-row items-baseline justify-end">
            <Txt className="font-display-black text-[22px] text-brand">{pad(step + 1)}</Txt>
            <Txt className="font-display-heavy text-[13px] text-subtle">/{pad(STEPS.length)}</Txt>
          </View>
        </View>
        <ProgressBar step={step} />
      </View>
      <ScrollView
        key={step}
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-6 pb-8 pt-4"
      >
        <Animated.View entering={stepEntrance}>
          <Txt
            accessibilityRole="header"
            className="font-display-black text-[46px] uppercase leading-[46px] text-ink"
          >
            {STEPS[step].title}
          </Txt>
          <Txt className="mb-7 mt-3 text-[15px] leading-[23px] text-muted">
            {STEPS[step].subtitle}
          </Txt>
          {children}
        </Animated.View>
      </ScrollView>
      <View className="shrink-0 px-6 pb-4 pt-3">
        <LimeButton
          title={editing ? "Save changes" : last ? "Build my plan" : "Continue"}
          busyTitle={saving ? "Building your plan…" : "Continuing…"}
          loading={busy}
          icon={last && !editing ? "lightning-bolt" : "arrow-right"}
          glow={last && !editing}
          onPress={onNext}
        />
        {step === 6 && !editing && (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={onSkip}
            className="items-center p-3.5 active:opacity-70"
          >
            <Txt className="text-sm text-muted">Skip for now</Txt>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}
