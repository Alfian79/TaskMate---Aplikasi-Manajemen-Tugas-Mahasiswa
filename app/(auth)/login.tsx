import PressableScale from "@/components/ui/PressableScale";
import { colors, gradients, radius, shadow } from "@/constants/theme";
import { supabase } from "@/lib/supabase";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import React, { useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

// MODUL 4 (3.1 & 3.2): layar Daftar / Masuk terhubung ke Supabase Auth.
export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  // useState: input form + mode (daftar atau masuk) + status loading
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);

  // useRef: pindah fokus antar kolom tanpa menutup keyboard
  const emailRef = useRef<React.ComponentRef<typeof TextInput>>(null); // [M5-BUGFIX]
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null); // [M5-BUGFIX]

  async function handleAuth() {
    if (loading) return; // cegah submit ganda

    // .trim(): keyboard HP sering menambah spasi di akhir email
    const cleanEmail = email.trim();
    const cleanName = fullName.trim();

    if (!cleanEmail || !password || (isRegistering && !cleanName)) {
      Alert.alert("Peringatan", "Semua kolom harus diisi!");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Peringatan", "Kata sandi minimal 6 karakter.");
      return;
    }

    setLoading(true);
    try {
      if (isRegistering) {
        // DAFTAR: nama lengkap dikirim sebagai metadata user (options.data)
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { full_name: cleanName } },
        });
        if (error) throw error;

        if (data.session) {
          // "Confirm email" dimatikan -> langsung login, route guard akan memindahkan ke Home
          Alert.alert("Berhasil", `Akun dibuat. Selamat datang, ${cleanName}!`);
        } else {
          // "Confirm email" masih aktif -> user harus klik tautan di email dulu
          Alert.alert(
            "Cek email kamu",
            "Akun dibuat. Klik tautan verifikasi di email, lalu masuk.",
          );
          setIsRegistering(false);
        }
      } else {
        // MASUK: Supabase menyimpan sesi (access + refresh token) ke SecureStore
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
        // tidak perlu router.push: route guard di app/_layout.tsx yang mengarahkan ke Home
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : "Terjadi kesalahan.";
      Alert.alert(
        isRegistering ? "Gagal mendaftar" : "Gagal masuk",
        message === "Invalid login credentials"
          ? "Email atau kata sandi salah."
          : message,
      );
    } finally {
      setLoading(false); // tombol aktif kembali, sukses maupun gagal
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Kepala bergradien; paddingTop mengikuti status bar agar tidak terpotong */}
        <LinearGradient
          colors={gradients.hero}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.hero, { paddingTop: insets.top + 36 }]}
        >
          <View style={styles.circle} />
          <View style={styles.logo}>
            <Ionicons name="checkmark-done" size={30} color={colors.primary} />
          </View>
          <Text style={styles.brand}>TaskMate</Text>
          <Text style={styles.subtitle}>
            {isRegistering ? "Buat akun baru" : "Selamat datang kembali"}
          </Text>
        </LinearGradient>

        <View style={[styles.form, { paddingBottom: insets.bottom + 24 }]}>
          {isRegistering ? (
            <View style={styles.inputBox}>
              <Ionicons name="person-outline" size={18} color={colors.inkMute} />
              <TextInput
                placeholder="Nama lengkap"
                placeholderTextColor={colors.inkMute}
                style={styles.input}
                value={fullName}
                onChangeText={setFullName}
                autoCapitalize="words"
                returnKeyType="next"
                editable={!loading}
                onSubmitEditing={() => emailRef.current?.focus()}
              />
            </View>
          ) : null}

          <View style={styles.inputBox}>
            <Ionicons name="mail-outline" size={18} color={colors.inkMute} />
            <TextInput
              ref={emailRef}
              placeholder="Email"
              placeholderTextColor={colors.inkMute}
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address" // keyboard dengan tombol @
              autoCapitalize="none" // huruf pertama tidak otomatis kapital
              autoCorrect={false}
              returnKeyType="next"
              editable={!loading}
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
          </View>
          <View style={styles.inputBox}>
            <Ionicons name="lock-closed-outline" size={18} color={colors.inkMute} />
            <TextInput
              ref={passwordRef}
              placeholder="Kata sandi"
              placeholderTextColor={colors.inkMute}
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              returnKeyType="done"
              editable={!loading}
              onSubmitEditing={handleAuth}
            />
          </View>

          <PressableScale
            onPress={handleAuth}
            disabled={loading} // nonaktif saat loading
            style={[styles.button, loading && styles.buttonDisabled]}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>
                {isRegistering ? "Daftar" : "Masuk"}
              </Text>
            )}
          </PressableScale>

          <PressableScale
            onPress={() => setIsRegistering((prev) => !prev)}
            disabled={loading}
            haptic={false}
            style={styles.switchRow}
          >
            <Text style={styles.switchText}>
              {isRegistering ? "Sudah punya akun? " : "Belum punya akun? "}
              <Text style={styles.switchLink}>{isRegistering ? "Masuk" : "Daftar"}</Text>
            </Text>
          </PressableScale>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  scroll: { flexGrow: 1 },
  hero: {
    paddingHorizontal: 24,
    paddingBottom: 56,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    overflow: "hidden",
  },
  circle: { position: "absolute", right: -40, top: -30, width: 180, height: 180, borderRadius: 90, backgroundColor: "rgba(255,255,255,0.12)" },
  logo: { width: 60, height: 60, borderRadius: 20, backgroundColor: colors.white, alignItems: "center", justifyContent: "center", ...shadow(2) },
  brand: { fontSize: 34, fontWeight: "800", color: colors.white, marginTop: 18 },
  subtitle: { fontSize: 15, color: "rgba(255,255,255,0.85)", marginTop: 4, fontWeight: "500" },
  form: { padding: 24, marginTop: -28 },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 16,
    height: 54,
    marginBottom: 12,
  },
  input: { flex: 1, fontSize: 15, color: colors.ink, paddingVertical: 0 },
  button: {
    backgroundColor: colors.primary,
    height: 54,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    ...shadow(2),
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#ffffff", fontWeight: "800", fontSize: 16 },
  switchRow: { alignItems: "center", marginTop: 22, paddingVertical: 6 },
  switchText: { color: colors.inkSoft, fontSize: 14 },
  switchLink: { color: colors.primary, fontWeight: "800" },
});
