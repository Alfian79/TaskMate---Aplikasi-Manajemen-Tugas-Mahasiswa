import { TaskItem } from "@/constants";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

// Banner tetap muncul saat aplikasi sedang dibuka
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Channel Android dulu, baru minta izin
export async function ensurePermission() {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Pengingat Tugas",
      importance: Notifications.AndroidImportance.MAX,
    });
  }
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted") {
    ({ status } = await Notifications.requestPermissionsAsync());
  }
  return status === "granted";
}

export async function getPushToken() {
  if (!Device.isDevice) throw new Error("Harus memakai HP asli.");
  if (!(await ensurePermission())) throw new Error("Izin notifikasi ditolak.");
  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId) throw new Error("projectId belum ada, jalankan eas init.");
  return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
}

// Pengingat 1 jam sebelum deadline (atau tepat deadline jika sisa < 1 jam)
export async function scheduleTaskReminder(task: TaskItem) {
  if (!task.dueAt || task.isCompleted) return undefined;
  const due = new Date(task.dueAt).getTime();
  if (due <= Date.now()) return undefined;
  if (!(await ensurePermission())) return undefined;
  const early = due - 60 * 60 * 1000;
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Pengingat deadline",
      body: `${task.title} (${task.course}), deadline ${task.deadline}`,
      data: { screen: `/task/${task.id}` },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: early > Date.now() ? early : due,
      channelId: "default",
    },
  });
}

export async function cancelReminder(id?: string) {
  if (id) await Notifications.cancelScheduledNotificationAsync(id);
}

// Untuk demo: muncul 5 detik lagi
export async function testNotification() {
  if (!(await ensurePermission())) return;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Tes TaskMate",
      body: "Ketuk aku",
      data: { screen: "/add" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      channelId: "default",
    },
  });
}
