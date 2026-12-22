import { Attachment } from "@/types/attachment";
import { addDays, combineDateAndTime, formatDue, startOfDay } from "@/utils/dateHelpers";

// TYPE (Modul 1, 5.5.B): union type, hanya boleh salah satu dari tiga nilai ini
export type Priority = "High" | "Medium" | "Low";

// INTERFACE (Modul 1, 5.5.B): bentuk/struktur satu objek tugas
export interface TaskItem {
  readonly id: string; // readonly: tidak bisa diubah setelah objek dibuat
  title: string;
  course: string;
  deadline: string; // teks deadline untuk ditampilkan (mis. "Besok, 13.00")
  dueAt?: string; // [M6] waktu deadline asli (format ISO) untuk hitung mundur & pengingat
  priority: Priority;
  isCompleted: boolean;
  note?: string; // tanda "?" = properti opsional
  attachments?: Attachment[]; // [M5-TAMBAHAN] LAMPIRAN PADA TUGAS
  reminderId?: string; // [M6] ID notifikasi terjadwal (dipakai untuk membatalkan pengingat)
  reminderAt?: string; // [M6] kapan pengingat berbunyi (format ISO)
  workingId?: string; // [M6] ID notifikasi "sedang dikerjakan" yang sedang menempel
}

// Bentuk data tugas baru yang diisi dari form (id & isCompleted dibuat otomatis)
// Dipindah ke sini (Modul 3) agar bisa dipakai oleh services/ dan context/
export type NewTask = {
  title: string;
  course: string;
  deadline: string;
  dueAt?: string; // [M6]
  priority: Priority;
  note?: string;
};

// Membuat deadline relatif terhadap hari ini, mis. dueIn(1, 13, 0) = besok pukul 13.00
function dueIn(days: number, hour: number, minute: number): { deadline: string; dueAt: string } {
  const date = combineDateAndTime(addDays(startOfDay(new Date()), days), hour, minute);
  const dueAt = date.toISOString();
  return { dueAt, deadline: formatDue(dueAt) };
}

// ARRAY OF OBJECTS (Modul 1, 5.5.A)
export const initialTasks: TaskItem[] = [
  {
    id: "1",
    title: "Demo Praktikum Machine Learning",
    course: "Pemrograman Machine Learning",
    ...dueIn(1, 13, 0),
    priority: "High",
    isCompleted: false,
    note: "Siapkan laptop dan project",
  },
  {
    id: "2",
    title: "Demo Praktikum Mobile",
    course: "Pemrograman Mobile",
    ...dueIn(2, 9, 0),
    priority: "Medium",
    isCompleted: false,
  },
  {
    id: "3",
    title: "Project TKI & TKC",
    course: "Temu Kembali Informasi & Citra",
    ...dueIn(7, 16, 0),
    priority: "Low",
    isCompleted: true,
  },
];
