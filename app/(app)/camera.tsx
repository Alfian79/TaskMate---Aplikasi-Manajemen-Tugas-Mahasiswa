// [M5-POIN-A] LIBRARY DARI MODUL: expo-camera
import Loading from "@/components/Loading";
import Button from "@/components/ui/Button";
import { colors } from "@/constants/theme";
import { useTasks } from "@/context/TaskContext";
import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Alert, Image, Linking, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function CameraScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { taskId } = useLocalSearchParams<{ taskId: string }>();
  const { addAttachment } = useTasks();

  // >>> [M5-POIN-A][CAMERA] STATE & IZIN - MULAI
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>("back");
  const [isReady, setIsReady] = useState(false);
  const [isTaking, setIsTaking] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const cameraRef = useRef<CameraView>(null);
  // <<< [M5-POIN-A][CAMERA] STATE & IZIN - SELESAI

  function goBackSafely() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  }

  // >>> [M5-POIN-A][CAMERA] GANTI KAMERA DEPAN/BELAKANG - MULAI
  function toggleFacing() {
    setFacing((current) => (current === "back" ? "front" : "back"));
  }
  // <<< [M5-POIN-A][CAMERA] GANTI KAMERA DEPAN/BELAKANG - SELESAI

  // >>> [M5-POIN-A][CAMERA] AMBIL FOTO - MULAI
  async function takePhoto() {
    if (!cameraRef.current || !isReady || isTaking) return;
    setIsTaking(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
      setPhotoUri(photo.uri);
    } catch {
      Alert.alert("Gagal", "Foto tidak bisa diambil. Coba lagi.");
    } finally {
      setIsTaking(false);
    }
  }
  // <<< [M5-POIN-A][CAMERA] AMBIL FOTO - SELESAI

  function retakePhoto() {
    setIsReady(false);
    setPhotoUri(null);
  }

  // >>> [M5-POIN-A][CAMERA] SIMPAN FOTO KE TUGAS - MULAI
  function savePhoto() {
    if (!photoUri || !taskId) return;
    addAttachment(taskId, {
      source: "camera",
      name: `Kamera-${Date.now()}.jpg`,
      uri: photoUri,
      mimeType: "image/jpeg",
    });
    goBackSafely();
  }
  // <<< [M5-POIN-A][CAMERA] SIMPAN FOTO KE TUGAS - SELESAI

  // >>> [M5-POIN-A][CAMERA] CONDITIONAL RENDERING IZIN - MULAI
  if (!permission) {
    return <Loading message="Memeriksa izin kamera..." />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>
          TaskMate butuh izin kamera untuk memotret lampiran tugas.
        </Text>
        {permission.canAskAgain ? (
          <Button label="Beri Izin Kamera" icon="camera" onPress={requestPermission} />
        ) : (
          <Button label="Buka Pengaturan" icon="settings-outline" onPress={() => Linking.openSettings()} />
        )}
        <View style={styles.gap}>
          <Button label="Kembali" variant="outline" onPress={goBackSafely} />
        </View>
      </View>
    );
  }
  // <<< [M5-POIN-A][CAMERA] CONDITIONAL RENDERING IZIN - SELESAI

  if (photoUri) {
    return (
      <View style={styles.container}>
        <Image source={{ uri: photoUri }} style={styles.preview} resizeMode="contain" />
        <View style={[styles.controls, { paddingBottom: insets.bottom + 16 }]}>
          <Button label="Gunakan Foto" icon="checkmark" onPress={savePhoto} />
          <View style={styles.gap}>
            <Button label="Ulangi" variant="outline" onPress={retakePhoto} />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* [M5-POIN-A][CAMERA] KOMPONEN CameraView */}
      <CameraView
        ref={cameraRef}
        style={styles.preview}
        facing={facing}
        onCameraReady={() => setIsReady(true)}
      />
      <View style={[styles.controls, { paddingBottom: insets.bottom + 16 }]}>
        <Button label="Ambil Foto" icon="camera" onPress={takePhoto} loading={isTaking} disabled={!isReady} />
        <View style={styles.gap}>
          <Button label="Ganti Kamera" icon="camera-reverse-outline" variant="outline" onPress={toggleFacing} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  preview: { flex: 1 },
  controls: { padding: 20, backgroundColor: colors.surface },
  center: { flex: 1, justifyContent: "center", padding: 24, backgroundColor: colors.bg },
  message: { textAlign: "center", color: colors.inkSoft, marginBottom: 16, fontSize: 15 },
  gap: { marginTop: 12 },
});
