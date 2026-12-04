import React, { memo, useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  FadeInDown,
  FadeInUp,
  FadeOutUp,
  LinearTransition,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { t } from "../i18n/strings";
import { useDirection } from "../hooks/useDirection";
import { useTheme } from "../theme";
import SkeletonBlock from "../components/SkeletonBlock";
import PressableScale from "../components/PressableScale";

const utilities = ["electricity", "gas", "water"];
const filters = ["all", ...utilities];
const durationChoices = [15, 30, 60, 90, 120];
const utilityGlyphs = { electricity: "ϟ", gas: "◉", water: "≈" };

export function TasksScreen({ tasks = [], onAdd, onEdit, onDelete, language = "en", loading = false }) {
  const { colors, spacing, radius, typography, shadow } = useTheme();
  const direction = useDirection(language);
  const reduceMotion = useReducedMotion();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sheetVisible, setSheetVisible] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [filterWidth, setFilterWidth] = useState(0);
  const filterPosition = useSharedValue(0);
  const searchFocus = useSharedValue(0);

  const styles = useMemo(
    () => createStyles(colors, spacing, radius, typography, shadow, direction),
    [colors, spacing, radius, typography, shadow, direction.rtl],
  );
  const filteredTasks = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return tasks.filter((task) => {
      const matchesUtility = filter === "all" || task.needs?.includes(filter);
      return matchesUtility && (!query || task.name.toLocaleLowerCase().includes(query));
    });
  }, [tasks, filter, search]);

  useEffect(() => {
    if (!filterWidth) return;
    const selectedIndex = filters.indexOf(filter);
    const visualIndex = direction.rtl ? filters.length - 1 - selectedIndex : selectedIndex;
    const destination = visualIndex * ((filterWidth - 8) / filters.length);
    filterPosition.value = reduceMotion
      ? destination
      : withSpring(destination, { damping: 20, stiffness: 180 });
  }, [direction.rtl, filter, filterPosition, filterWidth, reduceMotion]);

  const highlightStyle = useAnimatedStyle(() => ({
    width: filterWidth ? (filterWidth - 8) / filters.length : 0,
    transform: [{ translateX: filterPosition.value }],
  }));
  const searchStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + searchFocus.value * 0.015 }],
  }));

  const requestDelete = useCallback(
    (task) => {
      Alert.alert(t("tasks.deleteConfirmTitle", language), t("tasks.deleteConfirmBody", language), [
        { text: t("tasks.cancel", language), style: "cancel" },
        { text: t("tasks.delete", language), style: "destructive", onPress: () => onDelete(task.id) },
      ]);
    },
    [language, onDelete],
  );

  const openAdd = () => {
    setEditingTask(null);
    setSheetVisible(true);
  };
  const openEdit = (task) => {
    setEditingTask(task);
    setSheetVisible(true);
  };

  const submitTask = (taskValues) => {
    if (editingTask) {
      onEdit(editingTask.id, taskValues);
    } else {
      onAdd({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, ...taskValues });
    }
    setSheetVisible(false);
  };

  const renderTask = useCallback(
    ({ item, index }) => (
      <TaskRow
        task={item}
        index={index}
        language={language}
        colors={colors}
        styles={styles}
        direction={direction}
        reduceMotion={reduceMotion}
        onEdit={() => openEdit(item)}
        onDelete={() => requestDelete(item)}
      />
    ),
    [colors, direction, language, reduceMotion, requestDelete, styles],
  );

  const filterLabel = (value) => (value === "all" ? t("tasks.filterAll", language) : t(`utilities.${value}`, language));

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>{t("tasks.title", language)}</Text>
          <View style={styles.countRow}>
            <Animated.Text
              key={tasks.length}
              entering={reduceMotion ? undefined : FadeInUp.duration(220)}
              style={styles.count}
            >
              {tasks.length}
            </Animated.Text>
            <Text style={styles.countLabel}>{t("tasks.count", language)}</Text>
          </View>
        </View>
      </View>

      <Animated.View style={[styles.searchWrap, searchStyle]}>
        <Text style={styles.searchGlyph} accessibilityElementsHidden>
          ⌕
        </Text>
        <TextInput
          accessibilityLabel={t("tasks.search", language)}
          onBlur={() => {
            searchFocus.value = withTiming(0, { duration: reduceMotion ? 0 : 160 });
          }}
          onChangeText={setSearch}
          onFocus={() => {
            searchFocus.value = withTiming(1, { duration: reduceMotion ? 0 : 160 });
          }}
          placeholder={t("tasks.search", language)}
          placeholderTextColor={colors.muted}
          returnKeyType="search"
          style={styles.searchInput}
          textAlign={direction.textAlign}
          value={search}
        />
        {search ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t("tasks.clearSearch", language)}
            onPress={() => setSearch("")}
            style={styles.clearSearch}
          >
            <Text style={styles.clearGlyph}>×</Text>
          </PressableScale>
        ) : null}
      </Animated.View>

      <View
        accessibilityRole="tablist"
        onLayout={(event) => setFilterWidth(event.nativeEvent.layout.width)}
        style={styles.filterTrack}
      >
        <Animated.View pointerEvents="none" style={[styles.filterHighlight, highlightStyle]} />
        {filters.map((value) => (
          <PressableScale
            key={value}
            accessibilityRole="tab"
            accessibilityState={{ selected: filter === value }}
            onPress={() => setFilter(value)}
            style={styles.filterChip}
          >
            <Text numberOfLines={1} style={[styles.filterText, filter === value && styles.filterTextActive]}>
              {filterLabel(value)}
            </Text>
          </PressableScale>
        ))}
      </View>

      <FlatList
        contentContainerStyle={[
          styles.listContent,
          filteredTasks.length === 0 && styles.listEmptyContent,
          { paddingBottom: 112 },
        ]}
        data={loading ? [] : filteredTasks}
        initialNumToRender={12}
        keyExtractor={(task) => String(task.id)}
        itemLayoutAnimation={reduceMotion ? undefined : LinearTransition.springify().damping(22)}
        keyboardShouldPersistTaps="handled"
        maxToRenderPerBatch={16}
        removeClippedSubviews={Platform.OS === "android"}
        renderItem={renderTask}
        showsVerticalScrollIndicator={false}
        windowSize={9}
        ListEmptyComponent={
          loading ? (
            <TaskSkeleton styles={styles} language={language} />
          ) : (
            <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(320)} style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Text style={styles.emptyGlyph}>✦</Text>
            </View>
            <Text style={styles.emptyTitle}>
              {tasks.length === 0 ? t("tasks.emptyTitle", language) : t("tasks.noResults", language)}
            </Text>
            {tasks.length === 0 ? <Text style={styles.emptyBody}>{t("tasks.emptyBody", language)}</Text> : null}
            </Animated.View>
          )
        }
      />

      <PressableScale
        accessibilityLabel={t("tasks.add", language)}
        onPress={openAdd}
        style={[styles.floatingAdd, { bottom: spacing.md }]}
      >
        <Text style={styles.floatingGlyph}>+</Text>
        <Text style={styles.floatingText}>{t("tasks.add", language)}</Text>
      </PressableScale>

      <TaskSheet
        visible={sheetVisible}
        task={editingTask}
        language={language}
        colors={colors}
        styles={styles}
        direction={direction}
        reduceMotion={reduceMotion}
        onClose={() => setSheetVisible(false)}
        onSubmit={submitTask}
      />
    </View>
  );
}

function TaskSkeleton({ styles, language }) {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={t("common.loading", language)} style={styles.skeletonList}>
      {[0, 1, 2].map((item) => (
        <View key={item} style={styles.skeletonCard}>
          <View style={styles.skeletonTop}>
            <SkeletonBlock style={styles.skeletonTitle} />
            <SkeletonBlock style={styles.skeletonDuration} />
          </View>
          <View style={styles.skeletonBadges}>
            <SkeletonBlock style={styles.skeletonBadge} />
            <SkeletonBlock style={styles.skeletonBadgeShort} />
          </View>
        </View>
      ))}
    </View>
  );
}

const TaskRow = memo(function TaskRow({
  task,
  index,
  language,
  colors,
  styles,
  direction,
  reduceMotion,
  onEdit,
  onDelete,
}) {
  const swipeX = useSharedValue(0);
  const rowAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: swipeX.value }],
  }));
  const swipe = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .failOffsetY([-14, 14])
    .onUpdate((event) => {
      const distance = event.translationX;
      swipeX.value = direction.rtl ? Math.max(0, distance) : Math.min(0, distance);
    })
    .onEnd((event) => {
      const shouldDelete = event.translationX * direction.swipeSign < -96;
      swipeX.value = reduceMotion ? withTiming(0, { duration: 0 }) : withSpring(0, { damping: 18, stiffness: 210 });
      if (shouldDelete) runOnJS(onDelete)();
    });

  return (
    <Animated.View
      entering={reduceMotion ? undefined : FadeInDown.delay(Math.min(index * 28, 240)).duration(360)}
      exiting={reduceMotion ? undefined : FadeOutUp.duration(220)}
      layout={reduceMotion ? undefined : LinearTransition.springify().damping(22)}
      style={styles.rowContainer}
    >
      <View style={[styles.swipeDeleteBackground, direction.rtl ? styles.swipeBackgroundRtl : styles.swipeBackgroundLtr]}>
        <Text style={styles.swipeDeleteText}>{t("tasks.swipeDelete", language)}</Text>
      </View>
      <GestureDetector gesture={swipe}>
        <Animated.View style={rowAnimatedStyle}>
          <View style={styles.taskCard}>
            <PressableScale
              accessibilityLabel={`${t("tasks.edit", language)} ${task.name}`}
              onPress={onEdit}
              style={styles.taskMain}
            >
              <View style={styles.taskTopline}>
                <Text numberOfLines={2} style={styles.taskName}>
                  {task.name}
                </Text>
                <View style={styles.durationPill}>
                  <Text style={styles.durationText}>{formatDuration(task.durationMinutes, language)}</Text>
                </View>
              </View>
              <View style={[styles.badgeRow, { flexDirection: direction.rowDirection }]}>
                {task.needs?.map((utility) => {
                  const utilityColor = colors.utilities[utility];
                  if (!utilityColor) return null;
                  return (
                    <View key={utility} style={[styles.utilityBadge, { backgroundColor: utilityColor.tint }]}>
                      <Text
                        style={[
                          styles.utilityGlyph,
                          {
                            color: utilityColor.color,
                            transform: direction.rtl && utility === "electricity" ? [{ scaleX: -1 }] : undefined,
                          },
                        ]}
                      >
                        {utilityGlyphs[utility]}
                      </Text>
                      <Text style={[styles.utilityText, { color: utilityColor.color }]}>
                        {t(`utilities.${utility}`, language)}
                      </Text>
                    </View>
                  );
                })}
              </View>
              {task.plannedAt ? (
                <Text style={styles.plannedAt}>
                  {t("tasks.plannedAt", language)} · {task.plannedAt}
                </Text>
              ) : null}
            </PressableScale>
            <PressableScale
              accessibilityLabel={`${t("tasks.delete", language)} ${task.name}`}
              onPress={onDelete}
              style={styles.deleteButton}
            >
              <Text style={styles.deleteGlyph}>×</Text>
            </PressableScale>
          </View>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
});

function TaskSheet({ visible, task, language, colors, styles, direction, reduceMotion, onClose, onSubmit }) {
  const { height } = Dimensions.get("window");
  const insets = useSafeAreaInsets();
  const [name, setName] = useState("");
  const [duration, setDuration] = useState(30);
  const [needs, setNeeds] = useState([]);
  const [plannedAt, setPlannedAt] = useState("");
  const [errors, setErrors] = useState({});
  const sheetY = useSharedValue(height);
  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: sheetY.value }] }));

  useEffect(() => {
    if (!visible) return;
    setName(task?.name ?? "");
    setDuration(task?.durationMinutes ?? 30);
    setNeeds(task?.needs ? [...task.needs] : []);
    setPlannedAt(task?.plannedAt ?? "");
    setErrors({});
    sheetY.value = reduceMotion ? withTiming(0, { duration: 0 }) : withSpring(0, { damping: 24, stiffness: 190 });
  }, [reduceMotion, sheetY, task, visible]);

  const closeSheet = () => {
    sheetY.value = reduceMotion ? withTiming(height, { duration: 0 }) : withTiming(height, { duration: 220 });
    setTimeout(onClose, reduceMotion ? 0 : 180);
  };
  const drag = Gesture.Pan()
    .activeOffsetY(10)
    .onUpdate((event) => {
      sheetY.value = Math.max(0, event.translationY);
    })
    .onEnd((event) => {
      if (event.translationY > 130) runOnJS(closeSheet)();
      else {
        sheetY.value = reduceMotion ? withTiming(0, { duration: 0 }) : withSpring(0, { damping: 22, stiffness: 210 });
      }
    });

  const toggleNeed = (utility) => {
    setNeeds((current) =>
      current.includes(utility) ? current.filter((value) => value !== utility) : [...current, utility],
    );
    setErrors((current) => ({ ...current, needs: undefined }));
  };
  const save = () => {
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = t("tasks.nameRequired", language);
    if (duration < 5) nextErrors.duration = t("tasks.durationRequired", language);
    if (!needs.length) nextErrors.needs = t("tasks.needsRequired", language);
    const normalizedPlannedAt = plannedAt.trim().replace(" ", "T");
    if (normalizedPlannedAt && !isValidPlannedAt(normalizedPlannedAt)) {
      nextErrors.plannedAt = t("tasks.plannedAtInvalid", language);
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    onSubmit({
      name: name.trim(),
      durationMinutes: duration,
      needs,
      plannedAt: normalizedPlannedAt || null,
    });
  };

  return (
    <Modal animationType="none" onRequestClose={closeSheet} statusBarTranslucent transparent visible={visible}>
      <View style={styles.modalRoot}>
        <PressableScale
          accessibilityLabel={t("tasks.cancel", language)}
          onPress={closeSheet}
          style={styles.backdrop}
        />
        <Animated.View style={[styles.sheet, { paddingBottom: Math.max(20, insets.bottom) }, sheetStyle]}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.sheetKeyboard}>
            <GestureDetector gesture={drag}>
              <View style={styles.sheetHandleWrap}>
                <View style={styles.sheetHandle} />
              </View>
            </GestureDetector>
              <View style={[styles.sheetHeader, { flexDirection: direction.rowDirection }]}>
                <Text style={styles.sheetTitle}>{t(task ? "tasks.edit" : "tasks.add", language)}</Text>
                <PressableScale accessibilityLabel={t("tasks.cancel", language)} onPress={closeSheet} style={styles.sheetClose}>
                  <Text style={styles.sheetCloseGlyph}>×</Text>
                </PressableScale>
              </View>
              <ScrollView
                contentContainerStyle={styles.sheetContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                <FormLabel text={t("tasks.name", language)} styles={styles} direction={direction} />
                <TextInput
                  accessibilityLabel={t("tasks.name", language)}
                  onChangeText={(value) => {
                    setName(value);
                    setErrors((current) => ({ ...current, name: undefined }));
                  }}
                  placeholder={t("tasks.namePlaceholder", language)}
                  placeholderTextColor={colors.muted}
                  style={[styles.input, direction.rtl && styles.inputRtl]}
                  textAlign={direction.textAlign}
                  value={name}
                />
                {errors.name ? <FieldError message={errors.name} styles={styles} direction={direction} /> : null}

                <FormLabel text={t("tasks.duration", language)} styles={styles} direction={direction} />
                <View style={[styles.durationChoices, { flexDirection: direction.rowDirection }]}>
                  {durationChoices.map((minutes) => (
                    <PressableScale
                      key={minutes}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: duration === minutes }}
                      onPress={() => setDuration(minutes)}
                      style={[styles.durationChoice, duration === minutes && styles.durationChoiceActive]}
                    >
                      <Text style={[styles.durationChoiceText, duration === minutes && styles.durationChoiceTextActive]}>
                        {minutes}
                      </Text>
                    </PressableScale>
                  ))}
                </View>
                <View style={[styles.stepperRow, { flexDirection: direction.rowDirection }]}>
                  <Text style={styles.stepperLabel}>{t("tasks.customDuration", language)}</Text>
                  <View style={[styles.stepperControls, { flexDirection: direction.rowDirection }]}>
                    <PressableScale
                      accessibilityLabel={t("tasks.decreaseDuration", language)}
                      onPress={() => setDuration((value) => Math.max(5, value - 5))}
                      style={styles.stepperButton}
                    >
                      <Text style={styles.stepperGlyph}>−</Text>
                    </PressableScale>
                    <Text style={styles.stepperValue}>
                      {duration} {t("units.minuteShort", language)}
                    </Text>
                    <PressableScale
                      accessibilityLabel={t("tasks.increaseDuration", language)}
                      onPress={() => setDuration((value) => value + 5)}
                      style={styles.stepperButton}
                    >
                      <Text style={styles.stepperGlyph}>+</Text>
                    </PressableScale>
                  </View>
                </View>
                {errors.duration ? <FieldError message={errors.duration} styles={styles} direction={direction} /> : null}

                <FormLabel text={t("tasks.needs", language)} styles={styles} direction={direction} />
                <View style={[styles.utilityTiles, { flexDirection: direction.rowDirection }]}>
                  {utilities.map((utility) => {
                    const selected = needs.includes(utility);
                    const utilityColor = colors.utilities[utility];
                    return (
                      <PressableScale
                        key={utility}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: selected }}
                        onPress={() => toggleNeed(utility)}
                        style={[
                          styles.utilityTile,
                          selected && { borderColor: utilityColor.color, backgroundColor: utilityColor.tint },
                        ]}
                      >
                        <Text
                          style={[
                            styles.tileGlyph,
                            {
                              color: utilityColor.color,
                              transform: direction.rtl && utility === "electricity" ? [{ scaleX: -1 }] : undefined,
                            },
                          ]}
                        >
                          {utilityGlyphs[utility]}
                        </Text>
                        <Text style={[styles.tileText, selected && { color: utilityColor.color }]}>
                          {t(`utilities.${utility}`, language)}
                        </Text>
                      </PressableScale>
                    );
                  })}
                </View>
                {errors.needs ? <FieldError message={errors.needs} styles={styles} direction={direction} /> : null}

                <FormLabel text={t("tasks.plannedAt", language)} styles={styles} direction={direction} />
                <TextInput
                  accessibilityLabel={t("tasks.plannedTimeAccessibility", language)}
                  onChangeText={(value) => {
                    setPlannedAt(value);
                    setErrors((current) => ({ ...current, plannedAt: undefined }));
                  }}
                  placeholder={t("tasks.plannedAtPlaceholder", language)}
                  placeholderTextColor={colors.muted}
                  style={[styles.input, direction.rtl && styles.inputRtl]}
                  textAlign={direction.textAlign}
                  value={plannedAt}
                />
                {errors.plannedAt ? <FieldError message={errors.plannedAt} styles={styles} direction={direction} /> : null}

                <PressableScale accessibilityLabel={t("tasks.save", language)} onPress={save} style={styles.saveButton}>
                  <Text style={styles.saveButtonText}>{t("tasks.save", language)}</Text>
                </PressableScale>
              </ScrollView>
          </KeyboardAvoidingView>
        </Animated.View>
      </View>
    </Modal>
  );
}

function FormLabel({ text, styles, direction }) {
  return (
    <Text style={[styles.formLabel, { textAlign: direction.textAlign, writingDirection: direction.writingDirection }]}>
      {text}
    </Text>
  );
}

function FieldError({ message, styles, direction }) {
  return (
    <Text accessibilityRole="alert" style={[styles.fieldError, { textAlign: direction.textAlign }]}>
      {message}
    </Text>
  );
}

function formatDuration(minutes, language) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  const parts = [];
  if (hours) parts.push(`${hours}${t("units.hourShort", language)}`);
  if (remainingMinutes || !hours) parts.push(`${remainingMinutes}${t("units.minuteShort", language)}`);
  return parts.join(" ");
}

function isValidPlannedAt(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return false;
  const [, year, month, day, hour, minute] = match.map(Number);
  const date = new Date(year, month - 1, day, hour, minute);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    hour < 24 &&
    minute < 60
  );
}

function createStyles(colors, spacing, radius, typography, shadow, direction) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: direction.rowDirection,
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.md,
    },
    headerCopy: { gap: spacing.xs },
    eyebrow: {
      color: colors.muted,
      fontSize: typography.small,
      fontWeight: "600",
      fontFamily: direction.fontFamily,
      lineHeight: typography.small * direction.lineHeightMultiplier,
      textAlign: direction.textAlign,
      writingDirection: direction.writingDirection,
    },
    countRow: { flexDirection: direction.rowDirection, alignItems: "baseline", gap: spacing.sm },
    count: { color: colors.text, fontSize: typography.title + 8, fontWeight: "800" },
    countLabel: { color: colors.muted, fontSize: typography.body, fontFamily: direction.fontFamily, writingDirection: direction.writingDirection },
    searchWrap: {
      minHeight: 54,
      flexDirection: direction.rowDirection,
      alignItems: "center",
      marginHorizontal: spacing.xl,
      marginBottom: spacing.lg,
      paddingHorizontal: spacing.md,
      borderRadius: radius.md,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    searchGlyph: { color: colors.muted, fontSize: 24, paddingHorizontal: spacing.xs },
    searchInput: {
      flex: 1,
      minHeight: 52,
      paddingHorizontal: spacing.sm,
      color: colors.text,
      fontSize: typography.body,
      fontFamily: direction.fontFamily,
      writingDirection: direction.writingDirection,
    },
    clearSearch: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
    clearGlyph: { color: colors.muted, fontSize: 24 },
    filterTrack: {
      height: 54,
      flexDirection: direction.rowDirection,
      marginHorizontal: spacing.xl,
      marginBottom: spacing.lg,
      padding: 4,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    filterHighlight: {
      position: "absolute",
      top: 4,
      bottom: 4,
      left: 4,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
    },
    filterChip: { flex: 1, minWidth: 0, minHeight: 44, alignItems: "center", justifyContent: "center" },
    filterText: { color: colors.muted, fontSize: typography.caption, fontWeight: "700", fontFamily: direction.fontFamily },
    filterTextActive: { color: colors.accent },
    listContent: { paddingHorizontal: spacing.xl, gap: spacing.md },
    listEmptyContent: { flexGrow: 1, justifyContent: "center" },
    skeletonList: { gap: spacing.md },
    skeletonCard: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
    skeletonTop: { flexDirection: direction.rowDirection, alignItems: "center", justifyContent: "space-between", gap: spacing.md },
    skeletonTitle: { height: 18, flex: 1, borderRadius: radius.sm },
    skeletonDuration: { width: 58, height: 24, borderRadius: radius.pill },
    skeletonBadges: { flexDirection: direction.rowDirection, gap: spacing.sm },
    skeletonBadge: { width: 104, height: 24, borderRadius: radius.pill },
    skeletonBadgeShort: { width: 76, height: 24, borderRadius: radius.pill },
    rowContainer: { overflow: "hidden", borderRadius: radius.lg },
    swipeDeleteBackground: {
      position: "absolute",
      top: 0,
      bottom: 0,
      width: "100%",
      alignItems: direction.rtl ? "flex-start" : "flex-end",
      justifyContent: "center",
      paddingHorizontal: spacing.xl,
      borderRadius: radius.lg,
      backgroundColor: colors.danger,
    },
    swipeBackgroundRtl: { right: 0 },
    swipeBackgroundLtr: { left: 0 },
    swipeDeleteText: { color: colors.surface, fontSize: typography.small, fontWeight: "700", fontFamily: direction.fontFamily },
    taskCard: {
      flexDirection: direction.rowDirection,
      alignItems: "center",
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.lg,
      padding: spacing.md,
      ...shadow.card,
    },
    taskMain: { flex: 1, gap: spacing.sm, alignItems: "stretch", minHeight: 56 },
    taskTopline: {
      flexDirection: direction.rowDirection,
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: spacing.sm,
    },
    taskName: {
      flex: 1,
      color: colors.text,
      fontSize: typography.body,
      fontWeight: "700",
      fontFamily: direction.fontFamily,
      textAlign: direction.textAlign,
      writingDirection: direction.writingDirection,
      lineHeight: typography.body * 1.5,
    },
    durationPill: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.accentSoft },
    durationText: { color: colors.accent, fontSize: typography.caption, fontWeight: "700", fontFamily: direction.fontFamily },
    badgeRow: { flexWrap: "wrap", gap: spacing.xs },
    utilityBadge: { flexDirection: direction.rowDirection, alignItems: "center", gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.pill },
    utilityGlyph: { fontSize: typography.caption, fontWeight: "900" },
    utilityText: { fontSize: typography.caption, fontWeight: "700", fontFamily: direction.fontFamily },
    plannedAt: { color: colors.muted, fontSize: typography.caption, fontFamily: direction.fontFamily, textAlign: direction.textAlign, writingDirection: direction.writingDirection, lineHeight: typography.caption * direction.lineHeightMultiplier },
    deleteButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginStart: spacing.xs, borderRadius: radius.pill },
    deleteGlyph: { color: colors.muted, fontSize: 24 },
    emptyState: { alignItems: "center", alignSelf: "center", maxWidth: 300, gap: spacing.md, paddingHorizontal: spacing.lg },
    emptyIcon: { width: 76, height: 76, alignItems: "center", justifyContent: "center", borderRadius: radius.xl, backgroundColor: colors.accentSoft },
    emptyGlyph: { color: colors.accent, fontSize: 32 },
    emptyTitle: { color: colors.text, fontSize: typography.subtitle, fontWeight: "700", fontFamily: direction.fontFamily, lineHeight: typography.subtitle * direction.lineHeightMultiplier, textAlign: "center", writingDirection: direction.writingDirection },
    emptyBody: { color: colors.muted, fontSize: typography.body, fontFamily: direction.fontFamily, lineHeight: typography.body * direction.lineHeightMultiplier, textAlign: "center", writingDirection: direction.writingDirection },
    floatingAdd: {
      position: "absolute",
      alignSelf: "center",
      minHeight: 54,
      flexDirection: direction.rowDirection,
      alignItems: "center",
      justifyContent: "center",
      gap: spacing.sm,
      paddingHorizontal: spacing.xl,
      borderRadius: radius.pill,
      backgroundColor: colors.accent,
      ...shadow.floating,
    },
    floatingGlyph: { color: colors.background, fontSize: 24, fontWeight: "600" },
    floatingText: { color: colors.background, fontSize: typography.body, fontWeight: "700", fontFamily: direction.fontFamily },
    modalRoot: { flex: 1, justifyContent: "flex-end", backgroundColor: "transparent" },
    backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.scrim },
    sheet: {
      maxHeight: "92%",
      minHeight: "58%",
      overflow: "hidden",
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    sheetKeyboard: { flex: 1 },
    sheetHandleWrap: { minHeight: 28, alignItems: "center", justifyContent: "center" },
    sheetHandle: { width: 42, height: 5, borderRadius: radius.pill, backgroundColor: colors.muted },
    sheetHeader: { alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingBottom: spacing.md },
    sheetTitle: { color: colors.text, fontSize: typography.subtitle, fontWeight: "800", fontFamily: direction.fontFamily, lineHeight: typography.subtitle * direction.lineHeightMultiplier, writingDirection: direction.writingDirection },
    sheetClose: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: radius.pill, backgroundColor: colors.accentSoft },
    sheetCloseGlyph: { color: colors.accent, fontSize: 24 },
    sheetContent: { gap: spacing.sm, paddingHorizontal: spacing.xl, paddingBottom: spacing.xl },
    formLabel: { marginTop: spacing.sm, color: colors.text, fontSize: typography.small, fontWeight: "700", fontFamily: direction.fontFamily, lineHeight: typography.small * direction.lineHeightMultiplier, writingDirection: direction.writingDirection },
    input: { minHeight: 52, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, color: colors.text, backgroundColor: colors.card, fontSize: typography.body, fontFamily: direction.fontFamily },
    inputRtl: { writingDirection: "rtl" },
    fieldError: { color: colors.danger, fontSize: typography.caption, fontFamily: direction.fontFamily, lineHeight: typography.caption * direction.lineHeightMultiplier, writingDirection: direction.writingDirection },
    durationChoices: { gap: spacing.xs },
    durationChoice: { flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
    durationChoiceActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
    durationChoiceText: { color: colors.muted, fontSize: typography.caption, fontWeight: "700" },
    durationChoiceTextActive: { color: colors.accent },
    stepperRow: { minHeight: 50, alignItems: "center", justifyContent: "space-between" },
    stepperLabel: { color: colors.muted, fontSize: typography.small, fontFamily: direction.fontFamily, lineHeight: typography.small * direction.lineHeightMultiplier, writingDirection: direction.writingDirection },
    stepperControls: { alignItems: "center", gap: spacing.sm },
    stepperButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: radius.pill, backgroundColor: colors.accentSoft },
    stepperGlyph: { color: colors.accent, fontSize: 22, fontWeight: "700" },
    stepperValue: { minWidth: 70, color: colors.text, fontSize: typography.small, fontWeight: "700", fontFamily: direction.fontFamily, textAlign: "center" },
    utilityTiles: { gap: spacing.sm },
    utilityTile: { flex: 1, minHeight: 72, alignItems: "center", justifyContent: "center", gap: spacing.xs, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.card },
    tileGlyph: { fontSize: typography.subtitle, fontWeight: "800" },
    tileText: { color: colors.text, fontSize: typography.caption, fontWeight: "700", fontFamily: direction.fontFamily },
    saveButton: { minHeight: 54, alignItems: "center", justifyContent: "center", marginTop: spacing.md, borderRadius: radius.md, backgroundColor: colors.accent },
    saveButtonText: { color: colors.background, fontSize: typography.body, fontWeight: "800", fontFamily: direction.fontFamily, lineHeight: typography.body * direction.lineHeightMultiplier },
  });
}

export default TasksScreen;
