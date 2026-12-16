// DESIGN TOKENS TaskMate: semua warna, jarak, dan bayangan dikumpulkan di satu tempat
// supaya tampilan konsisten di semua layar (ubah di sini, seluruh aplikasi ikut berubah).
import { Platform, ViewStyle } from "react-native";

export const colors = {
  bg: "#F5F4FB",
  surface: "#FFFFFF",
  surfaceAlt: "#EFEDF8",
  ink: "#17143A",
  inkSoft: "#5D5A7A",
  inkMute: "#9794B3",
  line: "#E7E4F3",
  primary: "#5B3DF5",
  primaryDark: "#4328D6",
  primarySoft: "#ECE8FF",
  accent: "#FF7A59",
  success: "#16A36A",
  successSoft: "#DDF6EA",
  warning: "#F59E0B",
  warningSoft: "#FFF1D6",
  danger: "#EF4444",
  dangerSoft: "#FDE4E4",
  white: "#FFFFFF",
} as const;

// Gradasi untuk kartu utama (HeroCard) dan header halaman masuk
export const gradients = {
  hero: ["#5B3DF5", "#7C4DFF", "#B05CF0"] as const,
} as const;

export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;

// Bayangan lintas platform: iOS memakai shadow*, Android memakai elevation
export function shadow(level: 1 | 2 | 3): ViewStyle {
  const config = {
    1: { opacity: 0.06, radius: 6, y: 2, elevation: 2 },
    2: { opacity: 0.1, radius: 14, y: 6, elevation: 5 },
    3: { opacity: 0.18, radius: 22, y: 12, elevation: 10 },
  }[level];

  return Platform.select<ViewStyle>({
    ios: {
      shadowColor: "#2A1A8F",
      shadowOpacity: config.opacity,
      shadowRadius: config.radius,
      shadowOffset: { width: 0, height: config.y },
    },
    default: { elevation: config.elevation },
  }) as ViewStyle;
}

// Palet warna per mata kuliah (dipilih otomatis dari nama mata kuliah)
export const coursePalette = [
  { fg: "#5B3DF5", bg: "#ECE8FF" },
  { fg: "#0E9F8E", bg: "#DAF4F0" },
  { fg: "#E5484D", bg: "#FDE8E8" },
  { fg: "#D97706", bg: "#FEF0D5" },
  { fg: "#2563EB", bg: "#E0EBFF" },
  { fg: "#C026D3", bg: "#F9E3FC" },
  { fg: "#16A34A", bg: "#DFF5E6" },
] as const;
