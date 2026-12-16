// [M5-POIN-A] LIBRARY DARI MODUL: expo-document-picker
import { NewAttachment } from "@/types/attachment";
import * as DocumentPicker from "expo-document-picker";
import { useState } from "react";
import Button from "@/components/ui/Button";
import { Alert } from "react-native";

type Props = {
  onPicked: (attachment: NewAttachment) => void;
};

export default function DocumentAttachButton({ onPicked }: Props) {
  const [isPicking, setIsPicking] = useState(false);

  // >>> [M5-POIN-A][DOCUMENT] PILIH FILE - MULAI
  async function pickDocument() {
    setIsPicking(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "*/*",
        copyToCacheDirectory: true,
      });

      if (!result.canceled) {
        const file = result.assets[0];
        onPicked({
          source: "document",
          name: file.name,
          uri: file.uri,
          size: file.size,
          mimeType: file.mimeType,
        });
      }
    } catch {
      Alert.alert("Gagal", "Dokumen tidak bisa dibuka. Coba lagi.");
    } finally {
      setIsPicking(false);
    }
  }
  // <<< [M5-POIN-A][DOCUMENT] PILIH FILE - SELESAI

  return (
    <Button
      label="Dokumen"
      icon="document-text-outline"
      variant="soft"
      onPress={pickDocument}
      loading={isPicking}
      style={{ flex: 1 }}
    />
  );
}
