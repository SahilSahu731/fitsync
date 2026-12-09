import React from "react";
import { Pressable, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Txt } from "@/src/components/ui";
import { AnimatedNumber, Eyebrow, GlowOrb } from "@/src/components/athletic";
import { C } from "@/src/constants/theme";
import { GOALS, EXPERIENCE, EQUIPMENT, type Draft } from "./config";

const KG_TO_LB = 2.2046226218;

function CardStat({
  label,
  value,
  unit,
  decimals = 0,
  delay,
  onPress,
}: {
  label: string;
  value: number;
  unit: string;
  decimals?: number;
  delay: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Edit ${label}: ${value.toFixed(decimals)} ${unit}`}
      onPress={onPress}
      className="flex-1 active:opacity-60"
    >
      <Eyebrow tone="muted" className="text-[9px]">
        {label}
      </Eyebrow>
      <View className="mt-1 flex-row items-end gap-1">
        <AnimatedNumber value={value} decimals={decimals} delay={delay} size={34} />
        <Txt className="mb-1 font-display-heavy text-[13px] uppercase text-muted">{unit}</Txt>
      </View>
    </Pressable>
  );
}

export function ReviewStep({
  draft,
  onEdit,
  weightUnit = "kg",
}: {
  draft: Draft;
  onEdit: (step: number) => void;
  weightUnit?: "kg" | "lb";
}) {
  const goal = GOALS.find((o) => o.value === draft.goal);
  const experience = EXPERIENCE.find((o) => o.value === draft.experience);
  const equipment = EQUIPMENT.find((o) => o.value === draft.equipment);
  const weight =
    weightUnit === "lb" ? Number((draft.weightKg * KG_TO_LB).toFixed(1)) : draft.weightKg;
  const about =
    [draft.gender === "prefer_not_to_say" ? null : draft.gender, draft.bodyType]
      .filter(Boolean)
      .join(" · ") || "Not specified";

  const rows = [
    { label: "Experience", value: experience?.title, icon: "stairs-up", step: 1 },
    {
      label: "Routine",
      value: `${draft.trainingDays} days / week · ${draft.minutesPerWorkout} min`,
      icon: "calendar-check-outline",
      step: 4,
    },
    { label: "Equipment", value: equipment?.title, icon: "dumbbell", step: 5 },
    { label: "About you", value: about, icon: "account-outline", step: 6 },
  ] as const;

  return (
    <View>
      {/* The athlete card */}
      <View className="overflow-hidden rounded-[28px] border-[1.5px] border-brand/40 bg-panel p-5">
        <GlowOrb size={300} opacity={0.22} style={{ right: -140, top: -150 }} />
        <View className="flex-row items-center justify-between">
          <Eyebrow>Athlete card</Eyebrow>
          <Txt weight="bold" className="text-[12px] text-white">
            FitSync<Txt className="text-brand">.</Txt>
          </Txt>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Edit goal: ${goal?.title}`}
          onPress={() => onEdit(0)}
          className="mt-5 active:opacity-60"
        >
          <Eyebrow tone="muted" className="text-[9px]">
            Mission
          </Eyebrow>
          <View className="flex-row items-center gap-2">
            <Txt className="font-display-black text-[44px] uppercase leading-[46px] text-brand">
              {goal?.title}
            </Txt>
            <MaterialCommunityIcons name="pencil" size={16} color={C.subtle} />
          </View>
        </Pressable>

        <View className="my-5 h-px bg-white/10" />

        <View className="flex-row gap-3">
          <CardStat
            label="Height"
            value={draft.heightCm}
            unit="cm"
            delay={150}
            onPress={() => onEdit(2)}
          />
          <CardStat
            label="Weight"
            value={weight}
            unit={weightUnit}
            decimals={Number.isInteger(weight) ? 0 : 1}
            delay={250}
            onPress={() => onEdit(3)}
          />
          <CardStat
            label="Per week"
            value={draft.trainingDays}
            unit="days"
            delay={350}
            onPress={() => onEdit(4)}
          />
        </View>
      </View>

      {/* Remaining details */}
      <View className="mt-4 overflow-hidden rounded-[22px] bg-panel">
        {rows.map((row, i) => (
          <Pressable
            key={row.label}
            accessibilityRole="button"
            accessibilityLabel={`Edit ${row.label}: ${row.value}`}
            onPress={() => onEdit(row.step)}
            className={`flex-row items-center gap-3 px-4 py-3.5 active:bg-white/5 ${i ? "border-t border-white/5" : ""}`}
          >
            <View className="h-9 w-9 items-center justify-center rounded-xl bg-white/5">
              <MaterialCommunityIcons name={row.icon} size={18} color={C.ink} />
            </View>
            <View className="flex-1">
              <Txt className="text-[11px] text-muted">{row.label}</Txt>
              <Txt weight="medium" className="text-[15px] capitalize">
                {row.value}
              </Txt>
            </View>
            <MaterialCommunityIcons name="chevron-right" color={C.subtle} size={20} />
          </Pressable>
        ))}
      </View>
      <Txt className="mt-4 text-center text-[13px] text-muted">
        Your starting point, not a permanent plan.
      </Txt>
    </View>
  );
}
