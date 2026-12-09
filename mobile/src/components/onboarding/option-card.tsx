import React, { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { MotionPressable as Pressable } from "@/src/components/motion";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { C } from "@/src/constants/theme";
import { Txt } from "@/src/components/ui";

type Icon = keyof typeof MaterialCommunityIcons.glyphMap;

type Props = {
  title: string;
  description?: string;
  icon?: Icon;
  selected: boolean;
  onPress: () => void;
  /** Optional 1–3 level meter shown instead of the icon. */
  level?: number;
};

/** A quick "pop" each time an option becomes selected. */
function useSelectPop(selected: boolean) {
  const scale = useSharedValue(1);
  useEffect(() => {
    if (!selected) return;
    scale.value = withSequence(
      withTiming(0.96, { duration: 80, reduceMotion: ReduceMotion.System }),
      withSpring(1, { damping: 9, stiffness: 260, reduceMotion: ReduceMotion.System }),
    );
  }, [scale, selected]);
  return useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
}

function LevelMeter({ level, selected }: { level: number; selected: boolean }) {
  return (
    <View className="h-12 w-12 flex-row items-end justify-center gap-1 rounded-2xl bg-white/5 pb-3">
      {[1, 2, 3].map((bar) => (
        <View
          key={bar}
          style={{ height: 6 + bar * 6 }}
          className={`w-1.5 rounded-full ${bar <= level ? (selected ? "bg-brand" : "bg-ink") : "bg-white/15"}`}
        />
      ))}
    </View>
  );
}

function CheckBadge({ selected }: { selected: boolean }) {
  return (
    <View
      className={`h-6 w-6 items-center justify-center rounded-full ${selected ? "bg-brand" : "border-2 border-white/15"}`}
    >
      {selected && <MaterialCommunityIcons name="check-bold" size={14} color={C.brandInk} />}
    </View>
  );
}

/** Full-width option row. */
export function OptionCard({ title, description, icon, selected, onPress, level }: Props) {
  const pop = useSelectPop(selected);
  return (
    <Animated.View style={pop} className="mb-3">
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={description ? `${title}. ${description}` : title}
        onPress={onPress}
        className={`flex-row items-center gap-4 rounded-[22px] border-[1.5px] p-4 ${selected ? "border-brand bg-brand/10" : "border-white/5 bg-panel"}`}
      >
        {level ? (
          <LevelMeter level={level} selected={selected} />
        ) : (
          icon && (
            <View
              className={`h-12 w-12 items-center justify-center rounded-2xl ${selected ? "bg-brand" : "bg-white/5"}`}
            >
              <MaterialCommunityIcons name={icon} size={24} color={selected ? C.brandInk : C.ink} />
            </View>
          )
        )}
        <View className="flex-1">
          <Txt className="font-display-heavy text-[22px] uppercase leading-[24px] text-ink">
            {title}
          </Txt>
          {description && (
            <Txt className={`mt-0.5 text-xs leading-5 ${selected ? "text-ink/80" : "text-muted"}`}>
              {description}
            </Txt>
          )}
        </View>
        <CheckBadge selected={selected} />
      </Pressable>
    </Animated.View>
  );
}

/** Square tile for 2-column grids. */
export function OptionTile({
  title,
  description,
  icon,
  selected,
  onPress,
  accent = C.brand,
}: Props & { accent?: string }) {
  const pop = useSelectPop(selected);
  return (
    <Animated.View style={pop} className="mb-3 w-[48.5%]">
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={description ? `${title}. ${description}` : title}
        onPress={onPress}
        className={`min-h-[172px] justify-between overflow-hidden rounded-[24px] border-[1.5px] p-4 ${selected ? "border-brand bg-brand/10" : "border-white/5 bg-panel"}`}
      >
        <View className="flex-row items-start justify-between">
          <View
            style={{ backgroundColor: selected ? C.brand : `${accent}22` }}
            className="h-12 w-12 items-center justify-center rounded-2xl"
          >
            {icon && (
              <MaterialCommunityIcons
                name={icon}
                size={26}
                color={selected ? C.brandInk : accent}
              />
            )}
          </View>
          <CheckBadge selected={selected} />
        </View>
        <View>
          <Txt className="font-display-black text-[26px] uppercase leading-[26px] text-ink">
            {title}
          </Txt>
          {description && (
            <Txt
              className={`mt-1 text-[11px] leading-4 ${selected ? "text-ink/80" : "text-muted"}`}
            >
              {description}
            </Txt>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}
