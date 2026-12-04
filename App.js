import React, { useMemo, useState } from "react";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";
import { mockSchedules } from "./src/data/mockSchedules";
import { mockTasks } from "./src/data/mockTasks";

const palette = {
  light: { background: "#F5F3EE", card: "#FFFFFF", text: "#19252D", muted: "#687780", accent: "#226C72" },
  dark: { background: "#0D1724", card: "#172434", text: "#EFF5F8", muted: "#A6B4C0", accent: "#72D4CD" },
};

export default function App() {
  const isDark = useColorScheme() === "dark";
  const colors = palette[isDark ? "dark" : "light"];
  const [language, setLanguage] = useState("en");
  const [tab, setTab] = useState("tasks");
  const [tasks, setTasks] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [notice, setNotice] = useState("");

  const direction = language === "ur" ? "rtl" : "ltr";
  const styles = useMemo(() => makeStyles(colors, direction), [colors, direction]);

  const onAdd = (task) => setTasks((current) => [...current, task]);
  const onEdit = (id, patch) =>
    setTasks((current) => current.map((task) => (task.id === id ? { ...task, ...patch } : task)));
  const onDelete = (id) => setTasks((current) => current.filter((task) => task.id !== id));

  const loadSamples = () => {
    setTasks(mockTasks.map((task) => ({ ...task, needs: [...task.needs] })));
    setSchedules(mockSchedules.map((schedule) => ({ ...schedule, days: [...schedule.days] })));
    setNotice(language === "ur" ? "نمونہ ڈیٹا لوڈ ہوگیا" : "Sample data loaded");
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <View style={styles.header}>
        <Text style={styles.title}>
          {tab === "tasks" ? (language === "ur" ? "گھریلو کام" : "Tasks") : language === "ur" ? "جائزہ" : "Insights"}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={language === "ur" ? "زبان تبدیل کریں" : "Change language"}
          onPress={() => setLanguage((current) => (current === "en" ? "ur" : "en"))}
          style={styles.languageButton}
        >
          <Text style={styles.languageText}>{language === "en" ? "اردو" : "EN"}</Text>
        </Pressable>
      </View>
      {tab === "tasks" ? (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.metric}>{tasks.length}</Text>
          <Text style={styles.muted}>{language === "ur" ? "محفوظ کام" : "Saved tasks"}</Text>
          {tasks.slice(0, 8).map((task) => (
            <View key={task.id} style={styles.card}>
              <Text style={styles.body}>{task.name}</Text>
              <View style={styles.actions}>
                <Pressable onPress={() => onEdit(task.id, { name: `${task.name} ✓` })} style={styles.smallButton}>
                  <Text style={styles.smallButtonText}>{language === "ur" ? "ترمیم" : "Edit"}</Text>
                </Pressable>
                <Pressable onPress={() => onDelete(task.id)} style={styles.smallButton}>
                  <Text style={styles.smallButtonText}>{language === "ur" ? "حذف" : "Delete"}</Text>
                </Pressable>
              </View>
            </View>
          ))}
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              onAdd({
                id: `preview-${Date.now()}`,
                name: language === "ur" ? "نیا گھریلو کام" : "New household task",
                durationMinutes: 30,
                needs: ["electricity"],
                plannedAt: null,
              })
            }
            style={styles.primaryButton}
          >
            <Text style={styles.primaryText}>{language === "ur" ? "کام شامل کریں" : "Add task"}</Text>
          </Pressable>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.card}>
            <Text style={styles.metric}>{schedules.length}</Text>
            <Text style={styles.muted}>{language === "ur" ? "لوڈ کیے گئے شیڈول" : "Loaded schedules"}</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={loadSamples} style={styles.primaryButton}>
            <Text style={styles.primaryText}>{language === "ur" ? "نمونہ ڈیٹا لوڈ کریں" : "Load sample data"}</Text>
          </Pressable>
          {notice ? <Text style={styles.muted}>{notice}</Text> : null}
        </ScrollView>
      )}
      <View style={styles.tabBar}>
        {["tasks", "insights"].map((item) => (
          <Pressable
            key={item}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === item }}
            onPress={() => setTab(item)}
            style={[styles.tab, tab === item && styles.activeTab]}
          >
            <Text style={[styles.tabText, tab === item && styles.activeTabText]}>
              {item === "tasks" ? (language === "ur" ? "کام" : "Tasks") : language === "ur" ? "جائزہ" : "Insights"}
            </Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

function makeStyles(colors, direction) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    header: { flexDirection: direction === "rtl" ? "row-reverse" : "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 24, paddingTop: 16, paddingBottom: 12 },
    title: { color: colors.text, fontSize: 28, fontWeight: "700" },
    languageButton: { minWidth: 48, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 18, backgroundColor: colors.card, paddingHorizontal: 12 },
    languageText: { color: colors.accent, fontWeight: "700" },
    content: { padding: 20, paddingBottom: 32, gap: 14 },
    metric: { color: colors.text, fontSize: 40, fontWeight: "800" },
    muted: { color: colors.muted, fontSize: 16, textAlign: direction === "rtl" ? "right" : "left" },
    card: { backgroundColor: colors.card, borderRadius: 20, padding: 18, gap: 8 },
    body: { color: colors.text, fontSize: 17, textAlign: direction === "rtl" ? "right" : "left" },
    actions: { flexDirection: direction === "rtl" ? "row-reverse" : "row", gap: 8 },
    smallButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: 12, borderRadius: 14, backgroundColor: colors.background },
    smallButtonText: { color: colors.accent, fontWeight: "600" },
    primaryButton: { minHeight: 52, borderRadius: 18, justifyContent: "center", alignItems: "center", backgroundColor: colors.accent, paddingHorizontal: 16 },
    primaryText: { color: isLightText(colors.accent) ? "#FFFFFF" : "#10222A", fontSize: 16, fontWeight: "700" },
    tabBar: { flexDirection: direction === "rtl" ? "row-reverse" : "row", marginHorizontal: 20, marginBottom: 12, padding: 6, borderRadius: 22, backgroundColor: colors.card },
    tab: { flex: 1, minHeight: 48, justifyContent: "center", alignItems: "center", borderRadius: 16 },
    activeTab: { backgroundColor: colors.background },
    tabText: { color: colors.muted, fontWeight: "600" },
    activeTabText: { color: colors.accent },
  });
}

function isLightText(color) {
  return color === palette.light.accent;
}
