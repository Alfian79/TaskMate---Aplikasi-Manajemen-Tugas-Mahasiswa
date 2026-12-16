import { colors, radius } from "@/constants/theme";
import React from "react";
import { StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";

type Props = TextInputProps & { label: string };

// Kolom isian dengan label di atas; forwardRef agar fokus bisa dipindah (useRef).
const Field = React.forwardRef<React.ComponentRef<typeof TextInput>, Props>(function Field({ label, style, ...rest }, ref) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput ref={ref} placeholderTextColor={colors.inkMute} style={[styles.input, style]} {...rest} />
    </View>
  );
});

export default Field;

const styles = StyleSheet.create({
  wrap: { marginBottom: 18 },
  label: { fontSize: 13, fontWeight: "700", color: colors.inkSoft, marginBottom: 8 },
  input: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    fontSize: 15,
    color: colors.ink,
  },
});
