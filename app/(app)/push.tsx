import * as Notifications from "expo-notifications";
import { Href, useRouter } from "expo-router";
import { useEffect } from "react";

export function useNotificationRouting() {
  const router = useRouter();

  useEffect(() => {
    function open(response: Notifications.NotificationResponse) {
      const screen = response.notification.request.content.data?.screen;
      const valid = typeof screen === "string" && screen.startsWith("/");
      router.push((valid ? screen : "/") as Href);
      Notifications.clearLastNotificationResponse(); // jangan diproses dua kali
    }

    // Cold start: aplikasi dibuka karena notifikasi diketuk
    const last = Notifications.getLastNotificationResponse();
    if (last) open(last);

    // Foreground: notifikasi datang
    const received = Notifications.addNotificationReceivedListener((n) =>
      console.log("Notifikasi masuk:", n.request.content.title),
    );
    // Foreground / background: notifikasi diketuk
    const tapped = Notifications.addNotificationResponseReceivedListener(open);

    return () => {
      received.remove();
      tapped.remove();
    };
  }, [router]);
}
