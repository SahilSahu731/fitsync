/**
 * An on-screen number pad and big display readout for logging numbers.
 *
 * Replaces the system keyboard for numeric check-ins: keys are large (64 pt),
 * the value is shown in the display face, and nothing jumps when the
 * keyboard opens or closes.
 */
import React from "react";
import { View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { C } from "@/src/constants/theme";
import { MotionPressable as Pressable } from "./motion";
import { Txt } from "./ui";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"] as const;

const tick = () => void Haptics.selectionAsync().catch(() => {});

/** Applies one key press to a typed number, keeping it within `decimals` and `maxLength`. */
export function applyKey(current: string, key: string, decimals: number, maxLength = 7) {
  if (key === "back") return current.slice(0, -1);
  if (key === ".") {
    if (decimals === 0 || current.includes(".")) return current;
    return current ? `${current}.` : "0.";
  }
  if (current.replace(".", "").length >= maxLength) return current;
  const [, fraction] = current.split(".");
  if (fraction != null && fraction.length >= decimals) return current;
  return current === "0" ? key : current + key;
}

/** Thousands separators while typing, without changing what was typed. */
export function formatTyped(value: string) {
  if (!value) return "";
  const [whole, fraction] = value.split(".");
  const grouped = Number(whole || "0").toLocaleString(undefined, { maximumFractionDigits: 0 });
  return fraction != null ? `${grouped}.${fraction}` : grouped;
}

export function NumberPad({
  value,
  onChange,
  decimals = 0,
  maxLength = 7,
  disabled = false,
  accent = C.brand,
}: {
  value: string;
  onChange: (next: string) => void;
  decimals?: number;
  maxLength?: number;
  disabled?: boolean;
  accent?: string;
}) {
  return (
    <View className="flex-row flex-wrap justify-between gap-y-2">
      {KEYS.map((key) => {
        const unavailable = key === "." && decimals === 0;
        return (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={key === "back" ? "Delete digit" : key === "." ? "Decimal point" : key}
            accessibilityState={{ disabled: disabled || unavailable }}
            disabled={disabled || unavailable}
            onPress={() => {
              tick();
              onChange(applyKey(value, key, decimals, maxLength));
            }}
            onLongPress={key === "back" ? () => onChange("") : undefined}
            className="h-16 items-center justify-center rounded-2xl bg-white/[0.05] active:bg-white/[0.12]"
            style={{ width: "32%", opacity: unavailable ? 0 : 1 }}
          >
            {key === "back" ? (
              <MaterialCommunityIcons name="backspace-outline" size={24} color={accent} />
            ) : (
              <Txt className="font-display-heavy text-[30px] leading-[34px] text-ink">{key}</Txt>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/** The big number at the top of a logger. Shows a placeholder in a muted tone. */
export function Readout({
  value,
  unit,
  accent = C.brand,
  placeholder = "0",
  prefix,
  label,
  size = 76,
}: {
  value: string;
  unit?: string;
  accent?: string;
  placeholder?: string;
  prefix?: string;
  label?: string;
  size?: number;
}) {
  const empty = !value;
  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={`${label ? `${label}: ` : ""}${empty ? "nothing entered" : `${prefix ?? ""}${value} ${unit ?? ""}`}`}
      className="items-center"
    >
      <View className="flex-row items-end justify-center gap-2">
        {!!prefix && !empty && (
          <Txt
            className="font-display-black"
            style={{ color: accent, fontSize: size * 0.6, lineHeight: size * 0.98 }}
          >
            {prefix}
          </Txt>
        )}
        <Txt
          numberOfLines={1}
          adjustsFontSizeToFit
          className="font-display-black"
          style={{
            color: empty ? C.subtle : C.ink,
            fontSize: size,
            lineHeight: size * 1.02,
            includeFontPadding: false,
          }}
        >
          {empty ? placeholder : formatTyped(value)}
        </Txt>
        {!!unit && (
          <Txt
            className="font-display-heavy uppercase"
            style={{ color: accent, fontSize: size * 0.28, lineHeight: size * 0.52 }}
          >
            {unit}
          </Txt>
        )}
      </View>
    </View>
  );
}
