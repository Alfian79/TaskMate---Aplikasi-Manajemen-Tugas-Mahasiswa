// [M5-TAMBAHAN] DAFTAR LAMPIRAN + HAPUS
import { Attachment } from "@/types/attachment";
import { formatFileSize, getSourceLabel } from "@/utils/attachmentHelpers";
import { Ionicons } from "@expo/vector-icons";
import { Alert, Image, Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  attachments: Attachment[];
  onRemove: (attachmentId: string) => void;
};

export default function AttachmentList({ attachments, onRemove }: Props) {
  function confirmRemove(item: Attachment) {
    Alert.alert("Hapus lampiran", `Hapus "${item.name}"?`, [
      { text: "Batal", style: "cancel" },
      { text: "Hapus", style: "destructive", onPress: () => onRemove(item.id) },
    ]);
  }

  if (attachments.length === 0) {
    return <Text style={styles.empty}>Belum ada lampiran.</Text>;
  }

  return (
    <View>
      {attachments.map((item) => (
        <View key={item.id} style={styles.item}>
          {item.source === "document" ? (
            <Ionicons name="document-text-outline" size={40} color="#2563eb" />
          ) : (
            <Image source={{ uri: item.uri }} style={styles.thumbnail} />
          )}

          <View style={styles.info}>
            <Text style={styles.name} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.meta}>
              {getSourceLabel(item.source)} - {formatFileSize(item.size)}
            </Text>
            <Text style={styles.meta}>
              {item.mimeType ?? "Tipe tidak diketahui"}
            </Text>
          </View>

          <Pressable onPress={() => confirmRemove(item)} hitSlop={10}>
            <Ionicons name="trash-outline" size={22} color="#ef4444" />
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 13, color: "#64748b", marginBottom: 6 },
  item: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
  },
  thumbnail: { width: 40, height: 40, borderRadius: 6 },
  info: { flex: 1, marginHorizontal: 10 },
  name: { fontSize: 14, fontWeight: "600", color: "#0f172a" },
  meta: { fontSize: 12, color: "#64748b" },
});
