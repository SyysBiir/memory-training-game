import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Animated,
  Easing,
  Platform,
  StyleSheet,
} from "react-native";

import { Pause, Play, X, Delete } from "lucide-react-native";
import {
  round,
  score,
  evaluate,
  finished,
  type Session,
  type Entry,
} from "./game";

type Props = Omit<Session, "rows"> & {
  ui: {
    ink: string;
    bg: string;
    muted: string;
    paper: string;
    soft: string;
    accent: string;
    tr: (a: string, b: string) => string;
  };
  finish: (rows: Entry[]) => void;
  exit: () => void;
  tick: () => void;
};
export default function PlayScreen({
  mode,
  config,
  date,
  ui,
  exit,
  finish,
  tick,
}: Props) {
  const { ink, muted, paper, soft, accent, tr } = ui;
  const [rows, record] = useState<Entry[]>([]);
  const [r, setRound] = useState(() => round(mode, config, [], date));
  const [phase, setPhase] = useState<"show" | "answer" | "pause">("show");
  const [pause, request] = useState(false);
  const [values, update] = useState<string[]>(() => r.expected.map(() => ""));
  const [index, focus] = useState(0);
  const [tiles, select] = useState<number[]>([]);
  const show = phase === "show",
    visual = mode === "visual",
    reverse = mode === "reverse";
  const duration = show ? config.show : r.time;
  const remaining = useRef(new Animated.Value(1)).current;
  const start = useRef(Date.now());
  const lock = useRef(false);
  function next(done: Entry[]) {
    const nextRound = round(mode, config, done, date);
    setRound(nextRound);
    update(nextRound.expected.map(() => ""));
    focus(0);
    select([]);
    setPhase("show");
    request(false);
  }
  function submit(timeout = false) {
    if (lock.current || phase !== "answer") return;
    lock.current = true;
    const elapsed = Math.min(r.time, (Date.now() - start.current) / 1000);
    const result = evaluate(
      r,
      visual
        ? tiles
        : values.map((v) => (v === "" || v === "-" ? null : Number(v))),
      timeout ? r.time : elapsed,
      visual,
    );
    const done = [...rows, result];
    tick();
    if (finished(mode, config, done)) {
      finish(done);
      return;
    }
    record(done);
    if (pause) setPhase("pause");
    else next(done);
  }
  const expire = useRef(() => {});
  expire.current = () => {
    if (show) {
      tick();
      setPhase("answer");
    } else submit(true);
  };
  useEffect(() => {
    if (phase === "pause") return;
    lock.current = false;
    start.current = Date.now();
    remaining.setValue(1);
    const animation = Animated.timing(remaining, {
      toValue: 0,
      duration: duration * 1000,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    animation.start();
    const id = setTimeout(() => expire.current(), duration * 1000);
    return () => {
      clearTimeout(id);
      animation.stop();
    };
  }, [phase, r, duration, remaining]);
  const full = visual
    ? tiles.length === r.expected.length
    : values.every((v) => v !== "" && v !== "-");
  function press(k: string) {
    if (phase !== "answer") return;
    if (k === "Enter") {
      submit();
      return;
    }
    if (visual) return;
    if (k === "ArrowLeft" || k === "ArrowRight") {
      focus(
        Math.max(
          0,
          Math.min(index + (k === "ArrowRight" ? 1 : -1), values.length - 1),
        ),
      );
      return;
    }
    const a = [...values];
    if (k === "Backspace") {
      const i = !a[index] && index ? index - 1 : index;
      a[i] = a[i].slice(0, -1);
      focus(i);
    } else if (k === "-" && r.op === "−") {
      a[index] = a[index] === "-" ? "" : "-";
    } else if (/^\d$/.test(k)) {
      const prev = a[index];
      const multi =
        !reverse &&
        (r.op === "+"
          ? prev === "1" && Number(k) <= 4
          : r.op === "×" && /^[1-4]$/.test(prev));
      const v = prev === "-" || multi ? prev + k : k;
      a[index] = v;
      if (
        reverse ||
        r.op === "−" ||
        (r.op === "+" ? v !== "1" : !/^[1-4]$/.test(v))
      )
        focus(Math.min(index + 1, a.length - 1));
    } else return;
    update(a);
  }
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const handler = (e: KeyboardEvent) => {
      if (
        !e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        /^(\d|-|Backspace|ArrowRight|ArrowLeft|Enter)$/.test(e.key) &&
        phase === "answer"
      ) {
        if (
          e.key === "Enter" &&
          document.activeElement?.getAttribute("role") === "button"
        )
          return;
        e.preventDefault();
        press(e.key);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });
  const label = (v: string, size = 18, color = ink) => (
    <Text
      style={{ fontWeight: "400", fontSize: size, color, textAlign: "center" }}
    >
      {v}
    </Text>
  );
  const action = (v: string, f: () => void) => (
    <Pressable
      accessibilityRole="button"
      onPress={f}
      style={[
        s.row,
        {
          backgroundColor: soft,
          padding: 15,
          borderRadius: 28,
          alignSelf: "center",
          width: 220,
          marginTop: 8,
        },
      ]}
    >
      {label(v, 17)}
    </Pressable>
  );
  if (phase === "pause")
    return (
      <View style={s.wrap}>
        {label(tr("Пауза", "Paused"), 30)}
        {label(rows.length + tr(" раундов завершено", " rounds completed"))}
        {action(tr("Продолжить", "Resume"), () => next(rows))}
      </View>
    );
  const heading = show
    ? tr("Запомните", "Memorize")
    : visual
      ? tr("Отметьте клетки", "Select the tiles")
      : reverse
        ? tr("В обратном порядке", "In reverse order")
        : r.op === "+"
          ? tr("Сложите соседние числа", "Add adjacent numbers")
          : r.op === "−"
            ? tr("Вычтите правое из левого", "Left minus right")
            : tr("Умножьте соседние числа", "Multiply adjacent numbers");
  const canPause = mode === "endless" || rows.length + 1 < config.count;
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={s.wrap}
    >
      <View style={[s.row, { justifyContent: "space-between" }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr("Выйти", "Exit")}
          onPress={exit}
          style={s.control}
        >
          <X color={ink} />
        </Pressable>
        {label(
          tr("Раунд ", "Round ") +
            (rows.length + 1) +
            " / " +
            (mode === "endless" ? "∞" : config.count),
        )}
        {canPause ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr("Пауза после раунда", "Pause after round")}
            onPress={() => request(!pause)}
            style={s.control}
          >
            {pause ? <Play color={accent} /> : <Pause color={ink} />}
          </Pressable>
        ) : (
          <View style={s.control} />
        )}
      </View>
      {pause &&
        label(tr("Пауза после раунда", "Pausing after round"), 14, accent)}
      {mode === "endless" &&
        label(
          tr("Ошибки ", "Errors ") + score(rows).errors + " / 3",
          15,
          muted,
        )}
      <View
        style={{
          height: 4,
          borderRadius: 2,
          overflow: "hidden",
          backgroundColor: soft,
        }}
      >
        <Animated.View
          style={{
            height: 4,
            borderRadius: 2,
            width: remaining.interpolate({
              inputRange: [0, 1],
              outputRange: ["0%", "100%"],
            }),
            backgroundColor: show
              ? "#2ecc71"
              : remaining.interpolate({
                  inputRange: [0, 2 / duration, 3 / duration],
                  outputRange: ["#e74c3c", "#ef9453", "#2ecc71"],
                }),
          }}
        />
      </View>
      {label(heading, 23)}
      {visual ? (
        <View
          style={[
            s.row,
            {
              flexWrap: "wrap",
              width: "100%",
              maxWidth: 350,
              alignSelf: "center",
            },
          ]}
        >
          {Array.from({ length: 16 }, (_, i) => {
            const marked = (show ? r.line : tiles).includes(i);
            return (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={String(i + 1)}
                disabled={show}
                onPress={() =>
                  select(
                    marked
                      ? tiles.filter((v) => v !== i)
                      : tiles.length < r.expected.length
                        ? [...tiles, i]
                        : tiles,
                  )
                }
                style={{
                  width: "22%",
                  aspectRatio: 1,
                  borderRadius: 14,
                  backgroundColor: marked ? "#2ecc71" : soft,
                }}
              />
            );
          })}
        </View>
      ) : (
        <View
          style={[
            s.row,
            {
              gap: 7,
              width: "100%",
              alignSelf: "center",
              maxWidth: r.line.length * 54,
            },
          ]}
        >
          {(show ? r.line : values).map((v, i) => (
            <Pressable
              key={i}
              disabled={show}
              onPress={() => focus(i)}
              style={[
                s.key,
                {
                  height: 70,
                  backgroundColor: paper,
                  borderRadius: 0,
                  borderBottomWidth: show ? 0 : 2,
                  borderColor: !show && index === i ? accent : soft,
                },
              ]}
            >
              {label(String(v), show ? 35 : 23)}
            </Pressable>
          ))}
        </View>
      )}
      {show && mode === "math" && label(r.op, 32, accent)}
      {!show && !visual && (
        <>
          {r.op === "×" &&
            label(
              tr(
                "Для однозначного ответа нажмите →",
                "For a single digit press →",
              ),
              14,
              muted,
            )}
          {["123", "456", "789", r.op === "−" ? "-0⌫" : "→0⌫"].map((row) => (
            <View key={row} style={s.row}>
              {[...row].map((k) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={k}
                  key={k}
                  onPress={() =>
                    press(
                      k === "⌫" ? "Backspace" : k === "→" ? "ArrowRight" : k,
                    )
                  }
                  style={({ pressed }) => [
                    {
                      alignItems: "center",
                      justifyContent: "center",
                      width: 54,
                      height: 54,
                      borderRadius: 27,
                      marginHorizontal: 9,
                      backgroundColor: pressed
                        ? "#21ae60"
                        : /^[0-9]$/.test(k)
                          ? "#2ecc71"
                          : soft,
                    },
                  ]}
                >
                  {k === "⌫" ? (
                    <Delete color={ink} />
                  ) : (
                    label(k, 23, /^[0-9]$/.test(k) ? "#092e1b" : ink)
                  )}
                </Pressable>
              ))}
            </View>
          ))}
        </>
      )}
      {!show &&
        action(
          full ? tr("Далее", "Next") : tr("Завершить раунд", "Finish round"),
          () => submit(),
        )}
    </ScrollView>
  );
}
const s = StyleSheet.create({
  wrap: { padding: 18, gap: 14, flexGrow: 1, justifyContent: "center" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },
  control: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  key: {
    flex: 1,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    height: 52,
  },
});
