import { colors, gradients, radius, shadow } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

type Props = { total: number; completed: number; dueToday: number };

// Kartu utama beranda: gradien ungu, ringkasan hari ini, dan bar progres yang beranimasi.
export default function HeroCard({ total, completed, dueToday }: Props) {
  const ratio = total === 0 ? 0 : completed / total;
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(withTiming(ratio, { duration: 700, easing: Easing.out(Easing.cubic) }));
  }, [ratio, progress]);

  const barStyle = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%` }));

  return (
    <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
      <View style={styles.circleA} />
      <View style={styles.circleB} />

      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Tenggat hari ini</Text>
          <Text style={styles.big}>{dueToday}</Text>
        </View>
        <View style={styles.badge}>
          <Ionicons name="flame" size={16} color={colors.accent} />
          <Text style={styles.badgeText}>{Math.round(ratio * 100)}%</Text>
        </View>
      </View>

      <View style={styles.track}>
        <Animated.View style={[styles.fill, barStyle]} />
      </View>
      <Text style={styles.foot}>
        {completed} dari {total} tugas selesai
      </Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, padding: 20, overflow: "hidden", ...shadow(3) },
  circleA: { position: "absolute", right: -30, top: -40, width: 140, height: 140, borderRadius: 70, backgroundColor: "rgba(255,255,255,0.12)" },
  circleB: { position: "absolute", right: 40, bottom: -50, width: 100, height: 100, borderRadius: 50, backgroundColor: "rgba(255,255,255,0.08)" },
  topRow: { flexDirection: "row", alignItems: "center" },
  label: { color: "rgba(255,255,255,0.8)", fontSize: 13, fontWeight: "600" },
  big: { color: colors.white, fontSize: 44, fontWeight: "800", lineHeight: 50 },
  badge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: colors.white, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill },
  badgeText: { fontWeight: "800", color: colors.ink, fontSize: 13 },
  track: { height: 10, borderRadius: 5, backgroundColor: "rgba(255,255,255,0.25)", marginTop: 16, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 5, backgroundColor: colors.white },
  foot: { color: "rgba(255,255,255,0.9)", fontSize: 12, fontWeight: "600", marginTop: 8 },
});
