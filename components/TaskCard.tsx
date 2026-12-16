import PressableScale from "@/components/ui/PressableScale";
import { TaskItem } from "@/constants";
import { colors, radius, shadow } from "@/constants/theme";
import { getCountdown } from "@/utils/dateHelpers";
import { getCourseColor, getPriorityColor, getPriorityLabel, hasActiveReminder } from "@/utils/taskHelpers";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, LinearTransition } from "react-native-reanimated";

type Props = {
  task: TaskItem;
  index: number;
  onPress: () => void;
  onToggle: () => void;
};

const toneColors = {
  overdue: { fg: colors.danger, bg: colors.dangerSoft },
  soon: { fg: colors.warning, bg: colors.warningSoft },
  later: { fg: colors.inkSoft, bg: colors.bg },
};

// Kartu tugas: garis warna prioritas, label mata kuliah berwarna, hitung mundur, ikon lonceng.
export default function TaskCard({ task, index, onPress, onToggle }: Props) {
  const course = getCourseColor(task.course);
  const countdown = task.dueAt && !task.isCompleted ? getCountdown(task.dueAt) : null;
  const tone = countdown ? toneColors[countdown.tone] : null;

  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 8) * 60).springify().damping(16)}
      layout={LinearTransition.springify().damping(18)}
    >
      <PressableScale onPress={onPress} haptic={false} scaleTo={0.98} style={[styles.card, task.isCompleted && { opacity: 0.6 }]}>
        <View style={[styles.stripe, { backgroundColor: getPriorityColor(task.priority) }]} />

        <PressableScale
          onPress={() => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            onToggle();
          }}
          haptic={false}
          hitSlop={10}
          style={[
            styles.check,
            task.isCompleted
              ? { backgroundColor: colors.success, borderColor: colors.success }
              : { borderColor: getPriorityColor(task.priority) },
          ]}
        >
          {task.isCompleted ? <Ionicons name="checkmark" size={16} color={colors.white} /> : null}
        </PressableScale>

        <View style={styles.body}>
          <Text numberOfLines={2} style={[styles.title, task.isCompleted && styles.done]}>
            {task.title}
          </Text>

          <View style={styles.metaRow}>
            <View style={[styles.courseTag, { backgroundColor: course.bg }]}>
              <Text numberOfLines={1} style={[styles.courseText, { color: course.fg }]}>
                {task.course}
              </Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            <Ionicons name="calendar-outline" size={13} color={colors.inkMute} />
            <Text style={styles.deadline}>{task.deadline}</Text>
            {countdown && tone ? (
              <View style={[styles.pill, { backgroundColor: tone.bg }]}>
                <Text style={[styles.pillText, { color: tone.fg }]}>{countdown.label}</Text>
              </View>
            ) : null}
            {hasActiveReminder(task) ? (
              <Ionicons name="notifications" size={14} color={colors.primary} style={{ marginLeft: "auto" }} />
            ) : null}
          </View>

          <View style={styles.metaRow}>
            <View style={[styles.dot, { backgroundColor: getPriorityColor(task.priority) }]} />
            <Text style={styles.priority}>Prioritas {getPriorityLabel(task.priority)}</Text>
            {task.attachments?.length ? (
              <>
                <Ionicons name="attach" size={14} color={colors.inkMute} style={{ marginLeft: 10 }} />
                <Text style={styles.priority}>{task.attachments.length}</Text>
              </>
            ) : null}
          </View>
        </View>
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: 14,
    paddingRight: 14,
    paddingLeft: 18,
    marginBottom: 12,
    overflow: "hidden",
    ...shadow(1),
  },
  stripe: { position: "absolute", left: 0, top: 0, bottom: 0, width: 5 },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  body: { flex: 1, marginLeft: 12, minWidth: 0 },
  title: { fontSize: 16, fontWeight: "700", color: colors.ink, lineHeight: 21 },
  done: { textDecorationLine: "line-through", color: colors.inkMute },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 },
  courseTag: { maxWidth: "100%", paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  courseText: { fontSize: 12, fontWeight: "700" },
  deadline: { fontSize: 12, color: colors.inkSoft, fontWeight: "500" },
  pill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill },
  pillText: { fontSize: 11, fontWeight: "700" },
  dot: { width: 8, height: 8, borderRadius: 4 },
  priority: { fontSize: 12, color: colors.inkMute },
});
