import { colors } from "@/constants/theme";
import { TaskProvider } from "@/context/TaskContext";
import { Stack } from "expo-router";

// MODUL 2 (2.7 Layout Page & 3.2 Stack) + MODUL 4: layout untuk area yang dilindungi login.
// Folder "(app)" adalah route group: tidak muncul di URL, jadi "/" tetap Home, "/add" tetap Tambah Tugas.
// TaskProvider ada di sini (bukan di root) supaya daftar tugas ikut hilang saat user keluar.
export default function AppLayout() {
  return (
    <TaskProvider>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.ink,
          headerTitleStyle: { fontWeight: "800" },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: "minimal",
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        {/* Halaman Utama TaskMate -> route "/" (header sendiri di dalam halaman) */}
        <Stack.Screen name="index" options={{ headerShown: false }} />
        {/* Form Tambah Tugas -> route "/add" */}
        <Stack.Screen name="add" options={{ title: "Tugas Baru" }} />
        {/* Dynamic route -> "/task/1", "/task/2", dst. (judul diatur di halamannya) */}
        <Stack.Screen name="task/[id]" options={{ title: "Detail Tugas" }} />
        {/* [M5-POIN-A][CAMERA] ROUTE HALAMAN KAMERA -> "/camera" */}
        <Stack.Screen name="camera" options={{ title: "Kamera" }} />
        {/* [M6-POIN-A][LOKAL] ROUTE PENGINGAT -> "/local" */}
        <Stack.Screen name="local" options={{ title: "Pengingat" }} />
        {/* [M6-POIN-B][TOKEN] ROUTE PUSH -> "/push" */}
        <Stack.Screen name="push" options={{ title: "Push Notification" }} />
      </Stack>
    </TaskProvider>
  );
}
