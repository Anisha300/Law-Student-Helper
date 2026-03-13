import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Vibration,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  interpolateColor,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { Colors } from "@/constants/colors";

type Mode = "pomodoro" | "short" | "long" | "custom";

const MODES: { key: Mode; label: string; minutes: number; color: string }[] = [
  { key: "pomodoro", label: "Focus", minutes: 25, color: Colors.accent },
  { key: "short", label: "Short Break", minutes: 5, color: "#27ae60" },
  { key: "long", label: "Long Break", minutes: 15, color: "#3a7bd5" },
  { key: "custom", label: "Custom", minutes: 45, color: "#9b59b6" },
];

const SUBJECTS = ["Contracts", "Torts", "Constitutional Law", "Criminal Law", "Property", "Civil Procedure", "Evidence", "Admin Law"];

function CircularTimer({ progress, color }: { progress: number; color: string }) {
  const SIZE = 240;
  const STROKE = 8;
  const R = (SIZE - STROKE * 2) / 2;
  const CIRC = 2 * Math.PI * R;
  const dashOffset = CIRC * (1 - progress);

  return (
    <View style={{ width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center" }}>
      <View
        style={{
          position: "absolute",
          width: SIZE,
          height: SIZE,
          borderRadius: SIZE / 2,
          borderWidth: STROKE,
          borderColor: color + "22",
        }}
      />
      <View
        style={{
          position: "absolute",
          width: SIZE - STROKE * 2,
          height: SIZE - STROKE * 2,
          borderRadius: (SIZE - STROKE * 2) / 2,
          backgroundColor: Colors.backgroundCard,
        }}
      />
    </View>
  );
}

interface Session {
  subject: string;
  duration: number;
  completedAt: Date;
}

export default function TimerScreen() {
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 : insets.bottom;

  const [mode, setMode] = useState<Mode>("pomodoro");
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [completed, setCompleted] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const currentMode = MODES.find((m) => m.key === mode)!;
  const progress = totalSeconds > 0 ? secondsLeft / totalSeconds : 0;

  const btnScale = useSharedValue(1);
  const btnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: btnScale.value }],
  }));

  useEffect(() => {
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setSecondsLeft((s) => {
          if (s <= 1) {
            clearInterval(intervalRef.current!);
            setRunning(false);
            handleComplete();
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running]);

  const handleComplete = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (Platform.OS !== "web") Vibration.vibrate([0, 500, 200, 500]);
    if (mode === "pomodoro") {
      setCompleted((c) => c + 1);
      setSessions((s) => [{ subject, duration: currentMode.minutes, completedAt: new Date() }, ...s]);
    }
  };

  const handleToggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    btnScale.value = withSpring(0.92, {}, () => { btnScale.value = withSpring(1); });
    setRunning((r) => !r);
  };

  const handleReset = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRunning(false);
    const mins = currentMode.minutes * 60;
    setSecondsLeft(mins);
    setTotalSeconds(mins);
  };

  const handleModeChange = (m: Mode) => {
    setMode(m);
    setRunning(false);
    const mins = MODES.find((x) => x.key === m)!.minutes * 60;
    setSecondsLeft(mins);
    setTotalSeconds(mins);
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const timeStr = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  const todayMinutes = sessions.reduce((sum, s) => sum + s.duration, 0);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Study Timer</Text>
        <View style={styles.completedBadge}>
          <Feather name="check-circle" size={14} color={Colors.success} />
          <Text style={styles.completedText}>{completed} sessions</Text>
        </View>
      </View>

      {/* Mode Picker */}
      <View style={styles.modeRow}>
        {MODES.map((m) => (
          <TouchableOpacity
            key={m.key}
            style={[styles.modeChip, mode === m.key && { backgroundColor: m.color + "33", borderColor: m.color }]}
            onPress={() => handleModeChange(m.key)}
          >
            <Text style={[styles.modeChipText, mode === m.key && { color: m.color }]}>{m.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Timer Circle */}
      <View style={styles.timerArea}>
        <View style={styles.timerCircleOuter}>
          <View style={[styles.timerCircleRing, { borderColor: currentMode.color + "22" }]}>
            <View style={styles.timerCircleInner}>
              <View
                style={[
                  styles.timerProgress,
                  {
                    borderColor: currentMode.color,
                    opacity: progress,
                  },
                ]}
              />
              <Text style={[styles.timeText, { color: running ? currentMode.color : Colors.text }]}>
                {timeStr}
              </Text>
              <Text style={styles.modeLabel}>{currentMode.label}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Subject */}
      <View style={styles.subjectSection}>
        <Text style={styles.subjectLabel}>Subject</Text>
        <View style={styles.subjectChips}>
          {SUBJECTS.slice(0, 4).map((s) => (
            <TouchableOpacity
              key={s}
              style={[styles.subjectChip, subject === s && styles.subjectChipSelected]}
              onPress={() => setSubject(s)}
            >
              <Text style={[styles.subjectChipText, subject === s && styles.subjectChipTextSelected]}>
                {s}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity style={styles.resetBtn} onPress={handleReset}>
          <Feather name="rotate-ccw" size={22} color={Colors.textSecondary} />
        </TouchableOpacity>

        <Animated.View style={btnStyle}>
          <TouchableOpacity onPress={handleToggle} activeOpacity={0.85}>
            <LinearGradient
              colors={[currentMode.color, currentMode.color + "cc"]}
              style={styles.playBtn}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Feather name={running ? "pause" : "play"} size={30} color={Colors.white} />
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        <View style={styles.statsBtn}>
          <Text style={styles.todayLabel}>Today</Text>
          <Text style={styles.todayValue}>{todayMinutes}m</Text>
        </View>
      </View>

      {/* Recent Sessions */}
      {sessions.length > 0 && (
        <View style={[styles.sessionsSection, { paddingBottom: bottomPad + 80 }]}>
          <Text style={styles.sessionsTitle}>Recent Sessions</Text>
          {sessions.slice(0, 3).map((s, i) => (
            <View key={i} style={styles.sessionRow}>
              <View style={[styles.sessionDot, { backgroundColor: Colors.accent }]} />
              <Text style={styles.sessionSubject}>{s.subject}</Text>
              <Text style={styles.sessionDuration}>{s.duration}m</Text>
              <Text style={styles.sessionTime}>
                {s.completedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  title: { fontSize: 26, fontFamily: "Inter_700Bold", color: Colors.text },
  completedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.success + "22",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  completedText: { fontSize: 13, color: Colors.success, fontFamily: "Inter_600SemiBold" },
  modeRow: { flexDirection: "row", paddingHorizontal: 20, gap: 8, marginBottom: 8 },
  modeChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.backgroundCard,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
  },
  modeChipText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary },
  timerArea: { alignItems: "center", justifyContent: "center", paddingVertical: 20 },
  timerCircleOuter: { alignItems: "center", justifyContent: "center" },
  timerCircleRing: {
    width: 230,
    height: 230,
    borderRadius: 115,
    borderWidth: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  timerCircleInner: {
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: Colors.backgroundCard,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    overflow: "hidden",
  },
  timerProgress: {
    position: "absolute",
    top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: 105,
    borderWidth: 8,
  },
  timeText: { fontSize: 52, fontFamily: "Inter_700Bold", letterSpacing: -2 },
  modeLabel: { fontSize: 13, color: Colors.textSecondary, fontFamily: "Inter_500Medium" },
  subjectSection: { paddingHorizontal: 20, marginBottom: 20 },
  subjectLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary, marginBottom: 8 },
  subjectChips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  subjectChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: Colors.backgroundCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  subjectChipSelected: { backgroundColor: Colors.accent + "33", borderColor: Colors.accent },
  subjectChipText: { fontSize: 12, color: Colors.textSecondary, fontFamily: "Inter_500Medium" },
  subjectChipTextSelected: { color: Colors.accent, fontFamily: "Inter_600SemiBold" },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 24,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  resetBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.backgroundCard,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  playBtn: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  statsBtn: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: Colors.backgroundCard,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  todayLabel: { fontSize: 10, color: Colors.textMuted, fontFamily: "Inter_500Medium" },
  todayValue: { fontSize: 16, color: Colors.accent, fontFamily: "Inter_700Bold" },
  sessionsSection: { paddingHorizontal: 20 },
  sessionsTitle: { fontSize: 15, fontFamily: "Inter_700Bold", color: Colors.text, marginBottom: 10 },
  sessionRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.backgroundCard,
    borderRadius: 10,
    padding: 12,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  sessionDot: { width: 8, height: 8, borderRadius: 4 },
  sessionSubject: { flex: 1, fontSize: 13, color: Colors.text, fontFamily: "Inter_500Medium" },
  sessionDuration: { fontSize: 13, color: Colors.accent, fontFamily: "Inter_700Bold" },
  sessionTime: { fontSize: 12, color: Colors.textMuted, fontFamily: "Inter_400Regular" },
});
