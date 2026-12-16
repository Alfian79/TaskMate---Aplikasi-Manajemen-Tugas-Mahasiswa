// [M5-POIN-B] LIBRARY LAIN (DI LUAR LOCATION, CAMERA, DOCUMENT PICKER): expo-image-picker
import { NewAttachment } from "@/types/attachment";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import Button from "@/components/ui/Button";
import { Alert, Linking } from "react-native";

type Props = {
  onPicked: (attachment: NewAttachment) => void;
};

export default function GalleryAttachButton({ onPicked }: Props) {
  const [isPicking, setIsPicking] = useState(false);

  async function pickImage() {
    setIsPicking(true);
    try {
      // >>> [M5-POIN-B][GALLERY] IZIN AKSES - MULAI
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert("Izin ditolak", "Aplikasi butuh izin untuk membuka galeri.", [
          { text: "Batal", style: "cancel" },
          { text: "Buka Pengaturan", onPress: () => Linking.openSettings() },
        ]);
        return;
      }
      // <<< [M5-POIN-B][GALLERY] IZIN AKSES - SELESAI

      // >>> [M5-POIN-B][GALLERY] PILIH FOTO - MULAI
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.8,
      });

      if (!result.canceled) {
        const image = result.assets[0];
        onPicked({
          source: "gallery",
          name: image.fileName ?? `Foto-${Date.now()}.jpg`,
          uri: image.uri,
          size: image.fileSize,
          mimeType: image.mimeType,
        });
      }
      // <<< [M5-POIN-B][GALLERY] PILIH FOTO - SELESAI
    } catch {
      Alert.alert("Gagal", "Galeri tidak bisa dibuka. Coba lagi.");
    } finally {
      setIsPicking(false);
    }
  }

  return (
    <Button
      label="Galeri"
      icon="images-outline"
      variant="soft"
      onPress={pickImage}
      loading={isPicking}
      style={{ flex: 1 }}
    />
  );
}
