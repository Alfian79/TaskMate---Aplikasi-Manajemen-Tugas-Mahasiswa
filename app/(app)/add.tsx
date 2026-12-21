import { Priority } from "@/constants";
import { useTasks } from "@/context/TaskContext";
import { saveTaskToServer } from "@/services/taskService";
import { getPriorityColor } from "@/utils/taskHelpers";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Alert,
  Button,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

const priorityOptions: Priority[] = ["High", "Medium", "Low"];

export default function AddTaskScreen() {
  const router = useRouter();
  const { tasks, addTask } = useTasks(); // useContext: daftar & fungsi untuk menambah tugas

  // MODUL 3: true selama proses "menyimpan ke server" berjalan (tombol dinonaktifkan)
  const [isSaving, setIsSaving] = useState(false);

  // useState: menampung input user pada form
  const [title, setTitle] = useState("");
  const [course, setCourse] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [priority, setPriority] = useState<Priority>("Medium");

  // useRef: referensi ke TextInput agar fokus bisa dipindah tanpa memicu re-render
  const courseRef = useRef<React.ComponentRef<typeof TextInput>>(null); // [M5-BUGFIX]
  const deadlineRef = useRef<React.ComponentRef<typeof TextInput>>(null); // [M5-BUGFIX]

  // canGoBack: cek dulu apakah ada halaman sebelumnya. Jika tidak, replace ke Home.
  function goBackSafely() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  }

  function handleSave() {
    if (!title.trim() || !course.trim() || !date.trim() || !time.trim()) {
      Alert.alert("Peringatan", "Semua kolom harus diisi!");
      return;
    }

    const deadline = `${date.trim()} ${time.trim()}`;
    const due = new Date(`${date.trim()}T${time.trim()}:00`);
    if (
      !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(deadline) ||
      !(due.getTime() > Date.now())
    ) {
      Alert.alert(
        "Peringatan",
        "Isi tanggal YYYY-MM-DD dan jam HH:mm di masa depan.",
      );
      return;
    }

    const newTask = {
      title: title.trim(),
      course: course.trim(),
      deadline,
      dueAt: due.toISOString(),
      priority,
    };

    setIsSaving(true);

    // MODUL 3: .then() / .catch() / .finally() pada Promise buatan sendiri (saveTaskToServer)
    saveTaskToServer(
      newTask,
      tasks.map((task) => task.title),
    )
      .then((savedTask) => {
        // dijalankan saat Promise di-resolve (berhasil)
        addTask(savedTask);
        // Kembali ke Home; teks "Daftar diperbarui" muncul di sana (lihat useEffect di index.tsx)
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
    <View style={styles.container}>
      <Text style={styles.title}>Tambah Tugas Baru</Text>

      <TextInput
        placeholder="Judul Tugas"
        style={styles.input}
        value={title}
        onChangeText={setTitle}
        returnKeyType="next"
        onSubmitEditing={() => courseRef.current?.focus()}
      />
      <TextInput
        ref={courseRef}
        placeholder="Mata Kuliah"
        style={styles.input}
        value={course}
        onChangeText={setCourse}
        returnKeyType="next"
        onSubmitEditing={() => deadlineRef.current?.focus()}
      />
      <TextInput
        ref={deadlineRef}
        placeholder="Tanggal (2026-12-31)"
        style={styles.input}
        value={date}
        onChangeText={setDate}
      />
      <TextInput
        placeholder="Jam (14:30)"
        style={styles.input}
        value={time}
        onChangeText={setTime}
      />

      <Text style={styles.label}>Prioritas</Text>
      <View style={styles.priorityRow}>
        {priorityOptions.map((option) => (
          <Pressable
            key={option}
            onPress={() => setPriority(option)}
            style={[
              styles.priorityButton,
              {
                backgroundColor:
                  priority === option ? getPriorityColor(option) : "#e2e8f0",
              },
            ]}
          >
            <Text
              style={{
                color: priority === option ? "#fff" : "#334155",
                fontWeight: "600",
              }}
            >
              {option}
            </Text>
          </Pressable>
        ))}
      </View>

      <Button
        title={isSaving ? "Menyimpan..." : "Simpan Tugas"}
        onPress={handleSave}
        disabled={isSaving}
      />

      <View style={{ marginTop: 15 }}>
        {/* router.back: kembali ke halaman sebelumnya */}
        <Button
          title="Kembali"
          color="#64748b"
          onPress={goBackSafely}
          disabled={isSaving}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
    color: "#333",
  },
  input: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    backgroundColor: "#f8fafc",
  },
  label: { fontSize: 14, color: "#475569", marginBottom: 8 },
  priorityRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  priorityButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
});
