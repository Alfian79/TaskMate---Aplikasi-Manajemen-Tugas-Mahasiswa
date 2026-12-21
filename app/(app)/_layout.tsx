import { TaskProvider } from "@/context/TaskContext";
import { useNotificationRouting } from "@/hooks/useNotificationRouting";
import { Stack } from "expo-router";

// MODUL 2 (2.7 Layout Page & 3.2 Stack) + MODUL 4: layout untuk area yang dilindungi login.
// Folder "(app)" adalah route group: tidak muncul di URL, jadi "/" tetap Home, "/add" tetap Tambah Tugas.
// TaskProvider ada di sini (bukan di root) supaya daftar tugas ikut hilang saat user keluar.
// Dipisah agar listener baru aktif setelah login dan data tugas selesai dimuat
function AppStack() {
  useNotificationRouting();
  return (
    <Stack>
      <Stack.Screen name="push" options={{ title: "Notifikasi" }} />
      {/* Halaman Utama TaskMate -> route "/" */}
      <Stack.Screen name="index" options={{ title: "TaskMate - Home" }} />
      {/* Form Tambah Tugas -> route "/add" */}
      <Stack.Screen name="add" options={{ title: "Tambah Tugas" }} />
      {/* Dynamic route -> "/task/1", "/task/2", dst. (judul diatur di halamannya) */}
      <Stack.Screen name="task/[id]" options={{ title: "Detail Tugas" }} />
      {/* [M5-POIN-A][CAMERA] ROUTE HALAMAN KAMERA -> "/camera" */}
      <Stack.Screen name="camera" options={{ title: "Kamera" }} />
    </Stack>
  );
}

export default function AppLayout() {
  return (
    <TaskProvider>
      <AppStack />
    </TaskProvider>
  );
}
