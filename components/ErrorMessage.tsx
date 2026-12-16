import PressableScale from "@/components/ui/PressableScale";
import { colors } from "@/constants/theme";
import { StyleSheet, Text, View } from "react-native";

// MODUL 3 (Praktik, components/ErrorMessage.tsx): tampilan pesan error + tombol coba lagi.
type ErrorMessageProps = {
  message: string;
  onRetry?: () => void; // opsional: kalau ada, tombol "Coba Lagi" ditampilkan
};

export default function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>{message}</Text>
      {onRetry ? (
        <PressableScale onPress={onRetry} style={styles.button}>
          <Text style={styles.buttonText}>Coba Lagi</Text>
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.dangerSoft,
    borderRadius: 14,
    padding: 12,
    marginTop: 14,
  },
  text: { flex: 1, color: colors.danger, fontSize: 13, fontWeight: "600" },
  button: { backgroundColor: colors.danger, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  buttonText: { color: colors.white, fontWeight: "700", fontSize: 12 },
});
