import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { SiteWebView } from "../src/site-webview";
import { useAppLanguage } from "../src/use-app-language";
import { colors } from "../src/theme";

export default function RequestScreen() {
  const router = useRouter();
  const { language, t } = useAppLanguage();
  const prefix = language === "en" ? "/en" : "";
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}><Text style={styles.back}>‹ {t("back")}</Text></Pressable>
        <Text style={styles.title}>{t("requestTitle")}</Text>
        <View style={styles.spacer} />
      </View>
      <SiteWebView path={`${prefix}/contacts?source=mobile`} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { height: 54, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: colors.border },
  back: { color: colors.accent, fontWeight: "700", fontSize: 14 },
  title: { color: colors.text, fontSize: 14, fontWeight: "800" },
  spacer: { width: 40 },
});
