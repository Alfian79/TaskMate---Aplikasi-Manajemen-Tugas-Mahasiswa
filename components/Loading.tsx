import { colors } from "@/constants/theme";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

// MODUL 3 (Praktik, components/Loading.tsx): tampilan "sedang memuat" yang bisa dipakai ulang.
type LoadingProps = {
  message?: string;
};

export default function Loading({ message = "Memuat data..." }: LoadingProps) {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="small" color={colors.primary} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.primarySoft,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 14,
  },
  text: { color: colors.primary, fontSize: 13, fontWeight: "600", flex: 1 },
});
