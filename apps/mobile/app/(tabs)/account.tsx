import { SafeAreaView } from "react-native-safe-area-context";
import { SiteWebView } from "../../src/site-webview";
import { useAppLanguage } from "../../src/i18n";
import { colors } from "../../src/theme";
import { StyleSheet } from "react-native";

export default function AccountScreen() {
  const { language } = useAppLanguage();
  const prefix = language === "en" ? "/en" : "";
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <SiteWebView path={`${prefix}/login?source=mobile`} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.background } });
