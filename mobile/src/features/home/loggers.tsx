/**
 * Dedicated loggers for the four everyday check-ins on Home.
 *
 * Each metric gets its own input built for how people log it: water by the
 * glass, steps as "add what your phone missed", weight on a scale dial, and
 * nutrition as calories plus macros. Numbers are typed on a large on-screen
 * pad instead of the system keyboard.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { MotionPressable as Pressable, ProgressFill, useReducedAppMotion } from "@/src/components/motion";
import { Txt } from "@/src/components/ui";
import { Eyebrow, LimeButton } from "@/src/components/athletic";
import { NumberPad, Readout } from "@/src/components/number-pad";
import { WeightPicker } from "@/src/components/onboarding/weight-picker";
import { C } from "@/src/constants/theme";
import { Sheet } from "../progress/editors";
import {
  addDays,
  dateLabel,
  latestMetrics,
  METRICS,
  validMetric,
  weightKg,
  weightValue,
  type Goals,
  type Metric,
  type MetricEvent,
} from "../progress/model";
import { HEALTH, healthFormat } from "./health-model";

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;
type SaveMetric = (metric: Metric, date: string, value: number | null, notes: string) => Promise<void>;
type Common = {
  date: string;
  today: string;
  events: MetricEvent[];
  goals: Goals;
  onClose: () => void;
  onSave: SaveMetric;
};

const success = () =>
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
const tap = () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

function useEntries(events: MetricEvent[]) {
  const entries = useMemo(() => latestMetrics(events), [events]);
  return (metric: Metric, date: string) => {
    const value = entries.find((entry) => entry.metric === metric && entry.date === date)?.value;
    return value != null && Number.isFinite(value) ? value : null;
  };
}

/** Runs one save at a time, closing on success and keeping the error on failure. */
function useSaver(onClose: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const saving = useRef(false);
  async function run(work: () => Promise<void>) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError("");
    try {
      await work();
      success();
      onClose();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to save. Please try again.");
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  return { busy, error, setError, run };
}

function DayChips({
  date,
  today,
  accent,
  disabled,
  onChange,
}: {
  date: string;
  today: string;
  accent: string;
  disabled: boolean;
  onChange: (date: string) => void;
}) {
  const yesterday = addDays(today, -1);
  const days = [
    { day: today, label: "Today" },
    { day: yesterday, label: "Yesterday" },
    ...(date !== today && date !== yesterday
      ? [{ day: date, label: dateLabel(date, { month: "short", day: "numeric" }) }]
      : []),
  ];
  return (
    <View className="mb-5 flex-row gap-2" accessibilityRole="tablist">
      {days.map(({ day, label }) => {
        const selected = day === date;
        return (
          <Pressable
            key={day}
            accessibilityRole="tab"
            accessibilityLabel={`Log for ${label}`}
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(day)}
            className="min-h-11 flex-1 items-center justify-center rounded-full border"
            style={{
              borderColor: selected ? accent : "#FFFFFF14",
              backgroundColor: selected ? `${accent}1F` : "transparent",
            }}
          >
            <Txt weight="semibold" className="text-xs" style={{ color: selected ? accent : C.muted }}>
              {label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

function Footer({
  title,
  busyTitle = "Saving…",
  busy,
  disabled,
  error,
  note,
  onSave,
  onClear,
}: {
  title: string;
  busyTitle?: string;
  busy: boolean;
  disabled: boolean;
  error: string;
  note?: string;
  onSave: () => void;
  onClear?: () => void;
}) {
  return (
    <View>
      {!!error && (
        <Txt
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          className="mb-3 text-xs leading-5"
          style={{ color: "#FF9A94" }}
        >
          {error}
        </Txt>
      )}
      <View className="flex-row items-center gap-3">
        <View className="flex-1">
          <LimeButton
            title={title}
            busyTitle={busyTitle}
            loading={busy}
            disabled={disabled}
            glow={false}
            icon="check"
            onPress={onSave}
          />
        </View>
        {onClear && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear this day’s entry"
            disabled={busy}
            onPress={onClear}
            className="h-[60px] w-[60px] items-center justify-center rounded-full bg-elevated"
          >
            <MaterialCommunityIcons name="delete-outline" size={22} color={C.muted} />
          </Pressable>
        )}
      </View>
      {!!note && <Txt className="mt-2 text-center text-[11px] leading-5 text-muted">{note}</Txt>}
    </View>
  );
}

/* --------------------------------------------------------------- water */

const CUPS: { amount: number; label: string; icon: IconName }[] = [
  { amount: 150, label: "Small cup", icon: "cup-outline" },
  { amount: 250, label: "Glass", icon: "cup-water" },
  { amount: 500, label: "Bottle", icon: "bottle-soda-outline" },
  { amount: 750, label: "Large bottle", icon: "bottle-tonic-outline" },
];

function Bottle({ ratio, color }: { ratio: number; color: string }) {
  const reduced = useReducedAppMotion();
  const level = useSharedValue(0);
  useEffect(() => {
    const target = Math.max(0, Math.min(1, ratio));
    level.value = reduced
      ? target
      : withTiming(target, { duration: 520, easing: Easing.out(Easing.cubic) });
  }, [level, ratio, reduced]);
  const fill = useAnimatedStyle(() => ({ height: `${level.value * 100}%` }));
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      className="items-center"
      style={{ width: 104 }}
    >
      <View className="h-3 w-12 rounded-t-lg" style={{ backgroundColor: `${color}55` }} />
      <View
        className="h-[176px] w-[104px] justify-end overflow-hidden rounded-[34px] border-2"
        style={{ borderColor: `${color}66`, backgroundColor: `${color}0D` }}
      >
        <Animated.View style={[{ backgroundColor: color, opacity: 0.9 }, fill]}>
          <View className="h-2 w-full" style={{ backgroundColor: "#FFFFFF40" }} />
        </Animated.View>
        {[0.25, 0.5, 0.75].map((mark) => (
          <View
            key={mark}
            className="absolute left-0 h-[2px] w-4 rounded-full"
            style={{ bottom: `${mark * 100}%`, backgroundColor: "#FFFFFF30" }}
          />
        ))}
      </View>
    </View>
  );
}

export function WaterLogger(props: Common) {
  const { today, goals, onClose, onSave } = props;
  const accent = HEALTH.water.color;
  const valueOf = useEntries(props.events);
  const [date, setDate] = useState(props.date);
  const saved = valueOf("water", date);
  const [total, setTotal] = useState(saved ?? 0);
  const [adds, setAdds] = useState<number[]>([]);
  const [custom, setCustom] = useState<string | null>(null);
  const { busy, error, setError, run } = useSaver(onClose);
  const goal = goals.water != null && goals.water > 0 ? goals.water : null;
  const changed = total !== (saved ?? 0) || (saved == null && total > 0);
  const max = METRICS.water.max;

  function changeDate(next: string) {
    setDate(next);
    setTotal(valueOf("water", next) ?? 0);
    setAdds([]);
    setCustom(null);
    setError("");
  }
  function add(amount: number) {
    tap();
    const next = Math.min(max, total + amount);
    setAdds((current) => [...current, next - total]);
    setTotal(next);
    setError("");
  }
  function undo() {
    const last = adds.at(-1);
    if (last == null) return;
    tap();
    setAdds((current) => current.slice(0, -1));
    setTotal((current) => Math.max(0, current - last));
  }
  const delta = total - (saved ?? 0);
  return (
    <Sheet
      title="Water"
      subtitle="Tap what you drank. Save when you’re done."
      onClose={onClose}
      busy={busy}
      footer={
        <Footer
          title={changed ? `Save ${healthFormat(total / 1000, 2)} L` : "Saved"}
          busy={busy}
          disabled={!changed}
          error={error}
          onSave={() => void run(() => onSave("water", date, total, ""))}
          onClear={saved != null ? () => void run(() => onSave("water", date, null, "")) : undefined}
        />
      }
    >
      <DayChips date={date} today={today} accent={accent} disabled={busy} onChange={changeDate} />
      <View className="mb-5 flex-row items-center gap-5">
        <Bottle ratio={total / (goal ?? 2500)} color={accent} />
        <View className="min-w-0 flex-1">
          <Eyebrow tone="muted">{date === today ? "Today’s total" : "Day total"}</Eyebrow>
          <View className="mt-1 flex-row items-end gap-1.5">
            <Txt className="font-display-black text-[64px] leading-[64px] text-ink">
              {healthFormat(total / 1000, 2)}
            </Txt>
            <Txt className="mb-2 font-display-heavy text-xl" style={{ color: accent }}>
              L
            </Txt>
          </View>
          <Txt className="mt-1 text-xs text-muted">
            {goal ? `of ${healthFormat(goal / 1000, 2)} L goal · ${Math.round((total / goal) * 100)}%` : "No daily goal set"}
          </Txt>
          {delta !== 0 && (
            <View
              className="mt-3 self-start rounded-full px-3 py-1.5"
              style={{ backgroundColor: `${accent}1F` }}
            >
              <Txt weight="semibold" className="text-[11px]" style={{ color: accent }}>
                {delta > 0 ? "+" : "−"}
                {Math.abs(delta).toLocaleString()} ml not saved
              </Txt>
            </View>
          )}
        </View>
      </View>
      {custom == null ? (
        <>
          <View className="flex-row flex-wrap justify-between gap-y-2.5">
            {CUPS.map((cup) => (
              <Pressable
                key={cup.amount}
                accessibilityRole="button"
                accessibilityLabel={`Add ${cup.label.toLowerCase()}, ${cup.amount} millilitres`}
                disabled={busy || total >= max}
                onPress={() => add(cup.amount)}
                className="min-h-[76px] flex-row items-center gap-3 rounded-[22px] bg-white/[0.05] px-4 active:bg-white/[0.1]"
                style={{ width: "48.5%" }}
              >
                <View
                  className="h-11 w-11 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: `${accent}1F` }}
                >
                  <MaterialCommunityIcons name={cup.icon} size={22} color={accent} />
                </View>
                <View className="min-w-0 flex-1">
                  <Txt className="font-display-heavy text-[22px] leading-6 text-ink">
                    +{cup.amount}
                    <Txt className="font-display text-sm text-muted"> ML</Txt>
                  </Txt>
                  <Txt numberOfLines={1} className="text-[11px] text-muted">
                    {cup.label}
                  </Txt>
                </View>
              </Pressable>
            ))}
          </View>
          <View className="mt-3 flex-row gap-2.5">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Undo last add"
              accessibilityState={{ disabled: !adds.length || busy }}
              disabled={!adds.length || busy}
              onPress={undo}
              className="min-h-12 flex-1 flex-row items-center justify-center gap-2 rounded-full border border-white/10"
              style={{ opacity: adds.length ? 1 : 0.4 }}
            >
              <MaterialCommunityIcons name="restore" size={18} color={C.ink} />
              <Txt weight="medium" className="text-xs">
                Undo
              </Txt>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Enter a custom amount"
              disabled={busy}
              onPress={() => setCustom("")}
              className="min-h-12 flex-1 flex-row items-center justify-center gap-2 rounded-full border border-white/10"
            >
              <MaterialCommunityIcons name="keyboard-outline" size={18} color={C.ink} />
              <Txt weight="medium" className="text-xs">
                Custom amount
              </Txt>
            </Pressable>
          </View>
        </>
      ) : (
        <View className="rounded-[26px] bg-white/[0.03] p-4">
          <Readout value={custom} unit="ml" prefix="+" accent={accent} size={56} label="Amount to add" />
          <View className="my-4">
            <NumberPad value={custom} onChange={setCustom} maxLength={5} accent={accent} />
          </View>
          <View className="flex-row gap-2.5">
            <Pressable
              accessibilityRole="button"
              onPress={() => setCustom(null)}
              className="min-h-12 flex-1 items-center justify-center rounded-full border border-white/10"
            >
              <Txt weight="medium" className="text-xs">
                Cancel
              </Txt>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !Number(custom) }}
              disabled={!Number(custom)}
              onPress={() => {
                add(Number(custom));
                setCustom(null);
              }}
              className="min-h-12 flex-1 items-center justify-center rounded-full"
              style={{ backgroundColor: Number(custom) ? accent : C.elevated }}
            >
              <Txt weight="semibold" className="text-xs" style={{ color: Number(custom) ? C.bg : C.muted }}>
                Add {custom ? `${Number(custom).toLocaleString()} ml` : ""}
              </Txt>
            </Pressable>
          </View>
        </View>
      )}
    </Sheet>
  );
}

/* --------------------------------------------------------------- steps */

export function StepsLogger(
  props: Common & { onAddSteps: (date: string, steps: number, notes: string) => Promise<void> },
) {
  const { today, goals, onClose, onSave, onAddSteps } = props;
  const accent = HEALTH.steps.color;
  const valueOf = useEntries(props.events);
  const [date, setDate] = useState(props.date);
  const saved = valueOf("steps", date);
  const [mode, setMode] = useState<"add" | "total">("add");
  const [entry, setEntry] = useState("");
  const { busy, error, setError, run } = useSaver(onClose);
  const goal = goals.steps != null && goals.steps > 0 ? goals.steps : null;
  const amount = entry ? Number(entry) : null;
  const projected = mode === "add" ? (saved ?? 0) + (amount ?? 0) : (amount ?? 0);
  const valid =
    amount != null &&
    Number.isInteger(amount) &&
    projected <= METRICS.steps.max &&
    (mode === "add" ? amount > 0 : amount !== saved);

  function switchMode(next: "add" | "total") {
    if (next === mode) return;
    setMode(next);
    setEntry(next === "total" && saved != null ? String(saved) : "");
    setError("");
  }
  function changeDate(next: string) {
    setDate(next);
    const nextSaved = valueOf("steps", next);
    setEntry(mode === "total" && nextSaved != null ? String(nextSaved) : "");
    setError("");
  }
  return (
    <Sheet
      title="Steps"
      subtitle="Add the walking your phone or watch missed."
      onClose={onClose}
      busy={busy}
      footer={
        <Footer
          title={
            mode === "add"
              ? `Add ${amount ? amount.toLocaleString() : ""} steps`
              : `Set total${amount != null ? ` · ${amount.toLocaleString()}` : ""}`
          }
          busy={busy}
          disabled={!valid}
          error={error}
          onSave={() =>
            void run(() =>
              mode === "add" ? onAddSteps(date, amount!, "") : onSave("steps", date, amount!, ""),
            )
          }
          onClear={
            mode === "total" && saved != null
              ? () => void run(() => onSave("steps", date, null, ""))
              : undefined
          }
        />
      }
    >
      <DayChips date={date} today={today} accent={accent} disabled={busy} onChange={changeDate} />
      <View className="mb-4 flex-row rounded-full bg-white/[0.05] p-1" accessibilityRole="tablist">
        {(
          [
            ["add", "Add extra"],
            ["total", "Edit day total"],
          ] as const
        ).map(([key, label]) => (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: mode === key }}
            onPress={() => switchMode(key)}
            className="min-h-11 flex-1 items-center justify-center rounded-full"
            style={{ backgroundColor: mode === key ? accent : "transparent" }}
          >
            <Txt weight="semibold" className="text-xs" style={{ color: mode === key ? C.bg : C.muted }}>
              {label}
            </Txt>
          </Pressable>
        ))}
      </View>
      <Readout
        value={entry}
        unit="steps"
        prefix={mode === "add" ? "+" : undefined}
        accent={accent}
        label={mode === "add" ? "Extra steps" : "Day total"}
      />
      <View className="mt-3 rounded-[22px] bg-white/[0.04] p-4">
        <View className="mb-2 flex-row items-baseline justify-between">
          <Txt className="text-xs text-muted">
            {mode === "add" ? `Saved ${(saved ?? 0).toLocaleString()} → new total` : "New total"}
          </Txt>
          <Txt className="font-display-heavy text-xl text-ink">
            {projected.toLocaleString()}
            {goal ? <Txt className="font-display text-sm text-muted"> / {goal.toLocaleString()}</Txt> : null}
          </Txt>
        </View>
        <ProgressFill ratio={goal ? projected / goal : 0} color={accent} height={6} />
      </View>
      {mode === "add" && (
        <View className="mt-3 flex-row gap-2">
          {[500, 1000, 2500, 5000].map((chunk) => (
            <Pressable
              key={chunk}
              accessibilityRole="button"
              accessibilityLabel={`Add ${chunk} steps`}
              disabled={busy}
              onPress={() => {
                tap();
                setEntry(String(Math.min(METRICS.steps.max, (amount ?? 0) + chunk)));
              }}
              className="min-h-11 flex-1 items-center justify-center rounded-full border"
              style={{ borderColor: `${accent}55` }}
            >
              <Txt weight="semibold" className="text-xs" style={{ color: accent }}>
                +{chunk >= 1000 ? `${chunk / 1000}k` : chunk}
              </Txt>
            </Pressable>
          ))}
        </View>
      )}
      <View className="mt-4">
        <NumberPad value={entry} onChange={(next) => { setEntry(next); setError(""); }} maxLength={6} accent={accent} disabled={busy} />
      </View>
      <Txt className="mt-3 text-center text-[11px] leading-5 text-muted">
        {mode === "add"
          ? "Automatic steps keep counting separately. Only add what wasn’t tracked."
          : "Replaces the saved total for this day."}
      </Txt>
    </Sheet>
  );
}

/* -------------------------------------------------------------- weight */

export function WeightLogger(props: Common & { unit: "kg" | "lb" }) {
  const { today, unit, onClose, onSave } = props;
  const accent = HEALTH.weight.color;
  const valueOf = useEntries(props.events);
  const entries = useMemo(() => latestMetrics(props.events), [props.events]);
  const [date, setDate] = useState(props.date);
  const saved = valueOf("weight", date);
  const previous =
    entries
      .filter((entry) => entry.metric === "weight" && entry.date < date && entry.value != null)
      .sort((a, b) => a.date.localeCompare(b.date))
      .at(-1) ?? null;
  const start = (kg: number | null) =>
    Math.round(weightValue(kg ?? previous?.value ?? (unit === "kg" ? 70 : weightKg(154, "lb")), unit) * 10) / 10;
  const [value, setValue] = useState(() => start(saved));
  const { busy, error, setError, run } = useSaver(onClose);
  const min = Math.ceil(weightValue(METRICS.weight.min, unit));
  const max = Math.floor(weightValue(METRICS.weight.max, unit));
  const diff = previous?.value != null ? value - weightValue(previous.value, unit) : null;
  const unchanged = saved != null && Math.abs(weightValue(saved, unit) - value) < 0.05;

  function changeDate(next: string) {
    setDate(next);
    setValue(start(valueOf("weight", next)));
    setError("");
  }
  return (
    <Sheet
      title="Weigh-in"
      subtitle="Drag the scale or type your exact weight."
      onClose={onClose}
      busy={busy}
      footer={
        <Footer
          title={unchanged ? "Saved" : `Save ${value.toFixed(1)} ${unit}`}
          busy={busy}
          disabled={unchanged}
          error={error}
          onSave={() => void run(() => onSave("weight", date, weightKg(value, unit), ""))}
          onClear={saved != null ? () => void run(() => onSave("weight", date, null, "")) : undefined}
        />
      }
    >
      <DayChips date={date} today={today} accent={accent} disabled={busy} onChange={changeDate} />
      <WeightPicker value={value} onChange={setValue} unit={unit} min={min} max={max} />
      <View className="mt-4 flex-row gap-3">
        <View className="min-w-0 flex-1 rounded-[22px] bg-white/[0.04] p-4">
          <Eyebrow tone="muted">Last weigh-in</Eyebrow>
          <Txt className="mt-2 font-display-heavy text-2xl text-ink">
            {previous?.value != null ? `${healthFormat(weightValue(previous.value, unit))} ${unit}` : "—"}
          </Txt>
          <Txt className="mt-0.5 text-[11px] text-muted">
            {previous ? dateLabel(previous.date) : "This will be your first"}
          </Txt>
        </View>
        <View className="min-w-0 flex-1 rounded-[22px] bg-white/[0.04] p-4">
          <Eyebrow tone="muted">Change</Eyebrow>
          <View className="mt-2 flex-row items-center gap-1">
            {diff != null && Math.abs(diff) >= 0.05 && (
              <MaterialCommunityIcons
                name={diff > 0 ? "arrow-up-bold" : "arrow-down-bold"}
                size={18}
                color={accent}
              />
            )}
            <Txt className="font-display-heavy text-2xl text-ink">
              {diff == null ? "—" : `${Math.abs(diff) < 0.05 ? "±0" : healthFormat(Math.abs(diff))} ${unit}`}
            </Txt>
          </View>
          <Txt className="mt-0.5 text-[11px] text-muted">Since last check-in</Txt>
        </View>
      </View>
      <Txt className="mt-4 text-center text-[11px] leading-5 text-muted">
        Weigh at the same time of day for the clearest trend.
      </Txt>
    </Sheet>
  );
}

/* ----------------------------------------------------------- nutrition */

export type NutritionField = "caloriesIn" | "protein" | "carbs" | "fat";
const FIELDS: { key: NutritionField; label: string; unit: string; color: string; decimals: number }[] = [
  { key: "caloriesIn", label: "Calories", unit: "kcal", color: C.brand, decimals: 0 },
  { key: "protein", label: "Protein", unit: "g", color: "#C5F460", decimals: 1 },
  { key: "carbs", label: "Carbs", unit: "g", color: "#5CB8FF", decimals: 1 },
  { key: "fat", label: "Fat", unit: "g", color: "#FF7A59", decimals: 1 },
];

export function NutritionLogger(
  props: Common & { initialField?: NutritionField; onFoodDiary?: (date: string) => void },
) {
  const { today, goals, onClose, onSave, onFoodDiary } = props;
  const valueOf = useEntries(props.events);
  const [date, setDate] = useState(props.date);
  const initial = (day: string) =>
    Object.fromEntries(
      FIELDS.map(({ key }) => {
        const saved = valueOf(key, day);
        return [key, saved == null ? "" : String(Math.round(saved * 10) / 10)];
      }),
    ) as Record<NutritionField, string>;
  const [original, setOriginal] = useState(() => initial(props.date));
  const [drafts, setDrafts] = useState(original);
  const [active, setActive] = useState<NutritionField>(props.initialField ?? "caloriesIn");
  const { busy, error, setError, run } = useSaver(onClose);
  const field = FIELDS.find((item) => item.key === active)!;
  const changed = FIELDS.filter(({ key }) => drafts[key] !== original[key]);
  const macroKcal = Math.round(
    (Number(drafts.protein) || 0) * 4 + (Number(drafts.carbs) || 0) * 4 + (Number(drafts.fat) || 0) * 9,
  );
  const goal = (key: NutritionField) => {
    const value = goals[key];
    return value != null && value > 0 ? value : null;
  };

  function changeDate(next: string) {
    const fresh = initial(next);
    setDate(next);
    setOriginal(fresh);
    setDrafts(fresh);
    setError("");
  }
  function save() {
    for (const { key, label } of changed) {
      const value = drafts[key] ? Number(drafts[key]) : null;
      if (value != null && !validMetric(key, value)) {
        setActive(key);
        setError(`Enter ${label.toLowerCase()} between ${METRICS[key].min} and ${METRICS[key].max} ${METRICS[key].unit}.`);
        return;
      }
    }
    void run(async () => {
      for (const { key } of changed) await onSave(key, date, drafts[key] ? Number(drafts[key]) : null, "");
    });
  }
  return (
    <Sheet
      title="Nutrition"
      subtitle="Your day’s totals: calories and macros."
      onClose={onClose}
      busy={busy}
      footer={
        <Footer
          title={changed.length ? `Save ${changed.length === 1 ? changed[0].label.toLowerCase() : "nutrition"}` : "Saved"}
          busy={busy}
          disabled={!changed.length}
          error={error}
          onSave={save}
        />
      }
    >
      <DayChips date={date} today={today} accent={C.brand} disabled={busy} onChange={changeDate} />
      <View className="mb-4 flex-row gap-2" accessibilityRole="tablist">
        {FIELDS.map((item) => {
          const selected = item.key === active;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="tab"
              accessibilityLabel={`${item.label}: ${drafts[item.key] || "not logged"} ${item.unit}`}
              accessibilityState={{ selected }}
              onPress={() => setActive(item.key)}
              className="min-h-[68px] min-w-0 flex-1 justify-center rounded-[20px] border px-2.5 py-2"
              style={{
                borderColor: selected ? item.color : "#FFFFFF10",
                backgroundColor: selected ? `${item.color}14` : "#FFFFFF08",
              }}
            >
              <View className="flex-row items-center gap-1.5">
                <View className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: item.color }} />
                <Txt numberOfLines={1} className="text-[10px] text-muted">
                  {item.label}
                </Txt>
              </View>
              <Txt numberOfLines={1} adjustsFontSizeToFit className="mt-1 font-display-heavy text-lg text-ink">
                {drafts[item.key] || "—"}
                <Txt className="font-display text-[11px] text-muted"> {item.unit}</Txt>
              </Txt>
            </Pressable>
          );
        })}
      </View>
      <Readout value={drafts[active]} unit={field.unit} accent={field.color} label={field.label} />
      <Txt className="mt-1 text-center text-[11px] text-muted">
        {goal(active) ? `Target ${goal(active)!.toLocaleString()} ${field.unit}` : `${field.label} for the day`}
      </Txt>
      {active === "caloriesIn" && macroKcal > 0 && Number(drafts.caloriesIn) !== macroKcal && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Use ${macroKcal} kilocalories from your macros`}
          onPress={() => setDrafts((current) => ({ ...current, caloriesIn: String(macroKcal) }))}
          className="mt-3 min-h-11 flex-row items-center justify-center gap-2 self-center rounded-full bg-brand/15 px-4"
        >
          <MaterialCommunityIcons name="lightning-bolt" size={16} color={C.brand} />
          <Txt weight="semibold" className="text-xs text-brand">
            Use {macroKcal.toLocaleString()} kcal from macros
          </Txt>
        </Pressable>
      )}
      <View className="mt-4">
        <NumberPad
          key={active}
          value={drafts[active]}
          onChange={(next) => {
            setDrafts((current) => ({ ...current, [active]: next }));
            setError("");
          }}
          decimals={field.decimals}
          maxLength={field.decimals ? 5 : 5}
          accent={field.color}
          disabled={busy}
        />
      </View>
      {onFoodDiary && (
        <Pressable
          accessibilityRole="button"
          onPress={() => onFoodDiary(date)}
          className="mt-4 min-h-12 flex-row items-center justify-center gap-2"
        >
          <MaterialCommunityIcons name="food-apple-outline" size={18} color={C.muted} />
          <Txt weight="medium" className="text-xs text-muted">
            Log individual meals in the food diary
          </Txt>
        </Pressable>
      )}
    </Sheet>
  );
}
