import PressableScale from "@/components/ui/PressableScale";
import { colors, radius } from "@/constants/theme";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

type Props = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  count?: number;
  disabled?: boolean;
  tint?: string; // warna saat dipilih
};

// Kapsul pilihan (filter, tanggal, jam, prioritas).
export default function Chip({ label, selected, onPress, count, disabled, tint = colors.primary }: Props) {
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      scaleTo={0.92}
      style={[
        styles.chip,
        selected ? { backgroundColor: tint, borderColor: tint } : null,
        disabled ? { opacity: 0.4 } : null,
      ]}
    >
      <Text style={[styles.label, selected ? { color: colors.white } : null]}>{label}</Text>
      {count !== undefined ? (
        <View style={[styles.count, selected ? { backgroundColor: "rgba(255,255,255,0.25)" } : null]}>
          <Text style={[styles.countText, selected ? { color: colors.white } : null]}>{count}</Text>
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    height: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  label: { fontSize: 13, fontWeight: "600", color: colors.inkSoft },
  count: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  countText: { fontSize: 11, fontWeight: "700", color: colors.inkSoft },
});
