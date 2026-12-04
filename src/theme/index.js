import { useColorScheme } from "react-native";

const palettes = {
  light: {
    background: "#FFF9F2",
    surface: "#FFFEFC",
    card: "#FFFFFF",
    text: "#18232C",
    muted: "#63717A",
    border: "#E9E5DE",
    shadow: "#29343B",
    overlay: "rgba(255, 255, 255, 0.82)",
    scrim: "rgba(20, 29, 34, 0.42)",
    accent: "#D95583",
    accentSoft: "#FCE8EF",
    danger: "#B53F3A",
    heroText: "#FFFFFF",
    heroOrb: "rgba(255, 255, 255, 0.12)",
    heroRule: "rgba(255, 255, 255, 0.26)",
    barStripe: "rgba(255, 255, 255, 0.42)",
    shimmerGradient: ["rgba(255, 255, 255, 0)", "rgba(255, 255, 255, 0.48)", "rgba(255, 255, 255, 0)"],
    utilities: {
      electricity: { color: "#8C6000", bright: "#D9A92F", foreground: "#2D2100", tint: "#FFF2CE" },
      gas: { color: "#A94310", bright: "#E96F4F", foreground: "#301306", tint: "#FFE3D8" },
      water: { color: "#155F99", bright: "#268FD6", foreground: "#071B2E", tint: "#DFF1FF" },
    },
    gradient: ["#176B68", "#207A70"],
    barTrack: "#E5E7E1",
    skeleton: "#E5E3DC",
  },
  dark: {
    background: "#0A1421",
    surface: "rgba(17, 31, 47, 0.94)",
    card: "rgba(22, 38, 56, 0.88)",
    text: "#F2F6F8",
    muted: "#B0BFCA",
    border: "rgba(213, 230, 241, 0.12)",
    shadow: "#02070D",
    overlay: "rgba(19, 34, 50, 0.88)",
    scrim: "rgba(0, 0, 0, 0.58)",
    accent: "#FF9EBB",
    accentSoft: "rgba(255, 158, 187, 0.16)",
    danger: "#FF8D82",
    heroText: "#FFFFFF",
    heroOrb: "rgba(255, 255, 255, 0.1)",
    heroRule: "rgba(255, 255, 255, 0.24)",
    barStripe: "rgba(255, 255, 255, 0.26)",
    shimmerGradient: ["rgba(255, 255, 255, 0)", "rgba(255, 255, 255, 0.42)", "rgba(255, 255, 255, 0)"],
    utilities: {
      electricity: { color: "#FFE08A", bright: "#FFC43D", foreground: "#352900", tint: "rgba(255, 196, 61, 0.15)" },
      gas: { color: "#FFB28C", bright: "#FF824D", foreground: "#3A180A", tint: "rgba(255, 130, 77, 0.15)" },
      water: { color: "#91CCFF", bright: "#4BAAFF", foreground: "#082843", tint: "rgba(75, 170, 255, 0.15)" },
    },
    gradient: ["#14515F", "#216F6A"],
    barTrack: "#263849",
    skeleton: "#25394C",
  },
};

const tokens = {
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 },
  radius: { sm: 12, md: 18, lg: 24, xl: 30, pill: 999 },
  typography: { caption: 12, small: 14, body: 16, subtitle: 18, title: 26, display: 38 },
  shadow: {
    card: { elevation: 5, shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
    floating: { elevation: 12, shadowOpacity: 0.22, shadowRadius: 24, shadowOffset: { width: 0, height: 10 } },
  },
};

export function useTheme() {
  const scheme = useColorScheme();
  const mode = scheme === "dark" ? "dark" : "light";
  return { ...tokens, colors: palettes[mode], mode };
}

export { palettes, tokens };
