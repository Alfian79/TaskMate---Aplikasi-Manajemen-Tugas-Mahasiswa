// Membereskan "jejak" akun di HP saat sesi berakhir, dan memulihkan pengingat saat login lagi.
import type { TaskItem } from "@/constants";
import { scheduleTaskReminder } from "@/lib/notificationService";
import { formatDue } from "@/utils/dateHelpers";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";

export const PUSH_TOKEN_KEY = "taskmate:pushToken";

// Data tugas SENGAJA tidak dihapus: tugas hanya ada di HP ini dan sudah dipisah per akun.
export async function clearAccountTraces(): Promise<void> {
  // allSettled: kalau satu langkah gagal, langkah lain tetap jalan
  await Promise.allSettled([
    Notifications.cancelAllScheduledNotificationsAsync(), // pengingat yang belum berbunyi
    Notifications.dismissAllNotificationsAsync(), // notifikasi yang masih tampil
    AsyncStorage.removeItem(PUSH_TOKEN_KEY), // salinan token push
  ]);
}

// Jadwalkan ulang pengingat tugas yang waktunya belum lewat dan belum terdaftar di sistem.
// Hasilnya: daftar { id tugas -> ID notifikasi baru }.
export async function restoreTaskReminders(tasks: TaskItem[]): Promise<Record<string, string>> {
  const restored: Record<string, string> = {};
  const { granted } = await Notifications.getPermissionsAsync();
  if (!granted) return restored; // jangan memunculkan dialog izin secara tiba-tiba

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const activeIds = new Set(scheduled.map((item) => item.identifier));

  for (const task of tasks) {
    if (task.isCompleted || !task.reminderAt) continue;
    if (task.reminderId && activeIds.has(task.reminderId)) continue; // masih ada, jangan dobel
    const at = new Date(task.reminderAt);
    if (at.getTime() <= Date.now()) continue;
    restored[task.id] = await scheduleTaskReminder(
      task,
      at,
      task.dueAt ? formatDue(task.dueAt) : task.deadline,
    );
  }
  return restored;
}
