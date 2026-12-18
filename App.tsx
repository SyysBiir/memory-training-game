import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Platform,
  Animated,
  StatusBar,
  Vibration,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAudioPlayer } from "expo-audio";
import {
  Brain,
  ChevronRight,
  ChevronLeft,
  Flame,
  Trophy,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Target,
  Check,
  Grid2X2,
  Infinity as Loop,
  Shuffle,
  Calculator,
  CalendarDays,
  Zap,
  TrendingUp,
  Star,
} from "lucide-react-native";
import {
  defaults,
  modes,
  day,
  score,
  streak,
  type Session,
  type Config,
  type Mode,
} from "./game";
import PlayScreen from "./PlayScreen";

const icons = [
  Brain,
  Zap,
  Loop,
  Shuffle,
  Calculator,
  Grid2X2,
  CalendarDays,
  TrendingUp,
];
const pref = {
  dark: false,
  en: false,
  sound: true,
  mode: "classic" as Mode,
  config: defaults,
  goal: 1,
};
const key = "memory.v2";
export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}
function Main() {
  const [p, set] = useState(pref),
    [history, save] = useState<Session[]>([]),
    [ready, loaded] = useState(false),
    [error, warn] = useState(false);
  const [screen, go] = useState("home"),
    [detail, inspect] = useState<Session | null>(null);
  const [run, start] = useState<{
    mode: Mode;
    config: Config;
    date: string;
  } | null>(null);
  const queue = useRef(Promise.resolve());
  useEffect(() => {
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (raw) {
          const data = JSON.parse(raw);
          set(data.p);
          save(data.history);
        }
        loaded(true);
      })
      .catch(() => warn(true));
  }, []);
  useEffect(() => {
    if (ready)
      queue.current = queue.current
        .then(() => AsyncStorage.setItem(key, JSON.stringify({ p, history })))
        .catch(() => warn(true));
  }, [ready, p, history]);
  const { dark, en, sound, mode, goal } = p;
  const tr = (a: string, b: string) => (en ? b : a);
  const names = en
    ? [
        "Classic",
        "Speed",
        "Endless",
        "Reverse",
        "Math",
        "Visual",
        "Daily challenge",
        "Adaptive",
      ]
    : [
        "Классика",
        "На скорость",
        "Без конца",
        "Наоборот",
        "Арифметика",
        "Визуальная",
        "Задание дня",
        "Адаптивная",
      ];
  const desc = en
    ? [
        "Add adjacent numbers from left to right.",
        "Add adjacent numbers. One second less each round, down to 3 s.",
        "Add adjacent numbers until you make 3 mistakes.",
        "Enter the numbers in reverse order.",
        "Apply the displayed operator to each adjacent pair.",
        "Remember the highlighted tiles and tap them in any order.",
        "Add adjacent numbers. The same rows for everyone today.",
        "Add adjacent numbers. Perfect rounds increase length, below 60% shortens it.",
      ]
    : [
        "Сложите соседние числа слева направо.",
        "Складывайте соседние числа. Каждый раунд на секунду короче, до 3 с.",
        "Складывайте соседние числа до трёх ошибок.",
        "Введите числа в обратном порядке.",
        "Выполните указанное действие с каждой парой соседних чисел.",
        "Запомните подсвеченные клетки и отметьте их в любом порядке.",
        "Сложите соседние числа. Сегодня у всех одинаковые ряды.",
        "Складывайте соседние числа. Без ошибок ряд растёт, при точности ниже 60% сокращается.",
      ];
  const m = modes.indexOf(mode),
    c = mode === "daily" ? defaults : p.config;
  const change = (x: Partial<typeof pref>) => set({ ...p, ...x });
  const config = (x: Partial<Config>) =>
    change({ config: { ...p.config, ...x } });
  const bg = dark ? "#121916" : "#ffffff",
    ink = dark ? "#f6faf8" : "#18231f",
    muted = dark ? "#a9b9b1" : "#5f7069",
    paper = bg,
    accent = dark ? "#55df96" : "#10834b",
    soft = dark ? "#293932" : "#edf2ef";
  const ui = { bg, ink, muted, paper, accent, soft, tr };
  const today = day(),
    done = history.filter((h) => h.date === today).length,
    days = streak(new Set(history.map((h) => h.date)));
  const best = Math.max(0, ...history.map((h) => score(h.rows).percent));
  const player = useAudioPlayer(require("./assets/tick.wav"));
  function tick() {
    if (sound) {
      player
        .seekTo(0)
        .then(() => player.play())
        .catch(() => {});
      if (Platform.OS === "android") Vibration.vibrate(15);
    }
  }
  const title = (label: string, size = 22, color = ink) => (
    <Text
      style={{ fontWeight: "500", fontSize: size, color, letterSpacing: -0.45 }}
    >
      {label}
    </Text>
  );
  const sub = (label: string) => (
    <Text style={{ color: muted, fontSize: 14, lineHeight: 20 }}>{label}</Text>
  );
  const card = [s.card, { borderBottomColor: soft }];
  function button(
    label: string,
    f: () => void,
    child: React.ReactNode,
    active = false,
  ) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={f}
        style={({ pressed }) => [
          s.small,
          {
            backgroundColor: active ? soft : paper,
            opacity: pressed ? 0.6 : 1,
          },
        ]}
      >
        {child}
      </Pressable>
    );
  }
  function begin(size = c.size) {
    if (mode !== "daily") config({ size });
    start({ mode, config: { ...c, size }, date: day() });
    go("play");
  }
  const primary = (label: string, f: () => void) => (
    <Pressable
      key={label}
      accessibilityRole="button"
      onPress={f}
      style={({ pressed }) => ({
        alignSelf: "center",
        width: 220,
        maxWidth: "100%",
        height: 52,
        borderRadius: 28,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: pressed ? "#22b865" : "#2ecc71",
      })}
    >
      {title(label, 17, "#092e1b")}
    </Pressable>
  );
  const back = (label: string, to = "home") => (
    <View style={s.row}>
      {button(tr("Назад", "Back"), () => go(to), <ChevronLeft color={ink} />)}
      {title(label, 25)}
    </View>
  );
  const fade = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, {
      toValue: 1,
      duration: 180,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [screen]);
  const stats = [
    [Flame, days, tr("Дней подряд", "Day streak"), "#EE792F"],
    [Target, done + "/" + goal, tr("Цель на день", "Daily goal"), accent],
    [Trophy, best + "%", tr("Рекорд", "Best"), "#D99A16"],
  ] as const;
  const summary = (
    <View style={[card, s.row, { justifyContent: "space-around" }]}>
      {stats.map(([Icon, value, label, color]) => (
        <View key={label} style={{ alignItems: "center", gap: 4 }}>
          <View style={s.row}>
            <Icon size={20} color={color} />
            {title(String(value), 19)}
          </View>
          {sub(label)}
        </View>
      ))}
    </View>
  );
  const sec = tr(" с", " s");
  const example = mode === "reverse" ? [4, 7, 2, 5, 3] : [8, 7, 9, 11];
  const home = (
    <View style={{ alignItems: "center", paddingHorizontal: 6, gap: 26 }}>
      {title(mode === "classic" ? "Memory Training" : names[m], 30)}
      {mode !== "visual" && (
        <View style={{ alignItems: "center", gap: 8 }}>
          {[[3, 5, 2, 7, 4], example].map((line, i) => (
            <View key={i} style={{ flexDirection: "row" }}>
              {line.map((v, j) => (
                <Text
                  key={j}
                  style={{
                    width: 48,
                    textAlign: "center",
                    fontSize: i ? 22 : 34,
                    color: i ? accent : ink,
                  }}
                >
                  {v}
                </Text>
              ))}
            </View>
          ))}
        </View>
      )}
      <Text
        style={{
          textAlign: "center",
          maxWidth: 330,
          color: muted,
          fontSize: 16,
          lineHeight: 24,
        }}
      >
        {mode === "classic" || mode === "daily"
          ? tr(
              "Запомните числа за " +
                c.show +
                " с. Затем сложите соседние числа слева направо. На ответ даётся " +
                c.time +
                " с.",
              "Memorize the numbers in " +
                c.show +
                " s. Then add adjacent pairs from left to right. You have " +
                c.time +
                " s to answer.",
            )
          : desc[m]}
      </Text>
      {primary(tr("Начать", "Start"), () =>
        mode === "daily" ? begin() : go("levels"),
      )}
    </View>
  );
  const levels = (
    <View style={{ alignItems: "center", gap: 16 }}>
      {title(tr("Выберите сложность", "Select difficulty"), 26)}
      {sub(
        mode === "visual"
          ? tr("Количество клеток", "Number of tiles")
          : tr("Количество чисел в ряду", "Numbers per row"),
      )}
      {(en
        ? ["Easy", "Medium", "Hard", "Very hard"]
        : ["Легко", "Средне", "Сложно", "Очень сложно"]
      ).map((label, i) =>
        primary(label + "  ·  " + (i + 4), () => begin(i + 4)),
      )}
      <Pressable
        accessibilityRole="button"
        onPress={() => go("home")}
        style={{ padding: 14 }}
      >
        {title(tr("Назад", "Back"), 16, muted)}
      </Pressable>
    </View>
  );
  const step = (
    label: string,
    value: number,
    min: number,
    max: number,
    update: (n: number) => void,
  ) => (
    <View style={s.row}>
      <View style={{ flex: 1 }}>{sub(label)}</View>
      {button(
        label + " −",
        () => update(Math.max(min, value - 1)),
        title("−"),
        true,
      )}
      {title(String(value), 17)}
      {button(
        label + " +",
        () => update(Math.min(max, value + 1)),
        title("+"),
        true,
      )}
    </View>
  );
  const settings = (
    <>
      {back(tr("Настройки", "Settings"))}
      <View style={card}>
        {title(tr("Тренировка", "Training"), 18)}
        {mode === "daily" &&
          sub(
            tr(
              "В задании дня параметры фиксированы.",
              "Daily challenge uses fixed settings.",
            ),
          )}
        {step(
          tr("Запоминание, с", "Memorize, s"),
          p.config.show,
          1,
          10,
          (show) => config({ show }),
        )}
        {step(tr("Ответ, с", "Answer, s"), p.config.time, 3, 60, (time) =>
          config({ time }),
        )}
        {step(tr("Раунды", "Rounds"), p.config.count, 1, 30, (count) =>
          config({ count }),
        )}
        {step(tr("Цель на день", "Sessions per day"), goal, 1, 10, (goal) =>
          change({ goal }),
        )}
      </View>
      <View style={card}>
        <View style={s.row}>
          {button(
            "RU / EN",
            () => change({ en: !en }),
            title(en ? "RU" : "EN", 16),
            true,
          )}
          {button(
            tr("Тема", "Theme"),
            () => change({ dark: !dark }),
            dark ? <Sun color={accent} /> : <Moon color={accent} />,
            true,
          )}
          {button(
            tr("Звук", "Sound"),
            () => change({ sound: !sound }),
            sound ? <Volume2 color={accent} /> : <VolumeX color={accent} />,
            true,
          )}
        </View>
        {sub(
          tr(
            "Язык · Тема · Звук и вибрация",
            "Language · Theme · Sound and vibration",
          ),
        )}
      </View>
      {primary(tr("Готово", "Done"), () => go("home"))}
    </>
  );
  const choose = (
    <>
      {back(tr("Режимы", "Modes"))}
      {modes.map((id, i) => {
        const Icon = icons[i];
        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            onPress={() => {
              change({ mode: id });
              go("home");
            }}
            style={[...card, s.row]}
          >
            <Icon size={24} color={accent} />
            <View style={{ flex: 1, gap: 5 }}>
              {title(names[i], 18)}
              {sub(desc[i])}
            </View>
            {m === i && <Check color={accent} />}
          </Pressable>
        );
      })}
    </>
  );
  const recent = history.slice(0, 10).reverse();
  const achievements = [
    [history.length > 0, tr("Первый шаг", "First step")],
    [best === 100, tr("Без ошибок", "Perfect")],
    [history.length >= 10, tr("10 тренировок", "10 sessions")],
  ] as const;
  const progress = (
    <>
      {back(tr("Прогресс", "Progress"))}
      {summary}
      <View style={card}>
        {title(tr("Точность", "Accuracy"), 19)}
        {!recent.length ? (
          sub(
            tr(
              "Завершите тренировку, чтобы увидеть график.",
              "Finish a session to see your chart.",
            ),
          )
        ) : (
          <View
            style={[s.row, { height: 120, alignItems: "flex-end", gap: 4 }]}
          >
            {recent.map((h, i) => {
              const n = score(h.rows).percent;
              return (
                <View key={i} style={{ flex: 1, alignItems: "center", gap: 4 }}>
                  <Text style={{ color: ink, fontSize: 11 }}>{n}</Text>
                  <View
                    style={{
                      height: 2 + n,
                      width: "80%",
                      maxWidth: 36,
                      backgroundColor: accent,
                      borderRadius: 6,
                    }}
                  />
                </View>
              );
            })}
          </View>
        )}
      </View>
      <View style={card}>
        {title(tr("Достижения", "Achievements"), 19)}
        {achievements.map(([ok, label]) => (
          <View key={label} style={s.row}>
            <Star
              size={18}
              color={ok ? "#D99A16" : muted}
              fill={ok ? "#FFDD82" : "transparent"}
            />
            {sub(label)}
          </View>
        ))}
      </View>
      {title(tr("История", "History"))}
      {history.map((h, i) => (
        <Pressable
          key={i}
          onPress={() => {
            inspect(h);
            go("review");
          }}
          style={[...card, s.row]}
        >
          <View style={{ flex: 1 }}>
            {title(names[modes.indexOf(h.mode)], 17)}
            {sub(h.date)}
          </View>
          {title(score(h.rows).percent + "%", 20, accent)}
          <ChevronRight color={muted} />
        </Pressable>
      ))}
    </>
  );
  function report(h: Session) {
    const { hits, total, percent } = score(h.rows);
    const visual = h.mode === "visual";
    const misses = Array.from(
      { length: Math.max(...h.rows.map((r) => r.expected.length)) },
      (_, i) =>
        h.rows.filter(
          (r) => i < r.expected.length && r.expected[i] !== r.answers[i],
        ).length,
    );
    return (
      <>
        {back(
          tr("Результат", "Results"),
          screen === "review" ? "progress" : "home",
        )}
        <View style={card}>
          {title(names[modes.indexOf(h.mode)], 17)}
          {title(percent + "%", 42, accent)}
          {sub(hits + " / " + total + tr(" верно", " correct"))}
          {sub(
            tr("Среднее время на раунд", "Average answer time per round") +
              " · " +
              (
                h.rows.reduce((n, r) => n + r.elapsed, 0) / h.rows.length
              ).toFixed(1) +
              sec,
          )}
          {!visual &&
            sub(
              tr("Ошибки по позициям", "Mistakes by position") +
                " · " +
                misses.join(" / "),
            )}
        </View>
        {screen === "finish" &&
          primary(tr("Ещё раз", "Play again"), () => begin())}
        {sub(
          tr(
            "Сверху ваш ответ, снизу верный",
            "Your answer above, correct answer below",
          ),
        )}
        {h.rows.map((r, i) => (
          <View key={i} style={card}>
            {sub(
              "#" +
                (i + 1) +
                "   " +
                (visual
                  ? tr(
                      "Номера клеток слева направо",
                      "Tile numbers in reading order",
                    )
                  : r.line.join(
                      h.mode === "reverse" ? "   " : " " + r.op + " ",
                    )),
            )}
            <View style={s.row}>
              {r.expected.map((v, j) => (
                <View key={j} style={{ flex: 1, alignItems: "center", gap: 6 }}>
                  {title(
                    r.answers[j] === null
                      ? "–"
                      : String(r.answers[j] + Number(visual)),
                    18,
                    r.answers[j] === v
                      ? dark
                        ? "#60DEA7"
                        : "#087A55"
                      : "#EF5369",
                  )}
                  {sub(String(v + Number(visual)))}
                </View>
              ))}
            </View>
          </View>
        ))}
      </>
    );
  }
  const links = [
    ["modes", tr("Режимы", "Modes")],
    ["progress", tr("Прогресс", "Progress")],
    ["settings", tr("Настройки", "Settings")],
  ];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }}>
      <StatusBar barStyle={dark ? "light-content" : "dark-content"} />
      {error &&
        sub(
          tr(
            "Не удалось сохранить или загрузить данные",
            "Could not save or load data",
          ),
        )}
      {(ready || error) && (
        <View
          style={{ flex: 1, width: "100%", maxWidth: 540, alignSelf: "center" }}
        >
          {screen === "play" && run ? (
            <PlayScreen
              {...run}
              ui={ui}
              tick={tick}
              exit={() => go("home")}
              finish={(rows) => {
                const h = { ...run, rows, date: day() };
                save([h, ...history]);
                inspect(h);
                go("finish");
              }}
            />
          ) : (
            <>
              <ScrollView
                showsVerticalScrollIndicator={false}
                key={screen}
                contentContainerStyle={{
                  padding: 22,
                  flexGrow: 1,
                  justifyContent:
                    screen === "home" || screen === "levels"
                      ? "center"
                      : "flex-start",
                }}
              >
                <Animated.View style={{ gap: 12, opacity: fade }}>
                  {screen === "home"
                    ? home
                    : screen === "levels"
                      ? levels
                      : screen === "settings"
                        ? settings
                        : screen === "modes"
                          ? choose
                          : screen === "progress"
                            ? progress
                            : detail && report(detail)}
                </Animated.View>
              </ScrollView>
              {screen === "home" && (
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "center",
                    paddingBottom: 12,
                    flexWrap: "wrap",
                  }}
                >
                  {links.map(([id, label]) => (
                    <Pressable
                      key={id}
                      accessibilityRole="button"
                      onPress={() => go(id)}
                      style={{ padding: 13 }}
                    >
                      {title(label, 15, muted)}
                    </Pressable>
                  ))}
                </View>
              )}
            </>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  small: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  card: { paddingVertical: 14, borderBottomWidth: 1, gap: 14 },
});
