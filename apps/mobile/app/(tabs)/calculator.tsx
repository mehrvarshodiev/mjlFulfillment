import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Constants from "expo-constants";
import { useAppLanguage } from "../../src/use-app-language";
import { colors } from "../../src/theme";

type Packaging = "standard" | "protective" | "custom";
type Model = "FBO" | "FBS";
type Estimate = { total: number; lines: Array<{ key: string; amount: number }> };

const SITE_URL = String(Constants.expoConfig?.extra?.siteUrl || "https://mjlfulfillment.vercel.app");

function Choice({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress} style={[styles.choice, active && styles.choiceActive]}><Text style={[styles.choiceText, active && styles.choiceTextActive]}>{label}</Text></Pressable>;
}

function Toggle({ label, value, onPress }: { label: string; value: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress} style={styles.toggleRow}><Text style={styles.toggleLabel}>{label}</Text><View style={[styles.toggle, value && styles.toggleOn]}><View style={[styles.toggleKnob, value && styles.toggleKnobOn]} /></View></Pressable>;
}

export default function CalculatorScreen() {
  const router = useRouter();
  const { t, language } = useAppLanguage();
  const [units, setUnits] = useState(500);
  const [storageDays, setStorageDays] = useState(7);
  const [model, setModel] = useState<Model>("FBO");
  const [packaging, setPackaging] = useState<Packaging>("standard");
  const [marking, setMarking] = useState(false);
  const [pickup, setPickup] = useState(false);
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const validUnits = Number.isInteger(units) && units >= 50 && units <= 10_000 && units % 50 === 0;
  const formatter = useMemo(() => new Intl.NumberFormat(language === "en" ? "en-US" : "ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }), [language]);

  useEffect(() => {
    if (!validUnits || storageDays < 0 || storageDays > 60) {
      setEstimate(null);
      setError(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError(false);
    const timer = setTimeout(() => {
      fetch(`${SITE_URL}/api/quote`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ marketplace: "both", model, units, packaging, marking, storageDays, pickup }),
      })
        .then(async (response) => {
          if (!response.ok) throw new Error("quote_failed");
          const data = await response.json() as { estimate?: Estimate };
          if (!data.estimate || typeof data.estimate.total !== "number") throw new Error("invalid_quote");
          if (active) setEstimate(data.estimate);
        })
        .catch(() => { if (active) setError(true); })
        .finally(() => { if (active) setLoading(false); });
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [validUnits, units, storageDays, model, packaging, marking, pickup]);

  function changeUnits(delta: number) {
    setUnits((value) => Math.max(50, Math.min(10_000, value + delta * 50)));
  }

  function changeDays(delta: number) {
    setStorageDays((value) => Math.max(0, Math.min(60, value + delta)));
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.eyebrow}>MJL FULFILLMENT</Text>
        <Text style={styles.title}>{t("calculatorTitle")}</Text>
        <Text style={styles.subtitle}>{t("demo")}</Text>

        <View style={styles.card}>
          <Text style={styles.label}>{t("units")}</Text>
          <View style={styles.stepper}>
            <Pressable onPress={() => changeUnits(-1)} style={styles.stepButton}><Text style={styles.stepText}>−</Text></Pressable>
            <TextInput value={String(units)} onChangeText={(value) => setUnits(Number(value.replace(/[^0-9]/g, "")) || 0)} keyboardType="number-pad" style={styles.valueInput} />
            <Pressable onPress={() => changeUnits(1)} style={styles.stepButton}><Text style={styles.stepText}>+</Text></Pressable>
          </View>
          <Text style={styles.hint}>{t("minUnits")}</Text>

          <Text style={styles.label}>{t("model")}</Text>
          <View style={styles.choices}><Choice label={t("fbo")} active={model === "FBO"} onPress={() => setModel("FBO")} /><Choice label={t("fbs")} active={model === "FBS"} onPress={() => setModel("FBS")} /></View>

          <Text style={styles.label}>{t("packageType")}</Text>
          <View style={styles.choices}>
            <Choice label={t("standard")} active={packaging === "standard"} onPress={() => setPackaging("standard")} />
            <Choice label={t("protective")} active={packaging === "protective"} onPress={() => setPackaging("protective")} />
            <Choice label={t("custom")} active={packaging === "custom"} onPress={() => setPackaging("custom")} />
          </View>

          <Text style={styles.label}>{t("storageDays")}</Text>
          <View style={styles.stepper}>
            <Pressable onPress={() => changeDays(-1)} style={styles.stepButton}><Text style={styles.stepText}>−</Text></Pressable>
            <Text style={styles.valueText}>{storageDays}</Text>
            <Pressable onPress={() => changeDays(1)} style={styles.stepButton}><Text style={styles.stepText}>+</Text></Pressable>
          </View>
          <Toggle label={t("marking")} value={marking} onPress={() => setMarking((value) => !value)} />
          <Toggle label={t("pickup")} value={pickup} onPress={() => setPickup((value) => !value)} />
        </View>

        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>{t("total")}</Text>
          {loading ? <ActivityIndicator color={colors.accent} style={styles.spinner} /> : <Text style={styles.total}>{estimate ? formatter.format(estimate.total) : "—"}</Text>}
          {error ? <Text style={styles.error}>{t("quoteError")}</Text> : null}
          <Text style={styles.disclaimer}>{t("demo")}</Text>
          <Text onPress={() => router.push("/request")} style={styles.cta}>{t("requestQuote")} →</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 36 },
  eyebrow: { color: colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 1.4 },
  title: { color: colors.text, fontSize: 27, fontWeight: "800", marginTop: 10 },
  subtitle: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 8, marginBottom: 18 },
  card: { backgroundColor: colors.surface, borderRadius: 20, borderWidth: 1, borderColor: colors.border, padding: 18 },
  label: { color: colors.text, fontSize: 13, fontWeight: "700", marginTop: 18, marginBottom: 9 },
  stepper: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.background, borderRadius: 13, borderWidth: 1, borderColor: colors.border, padding: 6 },
  stepButton: { width: 42, height: 42, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceRaised },
  stepText: { color: colors.text, fontSize: 24, lineHeight: 28 },
  valueInput: { flex: 1, color: colors.text, fontSize: 18, fontWeight: "800", textAlign: "center", padding: 6 },
  valueText: { color: colors.text, fontSize: 18, fontWeight: "800" },
  hint: { color: colors.muted, fontSize: 10, marginTop: 6 },
  choices: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  choice: { flex: 1, minWidth: 76, paddingVertical: 11, paddingHorizontal: 10, borderRadius: 11, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background, alignItems: "center" },
  choiceActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  choiceText: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  choiceTextActive: { color: colors.accent },
  toggleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 13, borderTopWidth: 1, borderTopColor: colors.border, marginTop: 5 },
  toggleLabel: { color: colors.text, fontSize: 13, fontWeight: "600" },
  toggle: { width: 44, height: 25, borderRadius: 20, backgroundColor: colors.border, padding: 3, justifyContent: "center" },
  toggleOn: { backgroundColor: colors.accent },
  toggleKnob: { width: 19, height: 19, borderRadius: 10, backgroundColor: colors.text },
  toggleKnobOn: { alignSelf: "flex-end" },
  totalCard: { backgroundColor: colors.surfaceRaised, borderRadius: 20, padding: 20, marginTop: 16, borderWidth: 1, borderColor: colors.border },
  totalLabel: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  total: { color: colors.text, fontSize: 30, fontWeight: "900", marginTop: 8 },
  spinner: { marginTop: 14, alignSelf: "flex-start" },
  error: { color: colors.danger, fontSize: 12, marginTop: 8 },
  disclaimer: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 12 },
  cta: { color: colors.accent, fontSize: 14, fontWeight: "800", marginTop: 18, paddingVertical: 8 },
});
