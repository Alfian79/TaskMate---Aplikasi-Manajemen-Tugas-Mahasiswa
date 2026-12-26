import Button from "@/components/ui/Button";
import { colors, radius, shadow } from "@/constants/theme";
import {
  registerForPushNotificationsAsync,
  remotePushSupported,
  sendPushNotification,
} from "@/lib/notificationService";
import { Ionicons } from "@expo/vector-icons";
import { PUSH_TOKEN_KEY } from "@/lib/sessionCleanup";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clipboard from "expo-clipboard";
import * as Device from "expo-device";
import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const TOKEN_KEY = PUSH_TOKEN_KEY;

type Status = { ok: boolean; text: string } | null;

// MODUL 6 (Bab 3 & 4 - Push Notification): ambil token perangkat, lalu uji kirim push ke HP ini.
export default function PushScreen() {
  const insets = useSafeAreaInsets();
  const [token, setToken] = useState<string | null>(null);
  const [permission, setPermission] = useState<string>("...");
  const [isRegistering, setIsRegistering] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  // Muat token tersimpan + status izin saat layar dibuka
  useEffect(() => {
    AsyncStorage.getItem(TOKEN_KEY)
      .then((saved) => saved && setToken(saved))
      .catch(() => {});
    Notifications.getPermissionsAsync()
      .then((p) => setPermission(p.granted ? "Diizinkan" : p.canAskAgain ? "Belum diminta" : "Ditolak"))
      .catch(() => setPermission("Tidak diketahui"));
  }, []);

  // [M6-POIN-B][TOKEN] tombol "Daftarkan perangkat"
  async function handleRegister() {
    setIsRegistering(true);
    setStatus(null);
    const result = await registerForPushNotificationsAsync();
    if (result.ok) {
      setToken(result.token);
      setPermission("Diizinkan");
      AsyncStorage.setItem(TOKEN_KEY, result.token).catch(() => {});
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setStatus({ ok: true, text: "Perangkat terdaftar." });
    } else {
      setStatus({ ok: false, text: result.message });
    }
    setIsRegistering(false);
  }

  async function handleCopy() {
    if (!token) return;
    await Clipboard.setStringAsync(token);
    Haptics.selectionAsync().catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  // [M6-POIN-C][PUSH-JARAK-JAUH] kirim push ke token milik sendiri lewat Expo Push API
  async function handleSendTest() {
    if (!token) return;
    setIsSending(true);
    const result = await sendPushNotification(token, {
      title: "TaskMate",
      body: "Push dari server Expo berhasil sampai.",
      data: { screen: "/" },
    });
    setStatus({ ok: result.ok, text: result.message });
    setIsSending(false);
  }

  const rows = [
    { label: "Perangkat", value: Device.isDevice ? "HP fisik" : "Emulator", ok: Device.isDevice },
    { label: "Izin", value: permission, ok: permission === "Diizinkan" },
    { label: "Push jarak jauh", value: remotePushSupported ? "Didukung" : "Perlu dev build", ok: remotePushSupported },
  ];

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.card}>
        {rows.map((row) => (
          <View key={row.label} style={styles.statusRow}>
            <Ionicons
              name={row.ok ? "checkmark-circle" : "close-circle"}
              size={20}
              color={row.ok ? colors.success : colors.danger}
            />
            <Text style={styles.statusLabel}>{row.label}</Text>
            <Text style={styles.statusValue}>{row.value}</Text>
          </View>
        ))}
      </View>

      <Button
        label={token ? "Daftarkan ulang" : "Daftarkan perangkat"}
        icon="phone-portrait-outline"
        onPress={handleRegister}
        loading={isRegistering}
        variant={token ? "soft" : "primary"}
      />

      {token ? (
        <Animated.View entering={FadeInDown.springify().damping(16)} style={[styles.card, { marginTop: 16 }]}>
          <Text style={styles.tokenLabel}>Token push</Text>
          <Text selectable style={styles.token}>
            {token}
          </Text>
          <View style={styles.row}>
            <Button
              label={copied ? "Tersalin" : "Salin"}
              icon={copied ? "checkmark" : "copy-outline"}
              variant="outline"
              onPress={handleCopy}
              style={{ flex: 1 }}
            />
            <Button
              label="Kirim uji"
              icon="paper-plane"
              onPress={handleSendTest}
              loading={isSending}
              style={{ flex: 1 }}
            />
          </View>
        </Animated.View>
      ) : null}

      {status ? (
        <Animated.View
          entering={FadeInDown}
          style={[styles.banner, { backgroundColor: status.ok ? colors.successSoft : colors.dangerSoft }]}
        >
          <Ionicons
            name={status.ok ? "checkmark-circle" : "alert-circle"}
            size={18}
            color={status.ok ? colors.success : colors.danger}
          />
          <Text style={[styles.bannerText, { color: status.ok ? colors.success : colors.danger }]}>{status.text}</Text>
        </Animated.View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16, marginBottom: 16, ...shadow(1) },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  statusLabel: { flex: 1, fontSize: 14, color: colors.inkSoft, fontWeight: "600" },
  statusValue: { fontSize: 14, color: colors.ink, fontWeight: "800" },
  tokenLabel: { fontSize: 12, fontWeight: "700", color: colors.inkMute, marginBottom: 6 },
  token: {
    fontSize: 13,
    color: colors.ink,
    backgroundColor: colors.bg,
    borderRadius: radius.sm,
    padding: 12,
    marginBottom: 14,
    fontFamily: undefined,
  },
  row: { flexDirection: "row", gap: 10 },
  banner: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: radius.md, padding: 12, marginTop: 4 },
  bannerText: { flex: 1, fontSize: 13, fontWeight: "700" },
});
