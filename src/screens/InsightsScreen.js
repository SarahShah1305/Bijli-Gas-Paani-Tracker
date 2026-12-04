import React, { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  FadeInDown,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useDirection } from "../hooks/useDirection";
import { t } from "../i18n/strings";
import PressableScale from "../components/PressableScale";
import SkeletonBlock from "../components/SkeletonBlock";
import { computeOutageStats } from "../utils/computeOutageStats.mjs";
import { useTheme } from "../theme";

const utilities = ["electricity", "gas", "water"];
const weekDays = [0, 1, 2, 3, 4, 5, 6];
const dayHours = [0, 6, 12, 18, 24];
const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

export function InsightsScreen({ schedules = [], language = "en", loading = false }) {
  const { colors, spacing, radius, typography, shadow } = useTheme();
  const direction = useDirection(language);
  const reduceMotion = useReducedMotion();
  const stats = useMemo(() => computeOutageStats(schedules), [schedules]);
  const [selectedDay, setSelectedDay] = useState(0);
  const [stripWidth, setStripWidth] = useState(0);
  const indicatorX = useSharedValue(0);
  const styles = useMemo(
    () => createStyles(colors, spacing, radius, typography, shadow, direction),
    [colors, spacing, radius, typography, shadow, direction.rtl],
  );
  const hasOutages = stats.weeklyHours.total > 0;
  const maximumHours = Math.max(...utilities.map((utility) => stats.weeklyHours[utility]), 0.1);
  const selectedDayStats = stats.dailyMinutes[selectedDay];
  const stripPadding = spacing.xs * 2;

  useEffect(() => {
    setSelectedDay(stats.worstDay?.day ?? 0);
  }, [schedules, stats.worstDay?.day]);

  useEffect(() => {
    if (!stripWidth) return;
    const visualIndex = direction.rtl ? weekDays.length - selectedDay - 1 : selectedDay;
    const destination = visualIndex * ((stripWidth - stripPadding) / weekDays.length);
    indicatorX.value = reduceMotion ? withTiming(destination, { duration: 0 }) : withSpring(destination, { damping: 20, stiffness: 175 });
  }, [direction.rtl, indicatorX, reduceMotion, selectedDay, spacing.xs, stripPadding, stripWidth]);

  const indicatorStyle = useAnimatedStyle(() => ({
    width: stripWidth ? (stripWidth - stripPadding) / weekDays.length : 0,
    transform: [{ translateX: indicatorX.value }],
  }));

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.screenHeader}>
          <Text style={styles.title}>{t("insights.title", language)}</Text>
          <Text style={styles.subtitle}>{t("insights.hoursThisWeek", language)}</Text>
        </View>

        {loading ? (
          <InsightsSkeleton styles={styles} language={language} />
        ) : !hasOutages ? (
          <EmptyInsights language={language} styles={styles} reduceMotion={reduceMotion} rtl={direction.rtl} />
        ) : (
          <>
            <Animated.View
              entering={reduceMotion ? undefined : FadeInDown.duration(420)}
              style={styles.heroShadow}
            >
              <LinearGradient colors={colors.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroCard}>
                <View style={styles.heroOrb} />
                <Text style={styles.heroLabel}>{t("insights.totalOutage", language)}</Text>
                <View style={[styles.heroMetricRow, { flexDirection: direction.rowDirection }]}>
                  <CountUp
                    value={stats.weeklyHours.total}
                    language={language}
                    reduceMotion={reduceMotion}
                    style={styles.heroMetric}
                    accessibilityLabel={`${t("insights.totalOutage", language)} ${formatHours(stats.weeklyHours.total)}`}
                  />
                  <Text style={styles.heroUnit}>{t("units.hourShort", language)}</Text>
                </View>
                <Text style={styles.heroCaption}>{t("insights.hoursThisWeek", language)}</Text>
                <View style={styles.heroFoot}>
                  <Text style={styles.heroFootText}>{t("insights.weeklyByUtility", language)}</Text>
                  <Text style={styles.heroFootIcon} accessibilityElementsHidden>
                    ✦
                  </Text>
                </View>
              </LinearGradient>
            </Animated.View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t("insights.weeklyByUtility", language)}</Text>
            </View>
            <View style={styles.utilityCards}>
              {utilities.map((utility, index) => (
                <UtilityCard
                  key={utility}
                  utility={utility}
                  hours={stats.weeklyHours[utility]}
                  maxHours={maximumHours}
                  index={index}
                  language={language}
                  colors={colors}
                  styles={styles}
                  reduceMotion={reduceMotion}
                  rtl={direction.rtl}
                />
              ))}
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t("insights.dayBreakdown", language)}</Text>
            </View>
            <View
              accessibilityRole="tablist"
              onLayout={(event) => setStripWidth(event.nativeEvent.layout.width)}
              style={[styles.dayStrip, { flexDirection: direction.rowDirection }]}
            >
              <Animated.View pointerEvents="none" style={[styles.dayIndicator, indicatorStyle]} />
              {weekDays.map((day) => {
                const dayStats = stats.dailyMinutes[day];
                const isSelected = selectedDay === day;
                return (
                  <PressableScale
                    key={day}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={`${t(`days.${day}`, language)} · ${formatDuration(dayStats.totalMinutes, language)}`}
                    onPress={() => setSelectedDay(day)}
                    style={styles.dayButton}
                  >
                    <Text style={[styles.dayName, isSelected && styles.dayNameSelected]}>
                      {t(`days.short.${day}`, language)}
                    </Text>
                    <Text style={[styles.dayHours, isSelected && styles.dayHoursSelected]}>
                      {formatCompactHours(dayStats.totalMinutes, language)}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>

            <View style={styles.timelineCard}>
              <View style={[styles.timelineHeader, { flexDirection: direction.rowDirection }]}>
                <View style={styles.timelineTitleBlock}>
                  <Text style={styles.timelineTitle}>{t("insights.timeline", language)}</Text>
                  <Text style={styles.timelineDay}>{t(`days.${selectedDay}`, language)}</Text>
                </View>
                <View style={styles.dayTotalPill}>
                  <Text style={styles.dayTotalText}>{formatDuration(selectedDayStats.totalMinutes, language)}</Text>
                </View>
              </View>
              {selectedDayStats.totalMinutes === 0 ? (
                <Text style={styles.noWindows}>{t("insights.noOutages", language)}</Text>
              ) : (
                <View style={styles.timelineRows}>
                  {utilities.map((utility) => {
                    const windows = selectedDayStats.windows.filter((window) => window.utility === utility);
                    return (
                      <View key={utility} style={[styles.timelineLane, { flexDirection: direction.rowDirection }]}>
                        <View style={[styles.laneLabel, { flexDirection: direction.rowDirection }]}>
                          <View style={[styles.laneDot, { backgroundColor: colors.utilities[utility].color }]} />
                          <Text style={styles.laneName}>{t(`utilities.${utility}`, language)}</Text>
                        </View>
                        <View style={styles.laneTrack}>
                          {windows.map((window, index) => (
                            <View
                              key={`${utility}-${window.start}-${window.end}-${index}`}
                              accessible
                              accessibilityLabel={`${t(`utilities.${utility}`, language)} · ${minuteToTime(window.start)}–${minuteToTime(window.end)}`}
                              style={[
                                styles.timelineBlock,
                                {
                                  backgroundColor: colors.utilities[utility].color,
                                  width: `${((window.end - window.start) / 1440) * 100}%`,
                                  ...(direction.rtl
                                    ? { right: `${(window.start / 1440) * 100}%` }
                                    : { left: `${(window.start / 1440) * 100}%` }),
                                },
                              ]}
                            />
                          ))}
                        </View>
                      </View>
                    );
                  })}
                  <View style={[styles.timeAxis, { flexDirection: direction.rowDirection }]}>
                    {dayHours.map((hour) => (
                      <Text key={hour} style={styles.axisLabel}>
                        {minuteToTime(hour * 60)}
                      </Text>
                    ))}
                  </View>
                </View>
              )}
            </View>

            {stats.worstDay ? (
              <Animated.View
                entering={reduceMotion ? undefined : FadeInDown.delay(180).duration(360)}
                style={styles.worstCard}
              >
                <View style={styles.worstIcon}>
                  <Text style={styles.worstGlyph} accessibilityElementsHidden>
                    !
                  </Text>
                </View>
                <View style={styles.worstCopy}>
                  <Text style={styles.worstLabel}>{t("insights.worstDay", language)}</Text>
                  <Text style={styles.worstDay}>{t(`days.${stats.worstDay.day}`, language)}</Text>
                  <Text style={styles.worstBody}>{t("insights.worstDayBody", language)}</Text>
                </View>
                <Text style={styles.worstDuration}>
                  {formatDuration(stats.worstDay.totalMinutes, language)}
                </Text>
              </Animated.View>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function InsightsSkeleton({ styles, language }) {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={t("common.loading", language)} style={styles.skeletonStack}>
      <SkeletonBlock style={styles.skeletonHero} />
      {[0, 1, 2].map((item) => (
        <SkeletonBlock key={item} style={styles.skeletonUtility} />
      ))}
      <SkeletonBlock style={styles.skeletonDays} />
      <SkeletonBlock style={styles.skeletonTimeline} />
    </View>
  );
}

function UtilityCard({ utility, hours, maxHours, index, language, colors, styles, reduceMotion, rtl }) {
  const utilityColor = colors.utilities[utility];
  return (
    <Animated.View
      entering={reduceMotion ? undefined : FadeInDown.delay(80 + index * 75).duration(380)}
      style={[styles.utilityCard, { backgroundColor: utilityColor.tint, borderColor: colors.border }]}
    >
      <View style={styles.utilityCardTop}>
        <View style={styles.utilityNameGroup}>
          <View style={[styles.utilityIcon, { backgroundColor: colors.card }]}>
            <Text
              style={[
                styles.utilityGlyph,
                {
                  color: utilityColor.color,
                  transform: rtl && utility === "electricity" ? [{ scaleX: -1 }] : undefined,
                },
              ]}
            >
              {utility === "electricity" ? "ϟ" : utility === "gas" ? "◉" : "≈"}
            </Text>
          </View>
          <Text style={styles.utilityName}>{t(`utilities.${utility}`, language)}</Text>
        </View>
        <View style={[styles.utilityValueRow, { flexDirection: rtl ? "row-reverse" : "row" }]}>
          <CountUp
            value={hours}
            language={language}
            reduceMotion={reduceMotion}
            style={[styles.utilityHours, { color: utilityColor.color }]}
            accessibilityLabel={`${t(`utilities.${utility}`, language)} ${formatHours(hours)}`}
          />
          <Text style={[styles.utilityUnit, { color: utilityColor.color }]}>{t("units.hourShort", language)}</Text>
        </View>
      </View>
      <StripedBar
        value={hours}
        maximum={maxHours}
        colors={[utilityColor.bright, utilityColor.color]}
        stripeColor={colors.barStripe}
        shimmerGradient={colors.shimmerGradient}
        trackColor={colors.barTrack}
        reduceMotion={reduceMotion}
        rtl={rtl}
        styles={styles}
      />
      <Text style={styles.utilityMeta}>{t("insights.hoursThisWeek", language)}</Text>
    </Animated.View>
  );
}

function StripedBar({ value, maximum, colors, stripeColor, shimmerGradient, trackColor, reduceMotion, rtl, styles }) {
  const progress = useSharedValue(0);
  const shimmerOrigin = rtl ? 80 : -80;
  const shimmerDestination = rtl ? -220 : 220;
  const shimmer = useSharedValue(shimmerOrigin);
  const fillStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));
  const shimmerStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shimmer.value }] }));

  useEffect(() => {
    const target = maximum ? Math.min(value / maximum, 1) : 0;
    progress.value = reduceMotion ? withTiming(target, { duration: 0 }) : withSpring(target, { damping: 18, stiffness: 90 });
    if (reduceMotion || target === 0) {
      shimmer.value = shimmerOrigin;
      return undefined;
    }
    shimmer.value = withRepeat(withTiming(shimmerDestination, { duration: 1650 }), -1, false);
    return () => {
      shimmer.value = withTiming(shimmerOrigin, { duration: 0 });
    };
  }, [maximum, progress, reduceMotion, shimmer, shimmerDestination, shimmerOrigin, value]);

  return (
    <View style={[styles.barTrack, { backgroundColor: trackColor }]}>
      <Animated.View style={[styles.barFill, { alignSelf: rtl ? "flex-end" : "flex-start" }, fillStyle]}>
        <LinearGradient
          colors={colors}
          start={rtl ? { x: 1, y: 0 } : { x: 0, y: 0 }}
          end={rtl ? { x: 0, y: 0 } : { x: 1, y: 0 }}
          style={styles.barGradient}
        >
          {Array.from({ length: 16 }, (_, stripe) => (
            <View
              key={stripe}
              pointerEvents="none"
              style={[
                styles.barStripe,
                { [rtl ? "right" : "left"]: stripe * 22, backgroundColor: stripeColor },
              ]}
            />
          ))}
          <Animated.View pointerEvents="none" style={[styles.shimmer, shimmerStyle]}>
            <LinearGradient colors={shimmerGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.shimmerGradient} />
          </Animated.View>
        </LinearGradient>
      </Animated.View>
    </View>
  );
}

function CountUp({ value, language, reduceMotion, style, accessibilityLabel }) {
  const count = useSharedValue(0);
  const animatedProps = useAnimatedProps(() => {
    const text = (Math.round(count.value * 10) / 10).toFixed(1);
    return { text, defaultValue: text };
  });
  useEffect(() => {
    count.value = reduceMotion ? withTiming(value, { duration: 0 }) : withTiming(value, { duration: 900 });
  }, [count, reduceMotion, value]);

  return (
    <AnimatedTextInput
      accessibilityLabel={`${accessibilityLabel} ${t("units.hours", language)}`}
      accessibilityRole="text"
      animatedProps={animatedProps}
      caretHidden
      defaultValue="0.0"
      editable={false}
      pointerEvents="none"
      selectTextOnFocus={false}
      showSoftInputOnFocus={false}
      style={style}
      underlineColorAndroid="transparent"
    />
  );
}

function EmptyInsights({ language, styles, reduceMotion, rtl }) {
  return (
    <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(400)} style={styles.emptyCard}>
      <View style={styles.emptyMark}>
        <Text style={styles.emptyGlyph} accessibilityElementsHidden>
          ◌
        </Text>
      </View>
      <Text style={styles.emptyTitle}>{t("insights.emptyTitle", language)}</Text>
      <Text style={styles.emptyBody}>{t("insights.emptyBody", language)}</Text>
      <Text style={styles.emptyHint}>{t("insights.sampleHint", language)}</Text>
      <View style={styles.emptyPath}>
        <Text style={styles.emptyPathText}>{t("app.settings", language)}</Text>
        <Text style={styles.pathDivider}>{rtl ? "‹" : "›"}</Text>
        <Text style={styles.emptyPathText}>{t("settings.sampleData", language)}</Text>
      </View>
    </Animated.View>
  );
}

function formatHours(hours) {
  return (Math.round(hours * 10) / 10).toFixed(1);
}

function formatCompactHours(minutes, language) {
  if (!minutes) return `0${t("units.hourShort", language)}`;
  if (minutes < 60) return `${minutes}${t("units.minuteShort", language)}`;
  const hours = Math.floor(minutes / 60);
  return `${hours}${t("units.hourShort", language)}`;
}

function formatDuration(minutes, language) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (!hours) return `${minutes} ${t("units.minuteShort", language)}`;
  if (!remainder) return `${hours} ${t("units.hourShort", language)}`;
  return `${hours} ${t("units.hourShort", language)} ${remainder} ${t("units.minuteShort", language)}`;
}

function minuteToTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function createStyles(colors, spacing, radius, typography, shadow, direction) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.xl, gap: spacing.lg },
    skeletonStack: { gap: spacing.md },
    skeletonHero: { height: 208, borderRadius: radius.xl },
    skeletonUtility: { height: 104, borderRadius: radius.lg },
    skeletonDays: { height: 68, borderRadius: radius.lg },
    skeletonTimeline: { height: 250, borderRadius: radius.lg },
    screenHeader: { gap: spacing.xs, paddingBottom: spacing.xs },
    title: { color: colors.text, fontSize: typography.title, fontWeight: "800", fontFamily: direction.fontFamily, lineHeight: typography.title * direction.lineHeightMultiplier, textAlign: direction.textAlign, writingDirection: direction.writingDirection },
    subtitle: { color: colors.muted, fontSize: typography.small, fontFamily: direction.fontFamily, lineHeight: typography.small * direction.lineHeightMultiplier, textAlign: direction.textAlign, writingDirection: direction.writingDirection },
    heroShadow: { borderRadius: radius.xl, ...shadow.floating },
    heroCard: { minHeight: 208, overflow: "hidden", padding: spacing.xl, borderRadius: radius.xl, justifyContent: "center" },
    heroOrb: { position: "absolute", width: 220, height: 220, top: -110, right: direction.rtl ? undefined : -72, left: direction.rtl ? -72 : undefined, borderRadius: 110, backgroundColor: colors.heroOrb },
    heroLabel: { color: colors.heroText, fontSize: typography.small, fontWeight: "600", fontFamily: direction.fontFamily, lineHeight: typography.small * direction.lineHeightMultiplier, textAlign: direction.textAlign, writingDirection: direction.writingDirection },
    heroMetricRow: { alignItems: "baseline", gap: spacing.sm, marginTop: spacing.xs },
    heroMetric: { minWidth: 140, padding: 0, color: colors.heroText, fontSize: typography.display, fontWeight: "800", fontFamily: direction.fontFamily, textAlign: direction.textAlign },
    heroUnit: { color: colors.heroText, fontSize: typography.subtitle, fontWeight: "700", fontFamily: direction.fontFamily },
    heroCaption: { color: colors.heroText, fontSize: typography.small, opacity: 0.88, fontFamily: direction.fontFamily, lineHeight: typography.small * direction.lineHeightMultiplier, textAlign: direction.textAlign },
    heroFoot: { flexDirection: direction.rowDirection, alignItems: "center", justifyContent: "space-between", marginTop: spacing.lg, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.heroRule },
    heroFootText: { color: colors.heroText, fontSize: typography.caption, fontWeight: "700", fontFamily: direction.fontFamily },
    heroFootIcon: { color: colors.heroText, fontSize: 16 },
    sectionHeader: { flexDirection: direction.rowDirection, alignItems: "center", justifyContent: "space-between", marginTop: spacing.xs },
    sectionTitle: { color: colors.text, fontSize: typography.subtitle, fontWeight: "800", fontFamily: direction.fontFamily, lineHeight: typography.subtitle * direction.lineHeightMultiplier, textAlign: direction.textAlign, writingDirection: direction.writingDirection },
    utilityCards: { gap: spacing.md },
    utilityCard: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1 },
    utilityCardTop: { flexDirection: direction.rowDirection, alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
    utilityNameGroup: { flexDirection: direction.rowDirection, alignItems: "center", gap: spacing.sm, flexShrink: 1 },
    utilityIcon: { width: 42, height: 42, alignItems: "center", justifyContent: "center", borderRadius: radius.md },
    utilityGlyph: { fontSize: typography.subtitle, fontWeight: "900" },
    utilityName: { color: colors.text, fontSize: typography.body, fontWeight: "700", fontFamily: direction.fontFamily, lineHeight: typography.body * direction.lineHeightMultiplier, writingDirection: direction.writingDirection },
    utilityValueRow: { alignItems: "baseline", gap: spacing.xs },
    utilityHours: { minWidth: 48, padding: 0, fontSize: typography.subtitle, fontWeight: "800", fontFamily: direction.fontFamily, textAlign: direction.textAlign },
    utilityUnit: { fontSize: typography.caption, fontWeight: "700", fontFamily: direction.fontFamily },
    barTrack: { height: 14, overflow: "hidden", borderRadius: radius.pill },
    barFill: { height: "100%", overflow: "hidden", borderRadius: radius.pill },
    barGradient: { flex: 1, height: "100%", overflow: "hidden" },
    barStripe: { position: "absolute", top: -8, width: 6, height: 34, transform: [{ rotate: "24deg" }] },
    shimmer: { position: "absolute", top: 0, bottom: 0, left: 0, width: 70 },
    shimmerGradient: { flex: 1 },
    utilityMeta: { color: colors.muted, fontSize: typography.caption, fontFamily: direction.fontFamily, textAlign: direction.textAlign },
    dayStrip: { position: "relative", minHeight: 68, overflow: "hidden", padding: spacing.xs, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    dayIndicator: { position: "absolute", top: spacing.xs, bottom: spacing.xs, left: spacing.xs, borderRadius: radius.md, backgroundColor: colors.accentSoft },
    dayButton: { flex: 1, minWidth: 0, minHeight: 58, alignItems: "center", justifyContent: "center", gap: 2 },
    dayName: { color: colors.muted, fontSize: typography.caption, fontWeight: "700", fontFamily: direction.fontFamily, lineHeight: typography.caption * direction.lineHeightMultiplier, textAlign: "center" },
    dayNameSelected: { color: colors.accent },
    dayHours: { color: colors.text, fontSize: typography.caption, fontWeight: "600", fontFamily: direction.fontFamily },
    dayHoursSelected: { color: colors.accent },
    timelineCard: { gap: spacing.lg, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, ...shadow.card },
    timelineHeader: { alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
    timelineTitleBlock: { flex: 1, gap: spacing.xs },
    timelineTitle: { color: colors.text, fontSize: typography.body, fontWeight: "800", fontFamily: direction.fontFamily, textAlign: direction.textAlign, writingDirection: direction.writingDirection },
    timelineDay: { color: colors.muted, fontSize: typography.small, fontFamily: direction.fontFamily, textAlign: direction.textAlign, writingDirection: direction.writingDirection },
    dayTotalPill: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.pill, backgroundColor: colors.accentSoft },
    dayTotalText: { color: colors.accent, fontSize: typography.caption, fontWeight: "800", fontFamily: direction.fontFamily },
    noWindows: { color: colors.muted, fontSize: typography.small, fontFamily: direction.fontFamily, textAlign: "center", paddingVertical: spacing.lg, lineHeight: typography.small * direction.lineHeightMultiplier },
    timelineRows: { gap: spacing.md },
    timelineLane: { minHeight: 28, alignItems: "center", gap: spacing.sm },
    laneLabel: { width: 96, alignItems: "center", gap: spacing.xs },
    laneDot: { width: 8, height: 8, borderRadius: 4 },
    laneName: { flex: 1, color: colors.muted, fontSize: typography.caption, fontFamily: direction.fontFamily, lineHeight: typography.caption * direction.lineHeightMultiplier, textAlign: direction.textAlign },
    laneTrack: { flex: 1, height: 20, overflow: "hidden", borderRadius: radius.pill, backgroundColor: colors.barTrack },
    timelineBlock: { position: "absolute", top: 0, bottom: 0, minWidth: 2, borderRadius: radius.pill },
    timeAxis: { justifyContent: "space-between", marginStart: 104 },
    axisLabel: { color: colors.muted, fontSize: typography.caption, fontVariant: ["tabular-nums"] },
    worstCard: { flexDirection: direction.rowDirection, alignItems: "center", gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.accentSoft, borderWidth: 1, borderColor: colors.border },
    worstIcon: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: radius.md, backgroundColor: colors.card },
    worstGlyph: { color: colors.accent, fontSize: 22, fontWeight: "900" },
    worstCopy: { flex: 1, gap: 2 },
    worstLabel: { color: colors.muted, fontSize: typography.caption, fontWeight: "700", fontFamily: direction.fontFamily, textAlign: direction.textAlign },
    worstDay: { color: colors.text, fontSize: typography.body, fontWeight: "800", fontFamily: direction.fontFamily, lineHeight: typography.body * direction.lineHeightMultiplier, textAlign: direction.textAlign },
    worstBody: { color: colors.muted, fontSize: typography.caption, fontFamily: direction.fontFamily, lineHeight: typography.caption * direction.lineHeightMultiplier, textAlign: direction.textAlign },
    worstDuration: { color: colors.accent, fontSize: typography.small, fontWeight: "800", fontFamily: direction.fontFamily, textAlign: direction.textAlign },
    emptyCard: { alignItems: "center", gap: spacing.md, padding: spacing.xl, borderRadius: radius.xl, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, ...shadow.card },
    emptyMark: { width: 76, height: 76, alignItems: "center", justifyContent: "center", borderRadius: radius.xl, backgroundColor: colors.accentSoft },
    emptyGlyph: { color: colors.accent, fontSize: 42 },
    emptyTitle: { color: colors.text, fontSize: typography.subtitle, fontWeight: "800", fontFamily: direction.fontFamily, lineHeight: typography.subtitle * direction.lineHeightMultiplier, textAlign: "center", writingDirection: direction.writingDirection },
    emptyBody: { color: colors.muted, fontSize: typography.body, fontFamily: direction.fontFamily, lineHeight: typography.body * direction.lineHeightMultiplier, textAlign: "center", writingDirection: direction.writingDirection },
    emptyHint: { color: colors.accent, fontSize: typography.small, fontWeight: "700", fontFamily: direction.fontFamily, lineHeight: typography.small * direction.lineHeightMultiplier, textAlign: "center", writingDirection: direction.writingDirection },
    emptyPath: { flexDirection: direction.rowDirection, flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: spacing.xs, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.accentSoft },
    emptyPathText: { color: colors.accent, fontSize: typography.caption, fontWeight: "700", fontFamily: direction.fontFamily, lineHeight: typography.caption * direction.lineHeightMultiplier, textAlign: "center" },
    pathDivider: { color: colors.muted, fontSize: typography.body },
  });
}

export default InsightsScreen;
