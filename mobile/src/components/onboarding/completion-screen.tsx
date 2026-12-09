import React, { useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import Animated, { FadeIn, FadeInDown, ReduceMotion } from "react-native-reanimated";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Txt } from "@/src/components/ui";
import { Eyebrow, GlowOrb, ProgressRing, PulseGlow, StatBlock } from "@/src/components/athletic";
import { useSession } from "@/src/context/session";
import { SlideToEnter } from "./slide-to-enter";
import { armOnboardingWelcome } from "./welcome-state";
import type { Draft } from "./config";

const C_BRAND = "#C5F460";
const C_BRAND_INK = "#0B1400";
const rise = (delay: number) =>
  FadeInDown.duration(520).delay(delay).springify().damping(18).reduceMotion(ReduceMotion.System);

export function CompletionScreen({ draft, onContinue }: { draft: Draft; onContinue: () => void }) {
  const { user } = useSession();
  const [entering, setEntering] = useState(false);
  const lock = useRef(false);

  async function enter() {
    if (lock.current) return;
    lock.current = true;
    setEntering(true);
    // Only the explicit entry into Home arms its delayed, one-time introduction.
    if (user?.id) await armOnboardingWelcome(user.id);
    onContinue();
  }

  const weeklyMinutes = draft.trainingDays * draft.minutesPerWorkout;

  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg">
      <PulseGlow size={520} opacity={0.2} style={{ alignSelf: "center", top: -60 }} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="grow justify-center px-6 pb-8 pt-6"
      >
        <Animated.View
          entering={FadeIn.duration(350).reduceMotion(ReduceMotion.System)}
          className="w-full max-w-[400px] self-center"
        >
          <View
            className="items-center"
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
          >
            <ProgressRing progress={1} size={168} stroke={12} delay={150}>
              <View className="h-20 w-20 items-center justify-center rounded-full bg-brand">
                <MaterialCommunityIcons name="lightning-bolt" size={42} color={C_BRAND_INK} />
              </View>
            </ProgressRing>
          </View>

          <Animated.View entering={rise(250)} className="mt-8">
            <Eyebrow>Setup complete · Week 1 starts now</Eyebrow>
            <Txt
              accessibilityRole="header"
              className="mt-2 font-display-black text-[68px] uppercase leading-[64px] text-ink"
            >
              You’re in.
            </Txt>
            <Txt
              style={{ color: C_BRAND }}
              className="font-display-black text-[40px] uppercase leading-[42px]"
            >
              Plan ready.
            </Txt>
            <Txt className="mt-3 text-sm leading-6 text-muted">
              Small sessions, done consistently, add up. Show up and we’ll track the rest.
            </Txt>
          </Animated.View>

          <Animated.View
            entering={rise(400)}
            className="mt-7 flex-row justify-between overflow-hidden rounded-[24px] border border-white/10 bg-panel px-5 py-5"
          >
            <GlowOrb size={220} opacity={0.14} style={{ left: -80, bottom: -120 }} />
            <StatBlock value={draft.trainingDays} label="Days / week" delay={500} accent />
            <StatBlock value={draft.minutesPerWorkout} unit="min" label="Per session" delay={600} />
            <StatBlock value={weeklyMinutes} unit="min" label="Per week" delay={700} />
          </Animated.View>

          <Animated.View entering={rise(550)} className="mt-8 w-full">
            <SlideToEnter
              label="Slide to enter FitSync"
              busyLabel="Opening FitSync…"
              busy={entering}
              onComplete={() => void enter()}
            />
            <Txt className="mt-3 text-center text-xs text-muted">or tap the bar</Txt>
          </Animated.View>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}
