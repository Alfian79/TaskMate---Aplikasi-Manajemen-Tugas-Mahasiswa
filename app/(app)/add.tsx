import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import Field from "@/components/ui/Field";
import PressableScale from "@/components/ui/PressableScale";
import { Priority } from "@/constants";
import { colors, radius, shadow } from "@/constants/theme";
import { useTasks } from "@/context/TaskContext";
import { saveTaskToServer } from "@/services/taskService";
import { buildDayOptions, combineDateAndTime, formatDue } from "@/utils/dateHelpers";
import { getPriorityColor, getPriorityLabel } from "@/utils/taskHelpers";
import { useRouter } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const priorityOptions: Priority[] = ["High", "Medium", "Low"];
const timeOptions = [
  { label: "08.00", hour: 8, minute: 0 },
  { label: "10.00", hour: 10, minute: 0 },
  { label: "13.00", hour: 13, minute: 0 },
  { label: "16.00", hour: 16, minute: 0 },
  { label: "20.00", hour: 20, minute: 0 },
  { label: "23.59", hour: 23, minute: 59 },
];
// pengingat: berapa menit sebelum deadline (null = tanpa pengingat)
const reminderOptions: { label: string; minutes: number | null }[] = [
  { label: "Tanpa", minutes: null },
  { label: "Tepat waktu", minutes: 0 },
  { label: "1 jam", minutes: 60 },
  { label: "1 hari", minutes: 1440 },
];

export default function AddTaskScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { tasks, addTask, setTaskReminder } = useTasks(); // useContext

  // MODUL 3: true selama proses "menyimpan ke server" berjalan (tombol dinonaktifkan)
  const [isSaving, setIsSaving] = useState(false);

  // useState: menampung input user pada form
  const [title, setTitle] = useState("");
  const [course, setCourse] = useState("");
  const [dayIndex, setDayIndex] = useState(1); // bawaan: besok
  const [timeIndex, setTimeIndex] = useState(2); // bawaan: 13.00
  const [priority, setPriority] = useState<Priority>("Medium");
  const [reminderIndex, setReminderIndex] = useState(2); // bawaan: 1 jam sebelumnya

  // useRef: referensi ke TextInput agar fokus bisa dipindah tanpa memicu re-render
  const courseRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const [openedAt] = useState(() => Date.now()); // waktu form dibuka (acuan "sudah lewat")
  const dayOptions = useMemo(() => buildDayOptions(7), []);
  const courseSuggestions = useMemo(
    () => Array.from(new Set(tasks.map((t) => t.course))).filter((c) => c !== "Impor dari Server").slice(0, 5),
    [tasks],
  );

  // Waktu deadline hasil gabungan pilihan tanggal + jam
  const dueDate = combineDateAndTime(dayOptions[dayIndex].date, timeOptions[timeIndex].hour, timeOptions[timeIndex].minute);
  const isPast = dueDate.getTime() <= openedAt;

  // canGoBack: cek dulu apakah ada halaman sebelumnya. Jika tidak, replace ke Home.
  function goBackSafely() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  }

  function handleSave() {
    if (!title.trim() || !course.trim()) {
      Alert.alert("Peringatan", "Judul dan mata kuliah harus diisi!");
      return;
    }
    if (isPast) {
      Alert.alert("Peringatan", "Waktu deadline sudah lewat. Pilih jam yang lebih akhir.");
      return;
    }

    const dueAt = dueDate.toISOString();
    const newTask = {
      title: title.trim(),
      course: course.trim(),
      deadline: formatDue(dueAt),
      dueAt,
      priority,
    };

    setIsSaving(true);

    // MODUL 3: .then() / .catch() / .finally() pada Promise buatan sendiri (saveTaskToServer)
    saveTaskToServer(
      newTask,
      tasks.map((task) => task.title),
    )
      .then(async (savedTask) => {
        // dijalankan saat Promise di-resolve (berhasil)
        const created = addTask(savedTask);

        // [M6-POIN-A][LOKAL] jadwalkan pengingat sesuai pilihan (jika ada)
        const offset = reminderOptions[reminderIndex].minutes;
        if (offset !== null) {
          const remindAt = new Date(dueDate.getTime() - offset * 60 * 1000);
          const ok = await setTaskReminder(created, remindAt);
          if (!ok) {
            Alert.alert("Pengingat tidak aktif", "Izin notifikasi belum diberikan, tugas tetap tersimpan.");
          }
        }
        goBackSafely();
      })
      .catch((error: Error) => {
        // dijalankan saat Promise di-reject (gagal)
        Alert.alert("Gagal menyimpan", error.message);
      })
      .finally(() => {
        setIsSaving(false); // tombol aktif kembali
      });
  }


  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: 24 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Field
          label="Judul tugas"
          placeholder="Contoh: Laporan praktikum"
          value={title}
          onChangeText={setTitle}
          returnKeyType="next"
          onSubmitEditing={() => courseRef.current?.focus()}
        />
        <Field
          ref={courseRef}
          label="Mata kuliah"
          placeholder="Contoh: Pemrograman Mobile"
          value={course}
          onChangeText={setCourse}
          style={{ marginBottom: 0 }}
        />
        {courseSuggestions.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {courseSuggestions.map((name) => (
              <Chip key={name} label={name} selected={course === name} onPress={() => setCourse(name)} />
            ))}
          </ScrollView>
        ) : null}

        <Text style={styles.label}>Tanggal deadline</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {dayOptions.map((option, i) => {
            const active = i === dayIndex;
            return (
              <PressableScale
                key={i}
                onPress={() => setDayIndex(i)}
                style={[styles.dayChip, active && { backgroundColor: colors.primary, borderColor: colors.primary }]}
              >
                <Text style={[styles.dayTop, active && { color: "rgba(255,255,255,0.85)" }]}>{option.top}</Text>
                <Text style={[styles.dayBottom, active && { color: colors.white }]}>{option.bottom}</Text>
              </PressableScale>
            );
          })}
        </ScrollView>

        <Text style={styles.label}>Jam</Text>
        <View style={styles.wrapRow}>
          {timeOptions.map((option, i) => (
            <Chip key={option.label} label={option.label} selected={i === timeIndex} onPress={() => setTimeIndex(i)} />
          ))}
        </View>
        {isPast ? <Text style={styles.warn}>Jam ini sudah lewat untuk tanggal yang dipilih.</Text> : null}

        <Text style={styles.label}>Prioritas</Text>
        <View style={styles.segment}>
          {priorityOptions.map((option) => {
            const active = priority === option;
            return (
              <PressableScale
                key={option}
                onPress={() => setPriority(option)}
                scaleTo={0.97}
                style={[styles.segmentItem, active && { backgroundColor: getPriorityColor(option) }]}
              >
                <Text style={[styles.segmentText, active && { color: colors.white }]}>{getPriorityLabel(option)}</Text>
              </PressableScale>
            );
          })}
        </View>

        <Text style={styles.label}>Ingatkan saya</Text>
        <View style={styles.wrapRow}>
          {reminderOptions.map((option, i) => (
            <Chip key={option.label} label={option.label} selected={i === reminderIndex} onPress={() => setReminderIndex(i)} />
          ))}
        </View>
      </ScrollView>

      {/* Bilah simpan menempel di bawah dan menghormati area aman */}
      <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
        <Button label="Simpan Tugas" icon="checkmark" onPress={handleSave} loading={isSaving} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20 },
  label: { fontSize: 13, fontWeight: "700", color: colors.inkSoft, marginTop: 18, marginBottom: 10 },
  chipRow: { gap: 8, paddingVertical: 10 },
  wrapRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  dayChip: {
    width: 78,
    paddingVertical: 10,
    borderRadius: radius.md,
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  dayTop: { fontSize: 12, fontWeight: "600", color: colors.inkMute },
  dayBottom: { fontSize: 14, fontWeight: "800", color: colors.ink, marginTop: 2 },
  warn: { color: colors.danger, fontSize: 12, fontWeight: "600", marginTop: 8 },
  segment: {
    flexDirection: "row",
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },
  segmentItem: { flex: 1, height: 42, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  segmentText: { fontSize: 14, fontWeight: "700", color: colors.inkSoft },
  bar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    ...shadow(2),
  },
});
