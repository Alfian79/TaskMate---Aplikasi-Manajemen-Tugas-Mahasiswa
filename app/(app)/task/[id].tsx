import AttachmentList from "@/components/AttachmentList";
import DocumentAttachButton from "@/components/DocumentAttachButton";
import GalleryAttachButton from "@/components/GalleryAttachButton";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import EmptyState from "@/components/ui/EmptyState";
import SectionTitle from "@/components/ui/SectionTitle";
import { colors, radius, shadow } from "@/constants/theme";
import { useTasks } from "@/context/TaskContext";
import { formatDue, getCountdown } from "@/utils/dateHelpers";
import { getCourseColor, getPriorityColor, getPriorityLabel, hasActiveReminder } from "@/utils/taskHelpers";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const reminderChoices = [
  { label: "Tepat waktu", minutes: 0 },
  { label: "1 jam", minutes: 60 },
  { label: "1 hari", minutes: 1440 },
];

// MODUL 2 (2.5 Dynamic Route): satu file ini melayani /task/1, /task/2, dst.
export default function TaskDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // useLocalSearchParams: mengambil [id] dari URL, misal /task/2 -> id = "2"
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tasks, toggleTask, addAttachment, removeAttachment, isHydrated, setTaskReminder, startWorking, stopWorking } = useTasks();
  const [isBusy, setIsBusy] = useState(false);

  // useMemo: cari tugas hanya saat tasks atau id berubah
  const task = useMemo(() => tasks.find((t) => t.id === id), [tasks, id]);

  // Saat dibuka dari notifikasi (app baru menyala), data tersimpan masih dibaca
  if (!task && !isHydrated) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!task) {
    return (
      <View style={styles.center}>
        <EmptyState icon="alert-circle-outline" title="Tugas tidak ditemukan" subtitle="Tugas ini mungkin sudah dihapus." />
        {/* router.replace: ganti halaman ini dengan Home (tidak menumpuk riwayat) */}
        <Button label="Ke Beranda" onPress={() => router.replace("/")} style={{ marginTop: 8 }} />
      </View>
    );
  }

  const course = getCourseColor(task.course);
  const countdown = task.dueAt && !task.isCompleted ? getCountdown(task.dueAt) : null;
  const reminderOn = hasActiveReminder(task);

  // [M6-POIN-A][LOKAL] atur / batalkan pengingat dari halaman detail
  async function changeReminder(minutes: number | null) {
    if (!task) return;
    setIsBusy(true);
    try {
      const remindAt =
        minutes === null || !task.dueAt ? null : new Date(new Date(task.dueAt).getTime() - minutes * 60 * 1000);
      if (remindAt && remindAt.getTime() <= Date.now()) {
        Alert.alert("Waktu sudah lewat", "Pilih pengingat yang lebih singkat.");
        return;
      }
      const ok = await setTaskReminder(task, remindAt);
      if (!ok) Alert.alert("Izin ditolak", "Aktifkan izin notifikasi di pengaturan HP.");
    } finally {
      setIsBusy(false);
    }
  }

  // [M6-POIN-A][LOKAL] mulai / hentikan notifikasi status aktif
  async function toggleWorking() {
    if (!task) return;
    setIsBusy(true);
    try {
      if (task.workingId) {
        await stopWorking(task);
      } else {
        const ok = await startWorking(task);
        if (!ok) Alert.alert("Izin ditolak", "Aktifkan izin notifikasi di pengaturan HP.");
      }
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <View style={styles.root}>
      {/* Stack.Screen di dalam halaman: judul header mengikuti judul tugas */}
      <Stack.Screen options={{ title: "Detail Tugas" }} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.courseTag, { backgroundColor: course.bg }]}>
          <Text style={[styles.courseText, { color: course.fg }]}>{task.course}</Text>
        </View>
        <Text style={[styles.title, task.isCompleted && { textDecorationLine: "line-through", color: colors.inkMute }]}>
          {task.title}
        </Text>

        <View style={styles.infoCard}>
          <InfoRow icon="calendar" label="Deadline" value={task.dueAt ? formatDue(task.dueAt) : task.deadline} />
          {countdown ? <InfoRow icon="hourglass" label="Sisa waktu" value={countdown.label} /> : null}
          <InfoRow icon="flag" label="Prioritas" value={getPriorityLabel(task.priority)} dot={getPriorityColor(task.priority)} />
          <InfoRow
            icon={task.isCompleted ? "checkmark-circle" : "ellipse-outline"}
            label="Status"
            value={task.isCompleted ? "Selesai" : "Belum selesai"}
          />
          {task.note ? <InfoRow icon="document-text" label="Catatan" value={task.note} /> : null}
        </View>

        {/* [M6-POIN-A][LOKAL] KARTU STATUS AKTIF */}
        {!task.isCompleted ? (
          <View style={styles.workingCard}>
            <Ionicons name={task.workingId ? "flash" : "flash-outline"} size={20} color={colors.accent} />
            <Text style={styles.workingText}>{task.workingId ? "Sedang dikerjakan" : "Belum dimulai"}</Text>
            <Chip
              label={task.workingId ? "Hentikan" : "Mulai kerjakan"}
              selected={Boolean(task.workingId)}
              tint={colors.accent}
              onPress={toggleWorking}
              disabled={isBusy}
            />
          </View>
        ) : null}

        {/* [M6-POIN-A][LOKAL] KARTU PENGINGAT */}
        {!task.isCompleted && task.dueAt ? (
          <View style={styles.reminderCard}>
            <View style={styles.reminderHead}>
              <Ionicons name={reminderOn ? "notifications" : "notifications-outline"} size={20} color={colors.primary} />
              <Text style={styles.reminderTitle}>
                {reminderOn && task.reminderAt ? `Berbunyi ${formatDue(task.reminderAt)}` : "Pengingat mati"}
              </Text>
              {isBusy ? <ActivityIndicator size="small" color={colors.primary} style={{ marginLeft: "auto" }} /> : null}
            </View>
            <View style={styles.chipWrap}>
              {reminderChoices.map((choice) => (
                <Chip key={choice.label} label={choice.label} onPress={() => changeReminder(choice.minutes)} disabled={isBusy} />
              ))}
              {reminderOn ? <Chip label="Matikan" onPress={() => changeReminder(null)} disabled={isBusy} /> : null}
            </View>
          </View>
        ) : null}

        {/* >>> [M5] BAGIAN LAMPIRAN TUGAS - MULAI */}
        <View style={{ marginTop: 24 }}>
          <SectionTitle title="Lampiran" />
        </View>
        <AttachmentList
          attachments={task.attachments ?? []}
          onRemove={(attachmentId) => removeAttachment(task.id, attachmentId)}
        />

        <View style={styles.attachRow}>
          {/* [M5-POIN-A][DOCUMENT] TOMBOL DOKUMEN */}
          <DocumentAttachButton onPicked={(file) => addAttachment(task.id, file)} />
          {/* [M5-POIN-B][GALLERY] TOMBOL GALERI */}
          <GalleryAttachButton onPicked={(image) => addAttachment(task.id, image)} />
        </View>
        {/* [M5-POIN-A][CAMERA] TOMBOL BUKA KAMERA */}
        <Button
          label="Ambil Foto"
          icon="camera-outline"
          variant="soft"
          onPress={() => router.push({ pathname: "/camera", params: { taskId: task.id } })}
          style={{ marginTop: 10 }}
        />
        {/* <<< [M5] BAGIAN LAMPIRAN TUGAS - SELESAI */}
      </ScrollView>

      {/* Bilah aksi menempel di bawah */}
      <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
        <Button
          label={task.isCompleted ? "Tandai Belum Selesai" : "Tandai Selesai"}
          icon={task.isCompleted ? "arrow-undo" : "checkmark-circle"}
          variant={task.isCompleted ? "outline" : "primary"}
          onPress={() => toggleTask(task.id)}
        />
      </View>
    </View>
  );
}

function InfoRow({ icon, label, value, dot }: { icon: React.ComponentProps<typeof Ionicons>["name"]; label: string; value: string; dot?: string }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Ionicons name={icon} size={16} color={colors.primary} />
      </View>
      <Text style={styles.infoLabel}>{label}</Text>
      <View style={styles.infoValueWrap}>
        {dot ? <View style={[styles.dot, { backgroundColor: dot }]} /> : null}
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg, padding: 24 },
  content: { padding: 20, paddingBottom: 24 },
  courseTag: { alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 5, borderRadius: radius.pill },
  courseText: { fontSize: 12, fontWeight: "700" },
  title: { fontSize: 26, fontWeight: "800", color: colors.ink, marginTop: 12, lineHeight: 32 },
  infoCard: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 6, marginTop: 18, ...shadow(1) },
  infoRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10, paddingHorizontal: 10, gap: 10 },
  infoIcon: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  infoLabel: { fontSize: 13, color: colors.inkMute, fontWeight: "600", width: 78 },
  infoValueWrap: { flex: 1, flexDirection: "row", alignItems: "center", gap: 6 },
  infoValue: { flex: 1, fontSize: 14, color: colors.ink, fontWeight: "700" },
  dot: { width: 9, height: 9, borderRadius: 5 },
  workingCard: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#FFE9E2", borderRadius: radius.lg, padding: 14, marginTop: 14 },
  workingText: { flex: 1, fontSize: 14, fontWeight: "800", color: colors.ink },
  reminderCard: { backgroundColor: colors.primarySoft, borderRadius: radius.lg, padding: 14, marginTop: 14 },
  reminderHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  reminderTitle: { fontSize: 14, fontWeight: "800", color: colors.primaryDark },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  attachRow: { flexDirection: "row", gap: 10, marginTop: 6 },
  bar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    ...shadow(2),
  },
});
