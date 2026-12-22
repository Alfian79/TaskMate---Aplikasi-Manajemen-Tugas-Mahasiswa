// MODUL 6: semua urusan notifikasi dikumpulkan di satu berkas (seperti saran modul 3.x):
// handler foreground, izin, saluran Android, jadwal lokal, token push, dan kirim push.
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

export const TASK_CHANNEL_ID = "tugas";
export const DAILY_ALARM_ID = "alarm-harian";

// Isi data yang dibawa notifikasi (dibaca lagi saat notifikasi diketuk)
export type NotificationData = {
  taskId?: string;
  screen?: string;
  [key: string]: unknown;
};

// Expo Go di Android tidak mendukung push jarak jauh sejak SDK 53 (butuh development build).
// Notifikasi lokal tetap jalan di Expo Go.
export const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
export const remotePushSupported = !(isExpoGo && Platform.OS === "android");

// >>> [M6-POIN-A][LOKAL] HANDLER FOREGROUND - MULAI
// Secara default notifikasi DIBISUKAN saat aplikasi sedang terbuka.
// Handler ini memerintahkan sistem tetap menampilkan banner dan bunyi.
export function configureForegroundHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}
// <<< [M6-POIN-A][LOKAL] HANDLER FOREGROUND - SELESAI

// >>> [M6-POIN-B][TOKEN] SALURAN ANDROID - MULAI
// Android 8+ wajib punya saluran (channel). Tanpa saluran, notifikasi tidak muncul.
export async function ensureAndroidChannel() {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(TASK_CHANNEL_ID, {
    name: "Pengingat Tugas",
    importance: Notifications.AndroidImportance.MAX, // muncul sebagai banner + bunyi + getar
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#5B3DF5",
  });
}
// <<< [M6-POIN-B][TOKEN] SALURAN ANDROID - SELESAI

// >>> [M6-POIN-B][TOKEN] IZIN NOTIFIKASI - MULAI
// Alur: cek izin yang ada -> jika belum, minta ke pengguna -> kembalikan hasilnya.
export async function ensureNotificationPermission(): Promise<boolean> {
  await ensureAndroidChannel(); // Android 13+: saluran harus ada sebelum dialog izin muncul
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false; // pengguna memilih "jangan tanya lagi"
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}
// <<< [M6-POIN-B][TOKEN] IZIN NOTIFIKASI - SELESAI

// Di Android, saluran ditentukan lewat trigger. iOS tidak memakai saluran.
function channelTrigger(): Notifications.NotificationTriggerInput {
  return Platform.OS === "android" ? { channelId: TASK_CHANNEL_ID } : null;
}

// >>> [M6-POIN-A][LOKAL] JADWAL LOKAL - MULAI
// trigger: null = tampil SEGERA
export function scheduleInstant(title: string, body: string, data?: NotificationData) {
  return Notifications.scheduleNotificationAsync({
    content: { title, body, data },
    trigger: channelTrigger(),
  });
}

// trigger TIME_INTERVAL = tampil setelah sekian detik
export function scheduleInSeconds(seconds: number, title: string, body: string, data?: NotificationData) {
  return Notifications.scheduleNotificationAsync({
    content: { title, body, data },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      channelId: TASK_CHANNEL_ID,
    },
  });
}

// trigger DATE = tampil pada tanggal & jam tertentu (dipakai untuk pengingat deadline tugas)
export function scheduleAtDate(date: Date, title: string, body: string, data?: NotificationData) {
  return Notifications.scheduleNotificationAsync({
    content: { title, body, data },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date,
      channelId: TASK_CHANNEL_ID,
    },
  });
}

// trigger DAILY = berulang setiap hari pada jam tertentu (alarm harian)
export function scheduleDailyAlarm(hour: number, minute: number) {
  return Notifications.scheduleNotificationAsync({
    identifier: DAILY_ALARM_ID, // ID tetap, jadi mudah dibatalkan/diganti
    content: {
      title: "Cek tugas hari ini",
      body: "Lihat daftar tugasmu sebelum hari berjalan.",
      data: { screen: "/" } satisfies NotificationData,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: TASK_CHANNEL_ID,
    },
  });
}
// <<< [M6-POIN-A][LOKAL] JADWAL LOKAL - SELESAI

// >>> [M6-POIN-A][LOKAL] PEMBATALAN BERDASARKAN ID - MULAI
// scheduleNotificationAsync mengembalikan ID unik (seperti nomor resi).
// ID inilah yang dipakai untuk membatalkan SATU notifikasi tertentu.
export function cancelNotification(notificationId: string) {
  return Notifications.cancelScheduledNotificationAsync(notificationId);
}

export function cancelAllNotifications() {
  return Notifications.cancelAllScheduledNotificationsAsync();
}

export function listScheduledNotifications() {
  return Notifications.getAllScheduledNotificationsAsync();
}
// <<< [M6-POIN-A][LOKAL] PEMBATALAN BERDASARKAN ID - SELESAI

// Pengingat untuk satu tugas: saat diketuk, notifikasi membuka halaman detail tugas itu
export function scheduleTaskReminder(task: { id: string; title: string; course: string }, at: Date, dueLabel: string) {
  return scheduleAtDate(at, task.title, `${task.course} - ${dueLabel}`, {
    taskId: task.id,
    screen: `/task/${task.id}`,
  });
}

// Deskripsi singkat waktu jadwal untuk ditampilkan di daftar pengingat
export function describeTrigger(trigger: unknown): string {
  const t = trigger as Record<string, unknown> | null;
  if (!t || typeof t !== "object") return "Segera";
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

  if (t.type === "daily" && typeof t.hour === "number" && typeof t.minute === "number") {
    return `Setiap hari, ${pad(t.hour)}.${pad(t.minute)}`;
  }
  if (t.type === "timeInterval" && typeof t.seconds === "number") {
    return `${t.seconds} detik setelah dijadwalkan`;
  }
  const raw = t.value ?? t.date;
  if (typeof raw === "number" || raw instanceof Date) {
    const date = new Date(raw);
    return `${pad(date.getDate())}/${pad(date.getMonth() + 1)} ${pad(date.getHours())}.${pad(date.getMinutes())}`;
  }
  return "Terjadwal";
}

export type PushRegistrationResult =
  | { ok: true; token: string }
  | { ok: false; reason: "emulator" | "expo-go" | "denied" | "no-project" | "error"; message: string };

// >>> [M6-POIN-B][TOKEN] DAFTAR PERANGKAT & AMBIL TOKEN - MULAI
// Empat langkah (modul 3): perangkat fisik -> saluran Android -> izin -> ExponentPushToken.
export async function registerForPushNotificationsAsync(): Promise<PushRegistrationResult> {
  // 1. Emulator tidak punya token perangkat keras
  if (!Device.isDevice) {
    return { ok: false, reason: "emulator", message: "Token push hanya bisa diambil di perangkat fisik." };
  }
  if (!remotePushSupported) {
    return {
      ok: false,
      reason: "expo-go",
      message: "Push jarak jauh tidak berjalan di Expo Go Android. Gunakan development build.",
    };
  }

  // 2 & 3. Saluran Android + izin pengguna
  const granted = await ensureNotificationPermission();
  if (!granted) {
    return { ok: false, reason: "denied", message: "Izin notifikasi belum diberikan." };
  }

  // 4. projectId dibaca dari konfigurasi (diisi otomatis oleh `eas init`)
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) {
    return { ok: false, reason: "no-project", message: "projectId belum terdaftar (jalankan eas init)." };
  }

  try {
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    return { ok: true, token: data };
  } catch (e) {
    return {
      ok: false,
      reason: "error",
      message: e instanceof Error ? e.message : "Token tidak bisa diambil.",
    };
  }
}
// <<< [M6-POIN-B][TOKEN] DAFTAR PERANGKAT & AMBIL TOKEN - SELESAI

// >>> [M6-POIN-C][PUSH-JARAK-JAUH] KIRIM LEWAT EXPO PUSH API - MULAI
// Di dunia nyata ini dilakukan server backend. Di sini aplikasi mengirim ke dirinya sendiri
// lewat HTTP POST agar alurnya bisa diuji tanpa membuka expo.dev/notifications.
export async function sendPushNotification(
  expoPushToken: string,
  payload: { title: string; body: string; data?: NotificationData },
): Promise<{ ok: boolean; message: string }> {
  try {
    const response = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        to: expoPushToken,
        sound: "default",
        channelId: TASK_CHANNEL_ID,
        ...payload,
      }),
    });
    const json = await response.json();
    const ticket = json?.data;
    if (ticket?.status === "ok") {
      return { ok: true, message: "Terkirim ke server Expo." };
    }
    return { ok: false, message: ticket?.message ?? "Server Expo menolak permintaan." };
  } catch {
    return { ok: false, message: "Tidak bisa terhubung ke server Expo." };
  }
}
// <<< [M6-POIN-C][PUSH-JARAK-JAUH] KIRIM LEWAT EXPO PUSH API - SELESAI

// >>> [M6-POIN-A][LOKAL] ALARM HARIAN TERSIMPAN - MULAI
// Jam & status alarm harian disimpan di AsyncStorage milik aplikasi,
// sehingga setelah aplikasi dibuka ulang pilihan jam dan status aktifnya tetap ingat.
const ALARM_STORAGE_KEY = "taskmate:dailyAlarm";

export type DailyAlarmSetting = { enabled: boolean; hour: number; minute: number };

export async function loadDailyAlarmSetting(): Promise<DailyAlarmSetting | null> {
  try {
    const raw = await AsyncStorage.getItem(ALARM_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as DailyAlarmSetting) : null;
  } catch {
    return null;
  }
}

export function saveDailyAlarmSetting(setting: DailyAlarmSetting) {
  return AsyncStorage.setItem(ALARM_STORAGE_KEY, JSON.stringify(setting)).catch(() => {});
}
// <<< [M6-POIN-A][LOKAL] ALARM HARIAN TERSIMPAN - SELESAI

// >>> [M6-POIN-A][LOKAL] NOTIFIKASI STATUS AKTIF - MULAI
// Notifikasi "menempel": tidak hilang saat disapu atau diketuk (sticky + autoDismiss false).
// Ia baru hilang ketika kondisinya berakhir (tugas dihentikan / ditandai selesai)
// lewat dismissWorkingNotification.
export function showWorkingNotification(task: { id: string; title: string; course: string }) {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Sedang dikerjakan",
      body: `${task.title} - ${task.course}`,
      sticky: true, // Android: tidak bisa disapu
      autoDismiss: false, // tetap tampil walau diketuk
      data: { taskId: task.id, screen: `/task/${task.id}` } satisfies NotificationData,
    },
    trigger: channelTrigger(), // tampil segera
  });
}

export async function dismissWorkingNotification(notificationId: string) {
  await Notifications.dismissNotificationAsync(notificationId).catch(() => {}); // tutup yang tampil
  await Notifications.cancelScheduledNotificationAsync(notificationId).catch(() => {}); // jaga-jaga
}
// <<< [M6-POIN-A][LOKAL] NOTIFIKASI STATUS AKTIF - SELESAI
