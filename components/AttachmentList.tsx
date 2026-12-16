// [M5-TAMBAHAN] DAFTAR LAMPIRAN + HAPUS
import { Attachment } from "@/types/attachment";
import { formatFileSize, getSourceLabel } from "@/utils/attachmentHelpers";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius, shadow } from "@/constants/theme";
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
            <Ionicons name="document-text-outline" size={40} color={colors.primary} />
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
            <Ionicons name="trash-outline" size={22} color={colors.danger} />
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 13, color: colors.inkMute, marginBottom: 6 },
  item: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 10,
    marginBottom: 8,
    ...shadow(1),
  },
  thumbnail: { width: 44, height: 44, borderRadius: 10 },
  info: { flex: 1, marginHorizontal: 12, minWidth: 0 },
  name: { fontSize: 14, fontWeight: "700", color: colors.ink },
  meta: { fontSize: 12, color: colors.inkMute, marginTop: 2 },
});
