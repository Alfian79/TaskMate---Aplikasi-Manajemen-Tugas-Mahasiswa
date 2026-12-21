import Loading from "@/components/Loading";
import { initialTasks, NewTask, TaskItem } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { cancelReminder, scheduleTaskReminder } from "@/lib/notifications";
import { fetchRemoteTasks } from "@/services/taskService";
import { NewAttachment } from "@/types/attachment";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

// MODUL 2 (2.4 useContext): daftar tugas dibagikan lewat Context,
// sehingga halaman Home, Tambah Tugas, dan Detail memakai data yang sama
// tanpa harus meneruskan props (prop drilling).

type TaskContextType = {
  tasks: TaskItem[];
  addTask: (task: NewTask) => void;
  toggleTask: (id: string) => void;
  // MODUL 3: state & fungsi untuk mengambil data dari API eksternal
  isLoading: boolean; // true selama menunggu respons server
  error: string | null; // pesan error jika pengambilan data gagal
  importRemoteTasks: () => Promise<void>;
  // [M5-TAMBAHAN] FUNGSI LAMPIRAN
  addAttachment: (taskId: string, attachment: NewAttachment) => void;
  removeAttachment: (taskId: string, attachmentId: string) => void;
};

// createContext: nilai default null = "belum ada Provider"
const TaskContext = createContext<TaskContextType | null>(null);

export function TaskProvider({ children }: { children: React.ReactNode }) {
  // useState (Modul 2, 2.1): state utama daftar tugas
  const [tasks, setTasks] = useState<TaskItem[]>(initialTasks);

  const { user } = useAuth();
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const key = `tasks:${user?.id}`;

  // Muat tugas milik akun ini, lalu jadwalkan ulang pengingatnya
  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(`tasks:${user.id}`);
        const list: TaskItem[] = saved ? JSON.parse(saved) : initialTasks;
        const restored = await Promise.all(
          list.map(async (t) => {
            try {
              await cancelReminder(t.notificationId);
              return { ...t, notificationId: await scheduleTaskReminder(t) };
            } catch {
              return t;
            }
          }),
        );
        setTasks(restored);
      } catch {
        setError("Gagal memuat tugas tersimpan.");
      }
      setLoadedFor(user.id);
    })();
  }, [user?.id]);

  // Simpan setiap kali berubah (hanya setelah selesai dimuat)
  useEffect(() => {
    if (user && loadedFor === user.id) {
      AsyncStorage.setItem(key, JSON.stringify(tasks));
    }
  }, [tasks, loadedFor]);

  // MODUL 3: state untuk memantau proses pengambilan data dari server
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      setIsLoading(false); // loading selalu dimatikan, sukses maupun gagal
    }
  }

  async function addTask(task: NewTask) {
    const newTask: TaskItem = {
      ...task,
      id: Date.now().toString(),
      isCompleted: false,
    };
    // tugas baru ditaruh paling atas
    setTasks((prev) => [newTask, ...prev]);
    await setReminder(newTask);
  }

  async function setReminder(task: TaskItem) {
    try {
      const notificationId = await scheduleTaskReminder(task);
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, notificationId } : t)),
      );
    } catch {
      setError("Pengingat gagal dijadwalkan.");
    }
  }

  function toggleTask(id: string) {
    const target = tasks.find((t) => t.id === id);
    if (target?.isCompleted) setReminder({ ...target, isCompleted: false });
    else cancelReminder(target?.notificationId); // selesai -> batalkan
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, isCompleted: !task.isCompleted } : task,
      ),
    );
  }

  // >>> [M5-TAMBAHAN] SIMPAN & HAPUS LAMPIRAN - MULAI
  function addAttachment(taskId: string, attachment: NewAttachment) {
    const newAttachment = { ...attachment, id: Date.now().toString() };
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              attachments: [...(task.attachments ?? []), newAttachment],
            }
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
              attachments: task.attachments?.filter(
                (item) => item.id !== attachmentId,
              ),
            }
          : task,
      ),
    );
  }
  // <<< [M5-TAMBAHAN] SIMPAN & HAPUS LAMPIRAN - SELESAI

  if (!user || loadedFor !== user.id) return <Loading />;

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
