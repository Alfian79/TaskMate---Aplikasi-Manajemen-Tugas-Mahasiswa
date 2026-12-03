import AttachmentList from "@/components/AttachmentList";
import DocumentAttachButton from "@/components/DocumentAttachButton";
import GalleryAttachButton from "@/components/GalleryAttachButton";
import { useTasks } from "@/context/TaskContext";
import { getPriorityColor } from "@/utils/taskHelpers";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useMemo } from "react";
import { Button, ScrollView, StyleSheet, Text, View } from "react-native";

// MODUL 2 (2.5 Dynamic Route): satu file ini melayani /task/1, /task/2, dst.
export default function TaskDetailScreen() {
  const router = useRouter();

  // useLocalSearchParams: mengambil [id] dari URL, misal /task/2 -> id = "2"
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tasks, toggleTask, addAttachment, removeAttachment } = useTasks();

  // useMemo: cari tugas hanya saat tasks atau id berubah
  const task = useMemo(() => tasks.find((t) => t.id === id), [tasks, id]);

  if (!task) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Tugas tidak ditemukan</Text>
        {/* router.replace: ganti halaman ini dengan Home (tidak menumpuk riwayat) */}
        <Button title="Ke Beranda" onPress={() => router.replace("/")} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Stack.Screen di dalam halaman: judul header mengikuti judul tugas */}
      <Stack.Screen options={{ title: task.title }} />

      <Text style={styles.title}>{task.title}</Text>
      <Text style={styles.text}>Mata Kuliah: {task.course}</Text>
      <Text style={styles.text}>Deadline: {task.deadline}</Text>
      <Text style={styles.text}>
        Status: {task.isCompleted ? "Sudah selesai" : "Belum selesai"}
      </Text>
      {task.note ? <Text style={styles.text}>Catatan: {task.note}</Text> : null}

      <View
        style={[
          styles.badge,
          { backgroundColor: getPriorityColor(task.priority) },
        ]}
      >
        <Text style={styles.badgeText}>Prioritas: {task.priority}</Text>
      </View>

      <Button
        title={task.isCompleted ? "Tandai Belum Selesai" : "Tandai Selesai"}
        onPress={() => toggleTask(task.id)}
      />

      {/* >>> [M5] BAGIAN LAMPIRAN TUGAS - MULAI */}
      <Text style={styles.sectionTitle}>Lampiran</Text>
      <AttachmentList
        attachments={task.attachments ?? []}
        onRemove={(attachmentId) => removeAttachment(task.id, attachmentId)}
      />

      {/* [M5-POIN-A][DOCUMENT] TOMBOL DOKUMEN */}
      <View style={styles.action}>
        <DocumentAttachButton onPicked={(file) => addAttachment(task.id, file)} />
      </View>

      {/* [M5-POIN-A][CAMERA] TOMBOL BUKA KAMERA */}
      <View style={styles.action}>
        <Button
          title="Ambil Foto dengan Kamera"
          color="#0f766e"
          onPress={() => router.push({ pathname: "/camera", params: { taskId: task.id } })}
        />
      </View>

      {/* [M5-POIN-B][GALLERY] TOMBOL GALERI */}
      <View style={styles.action}>
        <GalleryAttachButton onPicked={(image) => addAttachment(task.id, image)} />
      </View>
      {/* <<< [M5] BAGIAN LAMPIRAN TUGAS - SELESAI */}

      <View style={{ marginTop: 15 }}>
        <Button title="Kembali" color="#64748b" onPress={() => router.back()} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#f1f5f9" },
  content: { paddingBottom: 60 },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#0f172a",
    marginTop: 20,
    marginBottom: 8,
  },
  action: { marginTop: 10 },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#0f172a",
    marginBottom: 12,
  },
  text: { fontSize: 15, color: "#334155", marginBottom: 6 },
  badge: {
    alignSelf: "flex-start",
    marginVertical: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: { fontSize: 12, fontWeight: "600", color: "#ffffff" },
});
