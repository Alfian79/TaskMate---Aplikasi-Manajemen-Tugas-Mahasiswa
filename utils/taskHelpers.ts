import { coursePalette, colors } from "@/constants/theme";
import { Priority, TaskItem } from "@/constants";
import { isSameDay, startOfDay } from "@/utils/dateHelpers";

// CUSTOM FUNCTION (Modul 1): menentukan warna berdasarkan prioritas
// Dipindah ke file terpisah agar bisa dipakai di beberapa halaman (index, add, task/[id]).
export function getPriorityColor(priority: Priority): string {
  if (priority === "High") {
    return colors.danger; // merah
  } else if (priority === "Medium") {
    return colors.warning; // oranye
  }
  return "#2F9E8F"; // hijau toska (Low)
}

// Teks prioritas dalam bahasa Indonesia untuk ditampilkan di layar
export function getPriorityLabel(priority: Priority): string {
  if (priority === "High") return "Tinggi";
  if (priority === "Medium") return "Sedang";
  return "Rendah";
}

// CUSTOM FUNCTION (Modul 1): menghitung jumlah tugas selesai
export function countCompleted(tasks: TaskItem[]): number {
  let total = 0;
  for (const task of tasks) {
    if (task.isCompleted) {
      total = total + 1;
    }
  }
  return total;
}

// Warna mata kuliah: nama yang sama selalu menghasilkan warna yang sama
export function getCourseColor(course: string): { fg: string; bg: string } {
  let hash = 0;
  for (const char of course) {
    hash = (hash * 31 + char.charCodeAt(0)) % 997;
  }
  return coursePalette[hash % coursePalette.length];
}

// Tugas yang jatuh tempo hari ini, atau sudah lewat tapi belum selesai
export function isDueTodayOrOverdue(task: TaskItem, now: Date = new Date()): boolean {
  if (!task.dueAt || task.isCompleted) return false;
  const due = new Date(task.dueAt);
  return isSameDay(due, now) || due < startOfDay(now);
}

// Urutan daftar: yang belum selesai di atas, lalu berdasarkan deadline terdekat
export function sortTasks(tasks: TaskItem[]): TaskItem[] {
  return [...tasks].sort((a, b) => {
    if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
    const timeA = a.dueAt ? new Date(a.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
    const timeB = b.dueAt ? new Date(b.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
    return timeA - timeB;
  });
}

// Pengingat dianggap aktif jika ID-nya ada dan waktunya belum lewat
export function hasActiveReminder(task: TaskItem, now: Date = new Date()): boolean {
  return Boolean(task.reminderId && task.reminderAt && new Date(task.reminderAt) > now);
}
