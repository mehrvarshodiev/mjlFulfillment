import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useAppLanguage } from "../../src/use-app-language";
import { colors } from "../../src/theme";

function ActionButton({ label, onPress, secondary = false }: { label: string; onPress: () => void; secondary?: boolean }) {
  return (
    <Text onPress={onPress} style={[styles.button, secondary && styles.secondaryButton, secondary && styles.secondaryText]}>
      {label}
    </Text>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const { language, setLanguage, t } = useAppLanguage();
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.logo}><Text style={styles.logoText}>MJL</Text></View>
          <View style={styles.brand}><Text style={styles.brandName}>MJL FULFILLMENT</Text><Text style={styles.brandSub}>MARKETPLACE LOGISTICS</Text></View>
          <View style={styles.language}>
            <Text onPress={() => setLanguage("ru")} style={[styles.langText, language === "ru" && styles.langActive]}>RU</Text>
            <Text style={styles.langDivider}>/</Text>
            <Text onPress={() => setLanguage("en")} style={[styles.langText, language === "en" && styles.langActive]}>EN</Text>
          </View>
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>{t("badge")}</Text>
          <Text style={styles.title}>{t("heroTitle")}</Text>
          <Text style={styles.description}>{t("heroText")}</Text>
          <ActionButton label={t("calculate")} onPress={() => router.push("/(tabs)/calculator")} />
          <ActionButton label={t("request")} secondary onPress={() => router.push("/request")} />
          <View style={styles.heroMeta}><Text style={styles.metaDot}>●</Text><Text style={styles.metaText}>WB</Text><Text style={styles.metaDot}>●</Text><Text style={styles.metaText}>OZON</Text><Text style={styles.metaDot}>●</Text><Text style={styles.metaText}>FBO / FBS</Text></View>
        </View>

        <Text style={styles.sectionTitle}>{t("services")}</Text>
        <View style={styles.serviceCard}><Text style={styles.serviceIcon}>01</Text><View style={styles.serviceCopy}><Text style={styles.serviceTitle}>{t("receiving")}</Text><Text style={styles.serviceText}>Контроль количества и состояния товара при поступлении.</Text></View></View>
        <View style={styles.serviceCard}><Text style={styles.serviceIcon}>02</Text><View style={styles.serviceCopy}><Text style={styles.serviceTitle}>{t("packaging")}</Text><Text style={styles.serviceText}>Подготовка товара по требованиям маркетплейсов.</Text></View></View>
        <View style={styles.serviceCard}><Text style={styles.serviceIcon}>03</Text><View style={styles.serviceCopy}><Text style={styles.serviceTitle}>{t("dispatch")}</Text><Text style={styles.serviceText}>Подготовка и передача поставок на маркетплейсы.</Text></View></View>
        <Text style={styles.footer}>MJL Fulfillment · {new Date().getFullYear()}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 36 },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 24 },
  logo: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  logoText: { color: colors.text, fontWeight: "900", fontSize: 15 },
  brand: { marginLeft: 10, flex: 1 },
  brandName: { color: colors.text, fontSize: 13, fontWeight: "800", letterSpacing: 1 },
  brandSub: { color: colors.muted, fontSize: 9, letterSpacing: 1.2, marginTop: 3 },
  language: { flexDirection: "row", alignItems: "center", gap: 5 },
  langText: { color: colors.muted, fontSize: 12, fontWeight: "700", padding: 5 },
  langActive: { color: colors.accent },
  langDivider: { color: colors.border },
  hero: { backgroundColor: colors.surface, borderRadius: 24, borderWidth: 1, borderColor: colors.border, padding: 22, marginBottom: 28 },
  eyebrow: { color: colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 1.4 },
  title: { color: colors.text, fontSize: 29, lineHeight: 35, fontWeight: "800", marginTop: 15 },
  description: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 12, marginBottom: 22 },
  button: { backgroundColor: colors.accent, color: "#171717", fontSize: 14, fontWeight: "800", textAlign: "center", overflow: "hidden", borderRadius: 13, paddingVertical: 15, marginBottom: 10 },
  secondaryButton: { backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.border },
  secondaryText: { color: colors.text },
  heroMeta: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10 },
  metaDot: { color: colors.blue, fontSize: 8 },
  metaText: { color: colors.muted, fontSize: 10, fontWeight: "700" },
  sectionTitle: { color: colors.text, fontSize: 20, fontWeight: "800", marginBottom: 14 },
  serviceCard: { flexDirection: "row", backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 10, alignItems: "center" },
  serviceIcon: { color: colors.accent, fontWeight: "900", fontSize: 18, marginRight: 15 },
  serviceCopy: { flex: 1 },
  serviceTitle: { color: colors.text, fontSize: 14, fontWeight: "700" },
  serviceText: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 5 },
  footer: { color: colors.muted, textAlign: "center", marginTop: 24, fontSize: 11 },
});
