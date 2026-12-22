import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import EmptyState from "@/components/ui/EmptyState";
import SectionTitle from "@/components/ui/SectionTitle";
import { colors, radius, shadow } from "@/constants/theme";
import {
  cancelAllNotifications,
  cancelNotification,
  DAILY_ALARM_ID,
  describeTrigger,
  ensureNotificationPermission,
  listScheduledNotifications,
  loadDailyAlarmSetting,
  saveDailyAlarmSetting,
  scheduleDailyAlarm,
  scheduleInSeconds,
  scheduleInstant,
} from "@/lib/notificationService";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";
import { useCallback, useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const alarmTimes = [
  { label: "06.00", hour: 6, minute: 0 },
  { label: "07.30", hour: 7, minute: 30 },
  { label: "12.00", hour: 12, minute: 0 },
  { label: "19.00", hour: 19, minute: 0 },
  { label: "21.00", hour: 21, minute: 0 },
];

// MODUL 6 (Bab 2 - Local Notification): layar uji notifikasi yang dibuat & dijadwalkan di HP sendiri.
export default function LocalNotificationScreen() {
  const insets = useSafeAreaInsets();
  const [scheduled, setScheduled] = useState<Notifications.NotificationRequest[]>([]);
  const [alarmIndex, setAlarmIndex] = useState(1);

  // Baca daftar jadwal langsung dari sistem operasi (bukan dari state aplikasi)
  const refresh = useCallback(async () => {
    const list = await listScheduledNotifications();
    setScheduled(list);
  }, []);

  useEffect(() => {
    // [M6-POIN-A][LOKAL] pulihkan jam & status alarm yang tersimpan
    async function restore() {
      const list = await listScheduledNotifications();
      const saved = await loadDailyAlarmSetting();
      if (saved) {
        const index = alarmTimes.findIndex((t) => t.hour === saved.hour && t.minute === saved.minute);
        if (index >= 0) setAlarmIndex(index);
        // status aktif tersimpan tetapi jadwal di sistem hilang -> jadwalkan lagi
        if (saved.enabled && !list.some((item) => item.identifier === DAILY_ALARM_ID)) {
          await scheduleDailyAlarm(saved.hour, saved.minute);
          setScheduled(await listScheduledNotifications());
          return;
        }
      }
      setScheduled(list);
    }
    restore().catch(() => {});
  }, []);

  // Semua aksi lewat satu fungsi: pastikan izin dulu, jalankan, lalu segarkan daftar
  async function run(action: () => Promise<unknown>, successHaptic = true) {
    const allowed = await ensureNotificationPermission();
    if (!allowed) {
      Alert.alert("Izin ditolak", "Aktifkan izin notifikasi untuk TaskMate di pengaturan HP.");
      return;
    }
    await action();
    if (successHaptic) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    await refresh();
  }

  // Alarm dibatalkan lewat jalur mana pun (tempat sampah / batalkan semua) -> status tersimpan ikut mati
  async function markAlarmOff() {
    await saveDailyAlarmSetting({
      enabled: false,
      hour: alarmTimes[alarmIndex].hour,
      minute: alarmTimes[alarmIndex].minute,
    });
  }

  const alarmScheduled = scheduled.some((item) => item.identifier === DAILY_ALARM_ID);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* [M6-POIN-A][LOKAL] NOTIFIKASI SEGERA & TERTUNDA */}
      <View style={styles.card}>
        <View style={styles.cardHead}>
          <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="flash" size={18} color={colors.primary} />
          </View>
          <Text style={styles.cardTitle}>Uji notifikasi</Text>
        </View>
        <View style={styles.row}>
          <Button
            label="Sekarang"
            icon="notifications"
            style={{ flex: 1 }}
            onPress={() =>
              run(() => scheduleInstant("TaskMate", "Notifikasi lokal tampil seketika.", { screen: "/" }))
            }
          />
          <Button
            label="5 detik lagi"
            icon="timer-outline"
            variant="soft"
            style={{ flex: 1 }}
            onPress={() =>
              run(() => scheduleInSeconds(5, "TaskMate", "Notifikasi ini dijadwalkan 5 detik lalu.", { screen: "/" }))
            }
          />
        </View>
        <Text style={styles.hint}>Tutup aplikasi sebelum 5 detik habis untuk melihatnya muncul di latar belakang.</Text>
      </View>

      {/* [M6-POIN-A][LOKAL] ALARM HARIAN */}
      <View style={styles.card}>
        <View style={styles.cardHead}>
          <View style={[styles.icon, { backgroundColor: "#FFE9E2" }]}>
            <Ionicons name="alarm" size={18} color={colors.accent} />
          </View>
          <Text style={styles.cardTitle}>Alarm harian</Text>
          {alarmScheduled ? (
            <View style={styles.activeTag}>
              <Text style={styles.activeText}>Aktif</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.wrapRow}>
          {alarmTimes.map((time, i) => (
            <Chip key={time.label} label={time.label} selected={i === alarmIndex} onPress={() => setAlarmIndex(i)} />
          ))}
        </View>
        <View style={[styles.row, { marginTop: 14 }]}>
          <Button
            label={alarmScheduled ? "Ganti jam" : "Aktifkan"}
            icon="checkmark"
            style={{ flex: 1 }}
            onPress={() =>
              run(async () => {
                await cancelNotification(DAILY_ALARM_ID).catch(() => {}); // ID tetap -> ganti jadwal lama
                await scheduleDailyAlarm(alarmTimes[alarmIndex].hour, alarmTimes[alarmIndex].minute);
                await saveDailyAlarmSetting({
                  enabled: true,
                  hour: alarmTimes[alarmIndex].hour,
                  minute: alarmTimes[alarmIndex].minute,
                });
              })
            }
          />
          {alarmScheduled ? (
            <Button
              label="Matikan"
              variant="danger"
              style={{ flex: 1 }}
              onPress={async () => {
                await cancelNotification(DAILY_ALARM_ID);
                await saveDailyAlarmSetting({
                  enabled: false,
                  hour: alarmTimes[alarmIndex].hour,
                  minute: alarmTimes[alarmIndex].minute,
                });
                await refresh();
              }}
            />
          ) : null}
        </View>
      </View>

      {/* DAFTAR JADWAL DARI SISTEM */}
      <SectionTitle
        title="Jadwal aktif"
        right={
          scheduled.length > 0 ? (
            <Chip
              label="Batalkan semua"
              onPress={async () => {
                await cancelAllNotifications();
                await markAlarmOff();
                await refresh();
              }}
            />
          ) : null
        }
      />
      {scheduled.length === 0 ? (
        <EmptyState icon="notifications-off-outline" title="Belum ada jadwal" subtitle="Notifikasi terjadwal akan muncul di sini." />
      ) : (
        scheduled.map((item) => (
          <View key={item.identifier} style={styles.item}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={styles.itemTitle}>
                {item.content.title}
              </Text>
              <Text numberOfLines={1} style={styles.itemBody}>
                {item.content.body}
              </Text>
              <Text style={styles.itemWhen}>{describeTrigger(item.trigger)}</Text>
            </View>
            <Ionicons
              name="trash-outline"
              size={22}
              color={colors.danger}
              onPress={async () => {
                await cancelNotification(item.identifier);
                if (item.identifier === DAILY_ALARM_ID) await markAlarmOff();
                await refresh();
              }}
              suppressHighlighting
            />
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16, marginBottom: 16, ...shadow(1) },
  cardHead: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 },
  icon: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontSize: 16, fontWeight: "800", color: colors.ink, flex: 1 },
  row: { flexDirection: "row", gap: 10 },
  wrapRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  hint: { fontSize: 12, color: colors.inkMute, marginTop: 12, lineHeight: 17 },
  activeTag: { backgroundColor: colors.successSoft, paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill },
  activeText: { fontSize: 11, fontWeight: "800", color: colors.success },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 10,
    ...shadow(1),
  },
  itemTitle: { fontSize: 14, fontWeight: "700", color: colors.ink },
  itemBody: { fontSize: 12, color: colors.inkSoft, marginTop: 2 },
  itemWhen: { fontSize: 12, color: colors.primary, fontWeight: "700", marginTop: 4 },
});
