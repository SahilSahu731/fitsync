import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Image,
  ScrollView,
  StatusBar,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown, FadeOutUp, ReduceMotion } from "react-native-reanimated";

import { LegalLinks } from "@/src/components/legal-links";
import { MotionPressable, useReducedAppMotion } from "@/src/components/motion";
import { useAppAlert } from "@/src/components/app-dialog";
import { Txt } from "@/src/components/ui";
import { Eyebrow, GlowOrb, Marquee } from "@/src/components/athletic";
import { C } from "@/src/constants/theme";
import { AuthHeroArt } from "@/src/features/auth/hero-art";
import { useSession } from "@/src/context/session";

const ROTATING = ["Track every rep.", "Chase every PR.", "Own every week."] as const;
const TICKER = [
  "Live workout logging",
  "Personal records",
  "4-week coaching plans",
  "Health Connect",
  "Rest timers",
  "Muscle analysis",
  "Structured programs",
];

const enter = (delay: number) =>
  FadeInDown.duration(560).delay(delay).springify().damping(18).reduceMotion(ReduceMotion.System);

/** Cycles the lime word under the headline while the app is in the foreground. */
function useRotatingWord(paused: boolean) {
  const reduced = useReducedAppMotion();
  const [index, setIndex] = useState(0);
  const [foreground, setForeground] = useState(true);
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) =>
      setForeground(state === "active"),
    );
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    if (paused || reduced || !foreground) return;
    const timer = setInterval(() => setIndex((value) => (value + 1) % ROTATING.length), 2200);
    return () => clearInterval(timer);
  }, [paused, reduced, foreground]);
  return ROTATING[index];
}

export default function SignInScreen() {
  const Alert = useAppAlert();
  const { signInGoogle } = useSession();
  const [loading, setLoading] = useState(false);
  const inFlight = useRef(false);
  const { width, height } = useWindowDimensions();
  const word = useRotatingWord(loading);

  const contentWidth = Math.min(width, 480);
  const heroSize = Math.round(Math.min(contentWidth - 24, 380, height * 0.4));

  const login = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    try {
      await signInGoogle();
    } catch (error) {
      Alert.alert(
        "Couldn’t sign you in",
        error instanceof Error ? error.message : "Check your connection and try again.",
      );
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-bg">
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />
      <GlowOrb size={420} color={C.teal} opacity={0.1} style={{ left: -220, bottom: 40 }} />
      <ScrollView
        className="flex-1"
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerClassName="grow"
      >
        <SafeAreaView edges={["bottom"]} className="w-full max-w-[480px] grow self-center">
          {/* Brand bar */}
          <Animated.View
            entering={enter(0)}
            className="flex-row items-center justify-between px-6 pt-2"
          >
            <View className="flex-row items-center gap-2">
              <Image
                source={require("../../../assets/images/splash-icon.png")}
                className="h-8 w-8"
                resizeMode="contain"
                accessible={false}
              />
              <Txt weight="bold" className="text-[20px] tracking-[-0.6px] text-white">
                FitSync<Txt className="text-brand">.</Txt>
              </Txt>
            </View>
            <View className="rounded-full border border-white/10 px-3 py-1.5">
              <Eyebrow tone="muted" className="text-[9px]">
                Built for lifters
              </Eyebrow>
            </View>
          </Animated.View>

          {/* Hero artwork */}
          <Animated.View entering={enter(80)} className="items-center">
            <AuthHeroArt size={heroSize} />
          </Animated.View>

          {/* Kinetic headline */}
          <View className="px-6">
            <Animated.View entering={enter(160)}>
              <Txt
                accessibilityRole="header"
                accessibilityLabel={`Train hard. ${ROTATING.join(" ")}`}
                className="font-display-black text-[58px] uppercase leading-[56px] text-ink"
              >
                Train hard.
              </Txt>
            </Animated.View>
            <Animated.View entering={enter(240)}>
              {/* One line that swaps phrases; long phrases shrink to fit narrow phones. */}
              <View
                className="h-[58px] overflow-hidden"
                importantForAccessibility="no-hide-descendants"
              >
                <Animated.View
                  key={word}
                  entering={FadeInDown.duration(360).reduceMotion(ReduceMotion.System)}
                  exiting={FadeOutUp.duration(260).reduceMotion(ReduceMotion.System)}
                >
                  <Txt
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.6}
                    className="font-display-black text-[58px] uppercase leading-[58px] text-brand"
                  >
                    {word}
                  </Txt>
                </Animated.View>
              </View>
            </Animated.View>
            <Animated.View entering={enter(320)}>
              <Txt className="mt-3 max-w-[340px] text-[14px] leading-[21px] text-muted">
                Log sets live, follow real programs and watch your numbers climb. Your training, all
                in one place.
              </Txt>
            </Animated.View>
          </View>

          {/* Feature ticker */}
          <Animated.View entering={enter(400)} className="mt-6 border-y border-white/10 py-3">
            <Marquee items={TICKER} />
          </Animated.View>

          <View className="grow" />

          {/* Sign in */}
          <Animated.View entering={enter(480)} className="px-6 pb-3 pt-6">
            <MotionPressable
              accessibilityRole="button"
              accessibilityLabel="Continue with Google"
              accessibilityState={{ disabled: loading, busy: loading }}
              disabled={loading}
              onPress={login}
              className={`min-h-[60px] flex-row items-center justify-center gap-3 rounded-full px-5 py-4 ${loading ? "bg-white/80" : "bg-white"}`}
            >
              {loading ? (
                <ActivityIndicator color="#000" />
              ) : (
                <Image
                  source={require("../../../assets/images/google.png")}
                  className="h-6 w-6"
                  resizeMode="contain"
                  accessible={false}
                />
              )}
              <Txt weight="bold" className="text-[16px] text-black">
                {loading ? "Signing you in…" : "Continue with Google"}
              </Txt>
            </MotionPressable>
            <Txt className="mt-3 text-center text-[11px] text-subtle">
              Free to start. No card needed.
            </Txt>
            <View className="mt-2">
              <LegalLinks />
            </View>
          </Animated.View>
        </SafeAreaView>
      </ScrollView>
    </View>
  );
}
