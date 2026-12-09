import React from "react";
import { View } from "react-native";
import { C } from "@/src/constants/theme";
import { OptionCard, OptionTile } from "./option-card";
import { GOALS, EXPERIENCE, EQUIPMENT, type StepProps } from "./config";

const GOAL_ACCENTS: Record<(typeof GOALS)[number]["value"], string> = {
  muscle: C.brand,
  strength: C.amber,
  fat_loss: C.coral,
  fitness: C.teal,
};

export function GoalStep({ draft, update }: StepProps) {
  return (
    <View accessibilityRole="radiogroup" className="flex-row flex-wrap justify-between">
      {GOALS.map((option) => (
        <OptionTile
          key={option.value}
          {...option}
          accent={GOAL_ACCENTS[option.value]}
          selected={draft.goal === option.value}
          onPress={() => update({ goal: option.value })}
        />
      ))}
    </View>
  );
}
export function ExperienceStep({ draft, update }: StepProps) {
  return (
    <View accessibilityRole="radiogroup">
      {EXPERIENCE.map((option, index) => (
        <OptionCard
          key={option.value}
          {...option}
          level={index + 1}
          selected={draft.experience === option.value}
          onPress={() => update({ experience: option.value })}
        />
      ))}
    </View>
  );
}
export function EquipmentStep({ draft, update }: StepProps) {
  return (
    <View accessibilityRole="radiogroup">
      {EQUIPMENT.map((option) => (
        <OptionCard
          key={option.value}
          {...option}
          selected={draft.equipment === option.value}
          onPress={() => update({ equipment: option.value })}
        />
      ))}
    </View>
  );
}
