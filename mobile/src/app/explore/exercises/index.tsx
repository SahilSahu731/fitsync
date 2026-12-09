import React, { useCallback, useEffect, useRef, useState } from "react";

import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";

import { Image } from "expo-image";
import { FlashList, type FlashListRef } from "@shopify/flash-list";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";

import { MaterialCommunityIcons } from "@expo/vector-icons";

import { useSafeAreaInsets } from "react-native-safe-area-context";

import { C } from "@/src/constants/theme";
import { Txt } from "@/src/components/ui";
import { useSession } from "@/src/context/session";
import {
  filterCustomExercises,
  type ExerciseScope,
} from "@/src/features/exercises/custom-discovery";
import {
  clearPickerCache,
  loadCustomExerciseList,
  subscribePickerCache,
} from "@/src/features/exercises/picker-cache";

import {
  Exercise,
  ExerciseTaxonomies,
  getExercises,
  getTaxonomies,
  pretty,
} from "@/src/features/exercises/api";

type Option = {
  code: string;
  label: string;
};

type FilterKey = "category" | "muscle" | "equipment";

type Filters = Record<FilterKey, string>;

const EMPTY_FILTERS: Filters = {
  category: "",
  muscle: "",
  equipment: "",
};

const DROPDOWNS: {
  key: FilterKey;
  label: string;
  allLabel: string;
  pick: (tax: ExerciseTaxonomies) => Option[];
}[] = [
  {
    key: "category",
    label: "Category",
    allLabel: "All categories",
    pick: (tax) => tax.categories,
  },
  {
    key: "muscle",
    label: "Muscle",
    allLabel: "All muscles",
    pick: (tax) => tax.muscleGroups,
  },
  {
    key: "equipment",
    label: "Equipment",
    allLabel: "All equipment",
    pick: (tax) => tax.equipmentTypes,
  },
];

const PAGE_SIZE = 15;
const SIDE = 24;
const GAP = 12;

function PickerSheet({
  visible,
  title,
  options,
  value,
  loading,
  onSelect,
  onClose,
}: {
  visible: boolean;
  title: string;
  options: Option[];
  value: string;
  loading?: boolean;
  onSelect: (code: string) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View
        className="flex-1 justify-end"
        style={{
          backgroundColor: "rgba(0,0,0,0.6)",
        }}
      >
        <Pressable className="flex-1" onPress={onClose} />

        <View
          className="rounded-t-[28px] bg-bg"
          style={{
            maxHeight: "72%",
          }}
        >
          <View className="items-center pt-3">
            <View className="h-1 w-10 rounded-full bg-border" />
          </View>

          <Txt weight="semibold" className="px-6 pb-2 pt-4 text-[20px]">
            {title}
          </Txt>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingBottom: Math.max(insets.bottom, 16) + 8,
            }}
          >
            {loading && <ActivityIndicator className="my-8" color={C.ink} />}

            {options.map((option) => {
              const selected = option.code === value;

              return (
                <Pressable
                  key={option.code || "__all"}
                  onPress={() => onSelect(option.code)}
                  className="flex-row items-center justify-between px-6 py-4"
                >
                  <Txt
                    weight={selected ? "bold" : "medium"}
                    className={`text-[15px] ${selected ? "text-ink" : "text-ink"}`}
                  >
                    {option.label}
                  </Txt>

                  {selected && <MaterialCommunityIcons name="check" size={20} color={C.ink} />}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function levelOf(difficulty: string) {
  const value = (difficulty || "").toLowerCase();

  if (value.includes("begin") || value.includes("easy")) {
    return 1;
  }

  if (value.includes("inter") || value.includes("med")) {
    return 2;
  }

  if (value.includes("adv") || value.includes("hard") || value.includes("expert")) {
    return 3;
  }

  return 1;
}

function LevelBars({ difficulty }: { difficulty: string }) {
  const level = levelOf(difficulty);

  return (
    <View className="flex-row items-end" style={{ gap: 3 }}>
      {[1, 2, 3].map((n) => (
        <View
          key={n}
          style={{
            width: 4,
            height: 5 + n * 4,
            borderRadius: 2,
            backgroundColor: n <= level ? C.brand : "rgba(255,255,255,0.28)",
          }}
        />
      ))}
    </View>
  );
}

// Memoised so recycled cells re-render only when their exercise changes.
const ExerciseCard = React.memo(function ExerciseCard({
  exercise,
  width,
  onOpen,
}: {
  exercise: Exercise;
  width: number;
  onOpen: (id: string) => void;
}) {
  const onPress = () => onOpen(exercise.id);
  const image = exercise.media.find((media) => media.kind === "image");

  const muscles = exercise.primaryMuscles.map(pretty).join(", ") || exercise.regionLabel;

  return (
    <Pressable
      onPress={onPress}
      style={{ width }}
      className="mb-3 overflow-hidden rounded-3xl bg-panel"
    >
      <View
        className="items-center justify-center bg-elevated"
        style={{
          height: width * 1.05,
        }}
      >
        {image ? (
          <Image
            source={{
              uri: image.url,
            }}
            style={{
              width: "100%",
              height: "100%",
            }}
            contentFit="cover"
            transition={200}
            recyclingKey={exercise.id}
            cachePolicy="memory-disk"
          />
        ) : (
          <MaterialCommunityIcons name="dumbbell" size={38} color={C.ink} />
        )}

        <View
          className="absolute right-2.5 top-2.5 rounded-full px-2.5 py-2"
          style={{
            backgroundColor: "rgba(0,0,0,0.55)",
          }}
        >
          <LevelBars difficulty={exercise.difficulty} />
        </View>
        {exercise.isCustom && (
          <View className="absolute bottom-2.5 left-2.5 rounded-full bg-ink px-3 py-1.5">
            <Txt weight="semibold" className="text-[10px] text-bg">
              MY EXERCISE
            </Txt>
          </View>
        )}
      </View>

      <View className="px-3 pb-3 pt-2.5">
        <Txt weight="semibold" numberOfLines={2} className="text-[15px] leading-5">
          {exercise.name}
        </Txt>

        <Txt numberOfLines={1} className="mt-1 text-[11px] text-muted">
          {muscles}
        </Txt>

        {exercise.status !== "published" && (
          <Txt weight="semibold" className="mt-1 text-[11px] text-ink">
            {pretty(exercise.status)}
          </Txt>
        )}
      </View>
    </Pressable>
  );
});

export default function LibraryScreen() {
  const { user } = useSession();
  return <OwnedLibraryScreen key={user?.id ?? "guest"} ownerId={user?.id ?? ""} />;
}

function OwnedLibraryScreen({ ownerId }: { ownerId: string }) {
  const router = useRouter();
  const params = useLocalSearchParams<{ scope?: string; q?: string }>();
  const [scope, setScope] = useState<ExerciseScope>(params.scope === "custom" ? "custom" : "all");

  const { width: screenWidth } = useWindowDimensions();

  const cardWidth = Math.floor((screenWidth - SIDE * 2 - GAP) / 2);

  const [tax, setTax] = useState<ExerciseTaxonomies | null>(null);

  const [search, setSearch] = useState(params.q ?? "");
  const [query, setQuery] = useState(params.q ?? "");

  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);

  const [openPicker, setOpenPicker] = useState<FilterKey | null>(null);

  const [page, setPage] = useState(1);

  const [items, setItems] = useState<Exercise[]>([]);

  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [refreshKey, setRefreshKey] = useState(0);

  const pending = useRef(false);
  const loadedPage = useRef(0);
  const lastQuery = useRef("");

  const list = useRef<FlashListRef<Exercise>>(null);
  const openExercise = useCallback(
    (id: string) => router.push({ pathname: "/exercise/[id]", params: { id } }),
    [router],
  );

  const [hasMore, setHasMore] = useState(false);

  const queryKey = JSON.stringify([query, filters, scope, ownerId, refreshKey]);

  const refresh = useCallback(() => {
    setPage(1);
    setRefreshKey((value) => value + 1);
  }, []);

  useEffect(() => subscribePickerCache(refresh), [refresh]);
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  useEffect(() => {
    // A link from the custom library can open this screen directly on My exercises.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setScope(params.scope === "custom" ? "custom" : "all");
  }, [params.scope]);

  useEffect(() => {
    let active = true;

    getTaxonomies()
      .then((value) => {
        if (active) {
          setTax(value);
        }
      })
      .catch((e) => {
        if (active) {
          setError(e.message);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      setQuery(search.trim());
    }, 350);

    return () => clearTimeout(id);
  }, [search]);

  useEffect(() => {
    let active = true;

    pending.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);

    if (lastQuery.current !== queryKey) {
      lastQuery.current = queryKey;
      loadedPage.current = 0;

      setItems([]);
      setTotal(0);
      setHasMore(false);

      list.current?.scrollToOffset({
        offset: 0,
        animated: false,
      });

      if (page !== 1) {
        setPage(1);

        return () => {
          active = false;
          pending.current = false;
        };
      }
    }

    setError("");

    const params = {
      q: query,
      category: filters.category,
      muscle: filters.muscle,
      equipment: filters.equipment,
      bodyRegion: "",
      page,
      pageSize: PAGE_SIZE,
    } as Parameters<typeof getExercises>[0];

    const request =
      scope === "custom"
        ? loadCustomExerciseList(ownerId).then((owned) => {
            const matching = filterCustomExercises(owned, query, filters);
            return {
              items: matching.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
              total: matching.length,
              page,
              pageSize: PAGE_SIZE,
            };
          })
        : getExercises(params);

    request
      .then((res) => {
        if (!active) {
          return;
        }

        setItems((previous) => {
          if (page === 1) {
            return res.items;
          }

          const seen = new Set(previous.map((item) => item.id));

          return [...previous, ...res.items.filter((item) => !seen.has(item.id))];
        });

        loadedPage.current = page;

        setTotal(res.total);

        setHasMore(res.items.length > 0 && res.page * res.pageSize < res.total);
      })
      .catch((e) => {
        if (active) {
          setError(e.message);
        }
      })
      .finally(() => {
        if (active) {
          pending.current = false;
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [query, filters, page, refreshKey, queryKey, scope, ownerId]);

  const setFilter = useCallback((key: FilterKey, code: string) => {
    setFilters((previous) => ({
      ...previous,
      [key]: code,
    }));

    setPage(1);
    setOpenPicker(null);
  }, []);

  const clearAll = () => {
    setFilters(EMPTY_FILTERS);
    setSearch("");
    setQuery("");
    setPage(1);
  };

  const loadMore = () => {
    if (
      pending.current ||
      loading ||
      error ||
      !hasMore ||
      loadedPage.current !== page ||
      lastQuery.current !== queryKey
    ) {
      return;
    }

    pending.current = true;

    setPage((previous) => previous + 1);
  };

  const sortLabel = "A to Z";

  const hasFilters = Object.values(filters).some(Boolean);

  const activeDropdown = DROPDOWNS.find((item) => item.key === openPicker);

  const header = (
    <View
      className="pb-3 pt-7"
      style={{
        paddingHorizontal: SIDE,
      }}
    >
      <View className="flex-row items-center gap-4">
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className="h-10 w-10 items-center justify-center rounded-full bg-panel"
        >
          <MaterialCommunityIcons name="arrow-left" size={22} color={C.ink} />
        </Pressable>

        <Txt weight="semibold" className="flex-1 text-[28px] leading-9">
          Exercise library
        </Txt>
      </View>

      <View className="mt-5 flex-row items-center gap-3">
        <View className="flex-1 flex-row rounded-full bg-panel p-1">
          {(
            [
              ["all", "All exercises"],
              ["custom", "My exercises"],
            ] as const
          ).map(([value, label]) => (
            <Pressable
              key={value}
              accessibilityRole="tab"
              accessibilityState={{ selected: scope === value }}
              onPress={() => {
                setScope(value);
                setPage(1);
              }}
              className={`min-h-12 flex-1 items-center justify-center rounded-full px-2 ${scope === value ? "bg-ink" : ""}`}
            >
              <Txt
                weight="semibold"
                className={`text-xs ${scope === value ? "text-bg" : "text-muted"}`}
              >
                {label}
              </Txt>
            </Pressable>
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Manage custom exercises"
          onPress={() => router.push("/exercises/custom")}
          className="h-14 w-14 items-center justify-center rounded-full bg-panel"
        >
          <MaterialCommunityIcons name="playlist-edit" size={26} color={C.ink} />
        </Pressable>
      </View>
      {scope === "custom" && (
        <Txt className="mt-3 text-xs leading-5 text-muted">
          Your active custom exercises. Select one to see its movement guide.
        </Txt>
      )}

      <View className="mt-5 flex-row items-center" style={{ gap: 10 }}>
        <View className="flex-1 flex-row items-center rounded-2xl bg-panel px-4">
          <MaterialCommunityIcons name="magnify" color="white" size={22} />

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search exercises"
            accessibilityLabel="Search exercise library"
            placeholderTextColor={C.muted}
            returnKeyType="search"
            autoCorrect={false}
            className="font-sans ml-3 h-14 flex-1 text-lg text-white"
            style={{
              fontFamily: "GoogleSans_400Regular",
            }}
          />

          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")} hitSlop={10}>
              <MaterialCommunityIcons name="close-circle" color={C.muted} size={18} />
            </Pressable>
          )}
        </View>
      </View>

      <View className="mt-3 flex-row" style={{ gap: 8 }}>
        {DROPDOWNS.map((item) => {
          const code = filters[item.key];

          const selectedLabel = tax
            ? (item.pick(tax).find((option) => option.code === code)?.label ??
              (code ? pretty(code) : ""))
            : "";

          return (
            <Pressable
              key={item.key}
              onPress={() => setOpenPicker(item.key)}
              className="h-12 flex-1 flex-row items-center justify-between rounded-xl bg-panel px-3"
            >
              <Txt
                weight="semibold"
                numberOfLines={1}
                className={`mr-1 flex-1 text-[13px] ${code ? "text-ink" : "text-ink"}`}
              >
                {selectedLabel || item.label}
              </Txt>

              <MaterialCommunityIcons
                name="chevron-down"
                size={18}
                color={code ? C.brand : C.muted}
              />
            </Pressable>
          );
        })}
      </View>

      <View className="mt-4 flex-row items-center justify-between">
        <View className="flex-row items-center" style={{ gap: 14 }}>
          {hasFilters && (
            <Pressable
              onPress={() => {
                setFilters(EMPTY_FILTERS);

                setPage(1);
              }}
              hitSlop={8}
            >
              <Txt weight="medium" className="text-sm text-ink">
                Clear filters
              </Txt>
            </Pressable>
          )}

          <Txt className="text-sm text-muted">{sortLabel}</Txt>
        </View>
      </View>
    </View>
  );

  const footer = (
    <View className="items-center pb-14 pt-2">
      {loading && <ActivityIndicator className="my-6" color={C.ink} />}

      {!loading && !error && items.length > 0 && (
        <Txt className="text-sm text-muted">
          {hasMore ? `Showing ${items.length} of ${total}` : "All exercises loaded"}
        </Txt>
      )}

      {error ? (
        <View
          className="rounded-2xl bg-panel p-4"
          style={{
            marginHorizontal: SIDE,
            alignSelf: "stretch",
          }}
        >
          <Txt>{error}</Txt>

          <Pressable onPress={() => setRefreshKey((value) => value + 1)}>
            <Txt weight="semibold" className="mt-3 text-ink">
              Try again
            </Txt>
          </Pressable>
        </View>
      ) : null}
    </View>
  );

  const empty =
    !loading && !error ? (
      <View className="items-center px-10 py-14">
        <Image
          source={require("../../../../assets/images/not-found.jpg")}
          style={{
            width: 280,
            height: 190,
            borderRadius: 30,
          }}
          contentFit="contain"
          onError={(error) => console.log("Image error:", error)}
        />

        <Txt weight="semibold" className="mt-4 text-center text-xl">
          {scope === "custom" && !query && !hasFilters ? "Make it your own" : "No exercises match"}
        </Txt>

        <Txt className="mt-1 text-center text-sm text-muted">
          {scope === "custom" && !query && !hasFilters
            ? "Add your own movements to your library, then use them in workouts and routines."
            : "Try a different search or remove a filter."}
        </Txt>

        <Pressable
          onPress={
            scope === "custom" && !query && !hasFilters
              ? () => router.push("/exercises/custom")
              : clearAll
          }
          className="mt-5 rounded-full bg-ink px-5 py-3.5"
        >
          <Txt weight="semibold" className="text-sm text-bg">
            {scope === "custom" && !query && !hasFilters
              ? "Build my library"
              : "Clear search and filters"}
          </Txt>
        </Pressable>
      </View>
    ) : null;

  return (
    <View className="mb-10 flex-1 bg-bg">
      <FlashList
        ref={list}
        data={items}
        keyExtractor={(item) => item.id}
        numColumns={2}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        ListEmptyComponent={empty}
        onEndReached={loadMore}
        refreshing={loading && page === 1 && items.length > 0}
        onRefresh={() => clearPickerCache()}
        onEndReachedThreshold={0.1}
        renderItem={({ item, index }) => (
          // FlashList has no column wrapper, so each cell pads toward the gutter.
          <View
            style={{
              alignItems: index % 2 ? "flex-start" : "flex-end",
              paddingLeft: index % 2 ? GAP / 2 : SIDE,
              paddingRight: index % 2 ? SIDE : GAP / 2,
            }}
          >
            <ExerciseCard exercise={item} width={cardWidth} onOpen={openExercise} />
          </View>
        )}
      />

      <PickerSheet
        visible={!!activeDropdown}
        title={activeDropdown?.label ?? ""}
        loading={!tax}
        options={
          activeDropdown && tax
            ? [
                {
                  code: "",
                  label: activeDropdown.allLabel,
                },
                ...activeDropdown.pick(tax),
              ]
            : []
        }
        value={activeDropdown ? filters[activeDropdown.key] : ""}
        onSelect={(code) => activeDropdown && setFilter(activeDropdown.key, code)}
        onClose={() => setOpenPicker(null)}
      />
    </View>
  );
}
