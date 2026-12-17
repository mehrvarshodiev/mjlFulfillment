import { useState } from "react";
import { ActivityIndicator, Linking, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import type { WebViewNavigation } from "react-native-webview";
import Constants from "expo-constants";
import { colors } from "./theme";

const SITE_URL = String(Constants.expoConfig?.extra?.siteUrl || "https://mjlfulfillment.vercel.app");
const SITE_HOST = new URL(SITE_URL).hostname;
const AUTH_HOSTS = new Set(["accounts.google.com", "oauth.telegram.org", "telegram.org", "t.me"]);

type SiteWebViewProps = { path: string };

export function SiteWebView({ path }: SiteWebViewProps) {
  const [failed, setFailed] = useState(false);
  const uri = `${SITE_URL}${path}`;

  function handleNavigation(request: WebViewNavigation) {
    const target = new URL(request.url);
    if (target.protocol === "tel:" || target.protocol === "mailto:") return true;
    if (target.protocol !== "https:" && target.protocol !== "about:") return false;
    if (target.hostname === SITE_HOST || AUTH_HOSTS.has(target.hostname)) return true;
    void Linking.openURL(request.url).catch(() => undefined);
    return false;
  }

  if (failed) {
    return (
      <View style={styles.error}>
        <Text style={styles.errorTitle}>Не удалось загрузить страницу</Text>
        <Text style={styles.errorText}>Проверьте интернет и попробуйте ещё раз.</Text>
        <Text style={styles.retry} onPress={() => setFailed(false)}>Повторить</Text>
      </View>
    );
  }

  return (
    <WebView
      source={{ uri }}
      originWhitelist={["https://*"]}
      sharedCookiesEnabled
      thirdPartyCookiesEnabled
      javaScriptEnabled
      domStorageEnabled
      setSupportMultipleWindows={false}
      startInLoadingState
      onError={() => setFailed(true)}
      onHttpError={(event) => {
        if (event.nativeEvent.statusCode >= 500) setFailed(true);
      }}
      onShouldStartLoadWithRequest={handleNavigation}
      renderLoading={() => (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} size="large" />
        </View>
      )}
      style={styles.webview}
    />
  );
}

const styles = StyleSheet.create({
  webview: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  error: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28, backgroundColor: colors.background },
  errorTitle: { color: colors.text, fontSize: 18, fontWeight: "700", textAlign: "center" },
  errorText: { color: colors.muted, marginTop: 10, textAlign: "center" },
  retry: { color: colors.accent, fontWeight: "700", marginTop: 20, padding: 12 },
});
