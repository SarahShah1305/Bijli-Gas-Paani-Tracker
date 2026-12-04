import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import { NotoNastaliqUrdu_400Regular } from "@expo-google-fonts/noto-nastaliq-urdu";
import PressableScale from "./src/components/PressableScale";
import { loadSampleData } from "./harness/sampleData";
import { useDirection } from "./src/hooks/useDirection";
import { t } from "./src/i18n/strings";
import { InsightsScreen } from "./src/screens/InsightsScreen";
import { TasksScreen } from "./src/screens/TasksScreen";
import { useTheme } from "./src/theme";

const tabs = ["tasks", "insights"];

export default function App() {
  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={appStyles.gestureRoot}>
        <AppContent />
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}

function AppContent() {
  const [fontsLoaded, fontError] = useFonts({ NotoNastaliqUrdu_400Regular });
  const { colors, mode } = useTheme();
  const [language, setLanguage] = useState("en");
  const [tab, setTab] = useState("tasks");
  const [tasks, setTasks] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [sampleLoaded, setSampleLoaded] = useState(false);
  const direction = useDirection(language);
  const styles = useMemo(() => createAppStyles(colors, direction), [colors, direction.rtl]);

  if (fontError) throw fontError;
  if (!fontsLoaded) {
    return (
      <SafeAreaView edges={["top", "bottom"]} style={styles.safe}>
        <StatusBar barStyle={mode === "dark" ? "light-content" : "dark-content"} />
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  const onAdd = (task) => setTasks((current) => [...current, task]);
  const onEdit = (id, patch) =>
    setTasks((current) => current.map((task) => (task.id === id ? { ...task, ...patch } : task)));
  const onDelete = (id) => setTasks((current) => current.filter((task) => task.id !== id));

  const loadSamples = () => {
    const sampleData = loadSampleData();
    setTasks(sampleData.tasks);
    setSchedules(sampleData.schedules);
    setSampleLoaded(true);
  };

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safe}>
      <StatusBar barStyle={mode === "dark" ? "light-content" : "dark-content"} />
      <View style={[styles.topActions, { flexDirection: direction.rowDirection }]}>
        <PressableScale
          accessibilityLabel={t("app.changeLanguage", language)}
          onPress={() => setLanguage((current) => (current === "en" ? "ur" : "en"))}
          style={styles.actionButton}
        >
          <Text style={styles.actionText}>{language === "en" ? t("language.ur", language) : t("language.en", language)}</Text>
        </PressableScale>
        <PressableScale
          accessibilityLabel={t("app.settings", language)}
          onPress={() => setSettingsVisible(true)}
          style={styles.actionButton}
        >
          <Text style={styles.actionText}>{t("app.settings", language)}</Text>
        </PressableScale>
      </View>

      <View style={styles.content}>
        {tab === "tasks" ? (
          <TasksScreen
            tasks={tasks}
            onAdd={onAdd}
            onEdit={onEdit}
            onDelete={onDelete}
            language={language}
          />
        ) : (
          <InsightsScreen schedules={schedules} language={language} />
        )}
      </View>

      <View style={[styles.tabBar, { marginBottom: 8 }]}>
        {tabs.map((item) => (
          <PressableScale
            key={item}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === item }}
            onPress={() => setTab(item)}
            style={[styles.tabButton, tab === item && styles.tabButtonSelected]}
          >
            <Text style={[styles.tabText, tab === item && styles.tabTextSelected]}>
              {t(`app.${item}`, language)}
            </Text>
          </PressableScale>
        ))}
      </View>

      <SettingsModal
        visible={settingsVisible}
        sampleLoaded={sampleLoaded}
        language={language}
        styles={styles}
        onClose={() => setSettingsVisible(false)}
        onLoadSamples={loadSamples}
      />
    </SafeAreaView>
  );
}

function SettingsModal({ visible, sampleLoaded, language, styles, onClose, onLoadSamples }) {
  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View style={styles.modalRoot}>
        <PressableScale
          accessibilityLabel={t("settings.close", language)}
          onPress={onClose}
          style={styles.modalScrim}
        />
        <View style={styles.settingsCard}>
          <View style={styles.settingsHeader}>
            <Text style={styles.settingsTitle}>{t("settings.title", language)}</Text>
            <PressableScale
              accessibilityLabel={t("settings.close", language)}
              onPress={onClose}
              style={styles.closeButton}
            >
              <Text style={styles.closeGlyph}>×</Text>
            </PressableScale>
          </View>
          <Text style={styles.settingsBody}>{t("settings.sampleDescription", language)}</Text>
          <PressableScale
            accessibilityLabel={t("settings.sampleData", language)}
            onPress={onLoadSamples}
            style={styles.sampleButton}
          >
            <Text style={styles.sampleButtonText}>{t("settings.sampleData", language)}</Text>
          </PressableScale>
          {sampleLoaded ? <Text style={styles.loadedText}>{t("settings.sampleLoaded", language)}</Text> : null}
        </View>
      </View>
    </Modal>
  );
}

function createAppStyles(colors, direction) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    loading: { flex: 1, alignItems: "center", justifyContent: "center" },
    topActions: {
      minHeight: 48,
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 20,
      gap: 12,
    },
    actionButton: {
      minHeight: 44,
      minWidth: 48,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 12,
      borderRadius: 999,
      backgroundColor: colors.card,
    },
    actionText: { color: colors.accent, fontSize: 14, fontWeight: "700", fontFamily: direction.fontFamily, lineHeight: 14 * direction.lineHeightMultiplier },
    content: { flex: 1 },
    tabBar: {
      flexDirection: direction.rowDirection,
      marginHorizontal: 20,
      marginTop: 8,
      padding: 6,
      borderRadius: 24,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: colors.shadow,
      shadowOpacity: 0.16,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 7 },
      elevation: 10,
    },
    tabButton: { flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: 18 },
    tabButtonSelected: { backgroundColor: colors.accentSoft },
    tabText: { color: colors.muted, fontSize: 14, fontWeight: "700", fontFamily: direction.fontFamily, lineHeight: 14 * direction.lineHeightMultiplier },
    tabTextSelected: { color: colors.accent },
    modalRoot: { flex: 1, justifyContent: "center", padding: 24, backgroundColor: colors.scrim },
    modalScrim: { ...StyleSheet.absoluteFillObject },
    settingsCard: {
      padding: 22,
      gap: 16,
      borderRadius: 28,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    settingsHeader: { flexDirection: direction.rowDirection, alignItems: "center", justifyContent: "space-between" },
    settingsTitle: { color: colors.text, fontSize: 22, fontWeight: "800", fontFamily: direction.fontFamily, lineHeight: 22 * direction.lineHeightMultiplier, textAlign: direction.textAlign, writingDirection: direction.writingDirection },
    settingsBody: { color: colors.muted, fontSize: 15, lineHeight: 27, fontFamily: direction.fontFamily, textAlign: direction.textAlign, writingDirection: direction.writingDirection },
    closeButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 22, backgroundColor: colors.accentSoft },
    closeGlyph: { color: colors.accent, fontSize: 24 },
    sampleButton: { minHeight: 52, alignItems: "center", justifyContent: "center", paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.accent },
    sampleButtonText: { color: colors.background, fontSize: 15, fontWeight: "800", fontFamily: direction.fontFamily, lineHeight: 15 * direction.lineHeightMultiplier },
    loadedText: { color: colors.accent, fontSize: 14, fontWeight: "700", textAlign: direction.textAlign, fontFamily: direction.fontFamily, lineHeight: 14 * direction.lineHeightMultiplier },
  });
}

const appStyles = StyleSheet.create({ gestureRoot: { flex: 1 } });
