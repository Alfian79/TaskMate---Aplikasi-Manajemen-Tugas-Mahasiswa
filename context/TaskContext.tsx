import { initialTasks, NewTask, TaskItem } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import {
  cancelNotification,
  dismissWorkingNotification,
  ensureNotificationPermission,
  scheduleTaskReminder,
  showWorkingNotification,
} from "@/lib/notificationService";
import { fetchRemoteTasks } from "@/services/taskService";
import { NewAttachment } from "@/types/attachment";
import { formatDue } from "@/utils/dateHelpers";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useRef, useState } from "react";

// MODUL 2 (2.4 useContext): daftar tugas dibagikan lewat Context,
// sehingga halaman Home, Tambah Tugas, dan Detail memakai data yang sama
// tanpa harus meneruskan props (prop drilling).

type TaskContextType = {
  tasks: TaskItem[];
  addTask: (task: NewTask) => TaskItem; // [M6] mengembalikan tugas yang dibuat (untuk jadwal pengingat)
  toggleTask: (id: string) => void;
  // MODUL 3: state & fungsi untuk mengambil data dari API eksternal
  isLoading: boolean; // true selama menunggu respons server
  error: string | null; // pesan error jika pengambilan data gagal
  importRemoteTasks: () => Promise<void>;
  // [M5-TAMBAHAN] FUNGSI LAMPIRAN
  addAttachment: (taskId: string, attachment: NewAttachment) => void;
  removeAttachment: (taskId: string, attachmentId: string) => void;
  // [M6] PENGINGAT TUGAS
  isHydrated: boolean; // true setelah data tersimpan selesai dibaca
  setTaskReminder: (task: TaskItem, remindAt: Date | null) => Promise<boolean>;
  startWorking: (task: TaskItem) => Promise<boolean>; // [M6] pasang notifikasi status aktif
  stopWorking: (task: TaskItem) => Promise<void>; // [M6] hapus notifikasi status aktif
};

// createContext: nilai default null = "belum ada Provider"
const TaskContext = createContext<TaskContextType | null>(null);

export function TaskProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const storageKey = `taskmate:tasks:${user?.id ?? "tamu"}`;

  // useState (Modul 2, 2.1): state utama daftar tugas
  const [tasks, setTasks] = useState<TaskItem[]>(initialTasks);
  // [M6] kunci penyimpanan yang datanya sudah selesai dibaca (mencegah menulis ke akun yang salah)
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const isHydrated = loadedFor === storageKey;

  // MODUL 3: state untuk memantau proses pengambilan data dari server
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Salinan terbaru daftar tugas, dipakai fungsi async agar tidak membaca state usang
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;

  // >>> [M6-TAMBAHAN] SIMPAN & MUAT TUGAS (AsyncStorage) - MULAI
  // Tanpa ini, tugas hilang saat aplikasi ditutup, sehingga ketukan notifikasi
  // (cold start) tidak menemukan tugas yang dituju.
  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (cancelled) return;
        if (raw) setTasks(JSON.parse(raw) as TaskItem[]);
        else setTasks(initialTasks);
      })
      .catch(() => {
        if (!cancelled) setTasks(initialTasks);
      })
      .finally(() => {
        if (!cancelled) setLoadedFor(storageKey);
      });
    return () => {
      cancelled = true;
    };
  }, [storageKey]);

  useEffect(() => {
    if (!isHydrated) return; // jangan menimpa data tersimpan sebelum selesai dibaca
    AsyncStorage.setItem(storageKey, JSON.stringify(tasks)).catch(() => {});
  }, [tasks, isHydrated, storageKey]);
  // <<< [M6-TAMBAHAN] SIMPAN & MUAT TUGAS (AsyncStorage) - SELESAI

  // ASYNC FUNCTION + async/await + try...catch (Modul 3):
  // mengambil tugas dari API eksternal lalu menambahkannya ke daftar.
  async function importRemoteTasks() {
    setIsLoading(true); // mulai loading
    setError(null); // bersihkan error lama

    try {
      const remoteTasks = await fetchRemoteTasks(5); // tunggu data dari server
      // tambahkan hanya tugas yang id-nya belum ada (supaya tidak dobel saat diimpor ulang)
      setTasks((prev) => {
        const newOnes = remoteTasks.filter(
          (remote) => !prev.some((task) => task.id === remote.id),
        );
        return [...newOnes, ...prev];
      });
    } catch (e) {
      // error dari jaringan atau dari throw new Error di service
      setError(e instanceof Error ? e.message : "Terjadi kesalahan.");
    } finally {
      setIsLoading(false); // selalu dimatikan, sukses maupun gagal
    }
  }

  function addTask(task: NewTask): TaskItem {
    const newTask: TaskItem = {
      ...task,
      id: Date.now().toString(),
      isCompleted: false,
    };
    // tugas baru ditaruh paling atas
    setTasks((prev) => [newTask, ...prev]);
    return newTask;
  }

  function toggleTask(id: string) {
    const target = tasksRef.current.find((task) => task.id === id);
    // [M6] tugas selesai -> pengingatnya tidak perlu berbunyi lagi
    if (target && !target.isCompleted && target.reminderId) {
      cancelNotification(target.reminderId).catch(() => {});
    }
    // [M6] kondisi "sedang dikerjakan" berakhir saat tugas selesai -> notifikasi menempel ikut hilang
    if (target && !target.isCompleted && target.workingId) {
      dismissWorkingNotification(target.workingId).catch(() => {});
    }
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id
          ? {
              ...task,
              isCompleted: !task.isCompleted,
              ...(!task.isCompleted
                ? { reminderId: undefined, reminderAt: undefined, workingId: undefined }
                : {}),
            }
          : task,
      ),
    );
  }

  // >>> [M6-POIN-A][LOKAL] PENGINGAT PER TUGAS - MULAI
  // Alur: batalkan pengingat lama (pakai ID tersimpan) -> minta izin -> jadwalkan -> simpan ID baru.
  async function setTaskReminder(task: TaskItem, remindAt: Date | null): Promise<boolean> {
    if (task.reminderId) {
      await cancelNotification(task.reminderId).catch(() => {});
    }

    let reminderId: string | undefined;
    let reminderAt: string | undefined;

    if (remindAt && remindAt.getTime() > Date.now()) {
      const allowed = await ensureNotificationPermission();
      if (!allowed) {
        setTasks((prev) =>
          prev.map((t) => (t.id === task.id ? { ...t, reminderId: undefined, reminderAt: undefined } : t)),
        );
        return false;
      }
      reminderId = await scheduleTaskReminder(
        task,
        remindAt,
        task.dueAt ? formatDue(task.dueAt) : task.deadline,
      );
      reminderAt = remindAt.toISOString();
    }

    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, reminderId, reminderAt } : t)));
    return true;
  }
  // <<< [M6-POIN-A][LOKAL] PENGINGAT PER TUGAS - SELESAI

  // >>> [M6-POIN-A][LOKAL] NOTIFIKASI STATUS AKTIF - MULAI
  // Mulai: tampilkan notifikasi menempel, simpan ID-nya di tugas.
  async function startWorking(task: TaskItem): Promise<boolean> {
    const allowed = await ensureNotificationPermission();
    if (!allowed) return false;
    if (task.workingId) await dismissWorkingNotification(task.workingId); // hindari dobel
    const workingId = await showWorkingNotification(task);
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, workingId } : t)));
    return true;
  }

  // Berhenti: tutup notifikasi memakai ID yang tersimpan, lalu kosongkan ID-nya.
  async function stopWorking(task: TaskItem) {
    if (task.workingId) await dismissWorkingNotification(task.workingId);
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, workingId: undefined } : t)));
  }
  // <<< [M6-POIN-A][LOKAL] NOTIFIKASI STATUS AKTIF - SELESAI

  // >>> [M5-TAMBAHAN] SIMPAN & HAPUS LAMPIRAN - MULAI
  function addAttachment(taskId: string, attachment: NewAttachment) {
    const newAttachment = { ...attachment, id: Date.now().toString() };
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? { ...task, attachments: [...(task.attachments ?? []), newAttachment] }
          : task,
      ),
    );
  }

  function removeAttachment(taskId: string, attachmentId: string) {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              attachments: task.attachments?.filter((item) => item.id !== attachmentId),
            }
          : task,
      ),
    );
  }
  // <<< [M5-TAMBAHAN] SIMPAN & HAPUS LAMPIRAN - SELESAI

  return (
    // Semua komponen di dalam Provider ini bisa membaca value
    <TaskContext.Provider
      value={{
        tasks,
        addTask,
        toggleTask,
        isLoading,
        error,
        importRemoteTasks,
        addAttachment,
        removeAttachment,
        isHydrated,
        setTaskReminder,
        startWorking,
        stopWorking,
      }}
    >
      {children}
    </TaskContext.Provider>
  );
}

// Custom hook agar pemakaian di halaman lebih singkat: const { tasks } = useTasks();
export function useTasks() {
  const context = useContext(TaskContext);
  if (!context) {
    throw new Error("useTasks harus dipakai di dalam <TaskProvider>");
  }
  return context;
}
