import ErrorMessage from "@/components/ErrorMessage";
import HeroCard from "@/components/HeroCard";
import Loading from "@/components/Loading";
import TaskCard from "@/components/TaskCard";
import Chip from "@/components/ui/Chip";
import EmptyState from "@/components/ui/EmptyState";
import PressableScale from "@/components/ui/PressableScale";
import SectionTitle from "@/components/ui/SectionTitle";
import { TaskItem } from "@/constants";
import { colors } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTasks } from "@/context/TaskContext";
import { styles } from "@/styles";
import { getGreeting } from "@/utils/dateHelpers";
import { countCompleted, isDueTodayOrOverdue, sortTasks } from "@/utils/taskHelpers";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, ScrollView, Text, TextInput, View } from "react-native";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Filter = "all" | "today" | "urgent" | "done";

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets(); // jarak aman dari poni/status bar & tombol navigasi

  // useContext (lewat useTasks): daftar tugas diambil dari Context, bukan state lokal
  // MODUL 3: isLoading, error, dan importRemoteTasks untuk mengambil data dari API
  const { tasks, toggleTask, isLoading, error, importRemoteTasks } = useTasks();

  // MODUL 4: data user yang sedang login & fungsi keluar dari AuthContext
  const { user, signOut } = useAuth();
  // full_name adalah metadata yang dikirim saat signUp (lihat app/(auth)/login.tsx)
  const displayName: string =
    (user?.user_metadata?.full_name as string | undefined) ?? user?.email?.split("@")[0] ?? "Pengguna";

  function handleSignOut() {
    Alert.alert("Keluar", "Yakin ingin keluar dari akunmu?", [
      { text: "Batal", style: "cancel" },
      {
        text: "Keluar",
        style: "destructive",
        // setelah signOut, session menjadi null -> route guard mengarahkan ke /(auth)/login
        onPress: () => {
          signOut();
        },
      },
    ]);
  }

  // 1. useState: teks pencarian, filter aktif, dan status tampil/tidaknya pesan "Daftar diperbarui"
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [showUpdated, setShowUpdated] = useState(false);

  // useRef: mengingat jumlah tugas sebelumnya tanpa memicu re-render
  const prevCount = useRef(tasks.length);

  // 2. useEffect: dijalankan sekali saat komponen pertama kali dimuat
  useEffect(() => {
    console.log("HomeScreen berhasil dimuat.");
  }, []);

  // useEffect dengan dependency: dijalankan setiap kali jumlah tugas berubah.
  // Jika jumlahnya bertambah (ada tugas baru), tampilkan pesan selama 2 detik.
  useEffect(() => {
    console.log("Jumlah tugas saat ini:", tasks.length);

    if (tasks.length <= prevCount.current) {
      prevCount.current = tasks.length;
      setShowUpdated(false);
      return;
    }

    prevCount.current = tasks.length;
    setShowUpdated(true);
    const timer = setTimeout(() => setShowUpdated(false), 2000);

    // cleanup: batalkan timer jika efek dijalankan ulang atau halaman ditutup
    return () => clearTimeout(timer);
  }, [tasks.length]);

  // 3. useMemo: hasil filter & hitungan disimpan, dihitung ulang hanya jika dependency berubah
  const counts = useMemo(
    () => ({
      all: tasks.length,
      today: tasks.filter((t) => isDueTodayOrOverdue(t)).length,
      urgent: tasks.filter((t) => t.priority === "High" && !t.isCompleted).length,
      done: countCompleted(tasks),
    }),
    [tasks],
  );

  const filteredTasks = useMemo(() => {
    const query = searchQuery.toLowerCase();
    const result = tasks.filter((task) => {
      if (!task.title.toLowerCase().includes(query)) return false;
      if (filter === "today") return isDueTodayOrOverdue(task);
      if (filter === "urgent") return task.priority === "High" && !task.isCompleted;
      if (filter === "done") return task.isCompleted;
      return true;
    });
    return sortTasks(result);
  }, [tasks, searchQuery, filter]);

  const filters: { key: Filter; label: string }[] = [
    { key: "all", label: "Semua" },
    { key: "today", label: "Hari ini" },
    { key: "urgent", label: "Mendesak" },
    { key: "done", label: "Selesai" },
  ];

  const quickTiles = [
    { label: "Pengingat", icon: "alarm" as const, color: colors.primary, bg: colors.primarySoft, onPress: () => router.push("/local") },
    { label: "Push", icon: "paper-plane" as const, color: colors.accent, bg: "#FFE9E2", onPress: () => router.push("/push") },
    { label: "Impor", icon: "cloud-download" as const, color: colors.success, bg: colors.successSoft, onPress: importRemoteTasks },
  ];

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 110 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Bagian atas: sapaan + tombol keluar (MODUL 4) */}
        <View style={styles.topRow}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{displayName.charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.greeting}>{getGreeting()}</Text>
              <Text numberOfLines={1} style={styles.userName}>
                {displayName}
              </Text>
            </View>
          </View>
          <PressableScale onPress={handleSignOut} style={styles.iconButton}>
            <Ionicons name="log-out-outline" size={22} color={colors.ink} />
          </PressableScale>
        </View>

        <HeroCard total={counts.all} completed={counts.done} dueToday={counts.today} />

        {/* Jalan pintas: Pengingat (M6), Push (M6), Impor (M3) */}
        <View style={styles.tilesRow}>
          {quickTiles.map((tile) => (
            <PressableScale key={tile.label} onPress={tile.onPress} style={styles.tile}>
              <View style={[styles.tileIcon, { backgroundColor: tile.bg }]}>
                <Ionicons name={tile.icon} size={20} color={tile.color} />
              </View>
              <Text style={styles.tileText}>{tile.label}</Text>
            </PressableScale>
          ))}
        </View>

        {/* MODUL 3: tampilan sesuai kondisi - sedang memuat / gagal */}
        {isLoading ? <Loading message="Mengambil tugas dari server..." /> : null}
        {error ? <ErrorMessage message={error} onRetry={importRemoteTasks} /> : null}

        {/* Input pencarian yang terhubung ke state searchQuery */}
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={colors.inkMute} />
          <TextInput
            placeholder="Cari tugas"
            placeholderTextColor={colors.inkMute}
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <PressableScale onPress={() => setSearchQuery("")} haptic={false} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.inkMute} />
            </PressableScale>
          ) : null}
        </View>

        {/* Filter cepat dengan jumlah di tiap kapsul */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {filters.map((item) => (
            <Chip
              key={item.key}
              label={item.label}
              count={counts[item.key]}
              selected={filter === item.key}
              onPress={() => setFilter(item.key)}
            />
          ))}
        </ScrollView>

        {/* Muncul sebentar setelah tugas baru ditambahkan (diatur oleh useEffect) */}
        {showUpdated ? (
          <Animated.View entering={FadeInDown} exiting={FadeOut} style={styles.toast}>
            <Ionicons name="checkmark-circle" size={16} color={colors.success} />
            <Text style={styles.toastText}>Daftar diperbarui</Text>
          </Animated.View>
        ) : null}

        <SectionTitle title="Daftar Tugas" />

        {/* LOOP: menampilkan data hasil filter */}
        {filteredTasks.length === 0 ? (
          <EmptyState icon="file-tray-outline" title="Belum ada tugas di sini" subtitle="Tambahkan tugas baru atau ganti filter." />
        ) : (
          filteredTasks.map((task: TaskItem, index: number) => (
            <TaskCard
              key={task.id}
              task={task}
              index={index}
              onPress={() => router.push({ pathname: "/task/[id]", params: { id: task.id } })}
              onToggle={() => toggleTask(task.id)}
            />
          ))
        )}
      </ScrollView>

      {/* Tombol tambah mengambang, naik mengikuti area aman bawah */}
      <PressableScale onPress={() => router.push("/add")} style={[styles.fab, { bottom: insets.bottom + 20 }]}>
        <Ionicons name="add" size={24} color={colors.white} />
        <Text style={styles.fabText}>Tugas Baru</Text>
      </PressableScale>
    </View>
  );
}
