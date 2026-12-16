import { colors } from "@/constants/theme";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { routeToTaskScreen } from "@/lib/notificationRouting";
import { configureForegroundHandler, NotificationData } from "@/lib/notificationService";
import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

// [M6-POIN-A][LOKAL] dipanggil sekali di level modul, sebelum komponen apa pun tampil
configureForegroundHandler();

// MODUL 4 (4.2 Navigation Guard): penjaga rute di root layout.
function RootNavigator() {
  const { session, isLoading } = useAuth();
  const segments = useSegments(); // jalur rute aktif, mis. ["(auth)", "login"] atau ["(app)"]
  const router = useRouter();

  // [M6-POIN-D][ROUTING] Ketukan notifikasi bisa datang sebelum login selesai dipulihkan.
  // Tujuannya disimpan di pendingRef, lalu dijalankan setelah sesi siap.
  const sessionRef = useRef(session);
  const pendingRef = useRef<NotificationData | undefined | null>(null); // null = tidak ada yang menunggu

  function openFromNotification(data: NotificationData | undefined) {
    if (sessionRef.current) {
      routeToTaskScreen(router, data);
    } else {
      pendingRef.current = data; // belum login / belum siap -> tunda
    }
  }

  // >>> [M6-POIN-D][ROUTING] LISTENER NOTIFIKASI - MULAI
  useEffect(() => {
    // 1. Notifikasi tiba saat aplikasi TERBUKA (foreground)
    const receivedSub = Notifications.addNotificationReceivedListener(() => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    });

    // 2. Pengguna MENGETUK notifikasi (foreground atau background)
    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
      openFromNotification(response.notification.request.content.data as NotificationData);
    });

    // 3. COLD START: aplikasi mati, dinyalakan oleh ketukan notifikasi.
    //    (di modul ditulis getLastNotificationResponseAsync; versi sekarang memakai versi tanpa Async)
    const last = Notifications.getLastNotificationResponse();
    if (last && last.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) {
      openFromNotification(last.notification.request.content.data as NotificationData);
      Notifications.clearLastNotificationResponse(); // cegah dibuka ulang saat app dimuat ulang
    }

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // <<< [M6-POIN-D][ROUTING] LISTENER NOTIFIKASI - SELESAI

  // Jalankan tujuan yang tertunda begitu sesi siap
  useEffect(() => {
    sessionRef.current = session;
    if (!isLoading && session && pendingRef.current !== null) {
      const data = pendingRef.current;
      pendingRef.current = null;
      routeToTaskScreen(router, data);
    }
  }, [session, isLoading, router]);

  useEffect(() => {
    if (isLoading) return; // tunggu sampai sesi selesai dipulihkan (cegah layar berkedip)

    const inAuthGroup = segments[0] === "(auth)";

    if (!session && !inAuthGroup) {
      // belum login tetapi mencoba masuk ke area pribadi -> usir ke login
      router.replace("/(auth)/login");
    } else if (session && inAuthGroup) {
      // sudah login tetapi masih di layar login -> arahkan ke Home
      router.replace("/");
    }
  }, [session, isLoading, segments, router]);

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(app)" />
      </Stack>

      {/* Perisai pemuatan: menutupi layar selama sesi belum selesai diperiksa */}
      {isLoading ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : null}
    </>
  );
}

// AuthProvider membungkus semua halaman agar useAuth() bisa dipakai di mana saja.
export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loadingOverlay: {
    // [M5-BUGFIX] PENGGANTI StyleSheet.absoluteFillObject
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
  },
});
