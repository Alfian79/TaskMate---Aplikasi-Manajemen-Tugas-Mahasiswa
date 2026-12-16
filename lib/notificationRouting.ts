// >>> [M6-POIN-D][ROUTING] routeToTaskScreen - MULAI
// Alur (modul 4.2): Notification -> Response -> Payload -> screen -> Router.
// Dipanggil saat notifikasi diketuk, baik app di foreground, background, maupun cold start.
import type { NotificationData } from "@/lib/notificationService";
import type { Href, useRouter } from "expo-router";

type Router = ReturnType<typeof useRouter>;

// Hanya layar dalam daftar ini yang boleh dibuka dari payload (payload bisa dikirim siapa saja).
const ALLOWED_SCREENS = ["/", "/add", "/local", "/push"];

export function routeToTaskScreen(router: Router, data: NotificationData | undefined) {
  const taskId = typeof data?.taskId === "string" ? data.taskId : undefined;
  const screen = typeof data?.screen === "string" ? data.screen : undefined;

  if (taskId) {
    // payload membawa taskId -> buka halaman detail tugas itu
    router.push({ pathname: "/task/[id]", params: { id: taskId } });
  } else if (screen && ALLOWED_SCREENS.includes(screen)) {
    // payload membawa nama layar yang diizinkan
    router.push(screen as Href);
  } else {
    // tujuan tidak ditentukan / tidak dikenal -> kembali ke beranda
    router.replace("/");
  }
}
// <<< [M6-POIN-D][ROUTING] routeToTaskScreen - SELESAI
