import { useEffect, useRef, useState } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import type { GroundedAnswer } from "../../../shared/mobile-search";
import { fetchGoogleSearch, type SearchInput } from "../smart-search";
import { BrandPressable } from "./brand-motion";

function openSource(url: string) {
  if (/^https:\/\//i.test(url)) void Linking.openURL(url).catch(() => {});
}

export function GoogleSearchResults({ input, place, dark }: { input: SearchInput; place: string; dark: boolean }) {
  const [answer, setAnswer] = useState<GroundedAnswer>();
  const [pending, setPending] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => { request.current?.abort(); request.current = null; }, []);
  const uk = input.locale === "uk";
  const text = { color: dark ? "#F5F0F7" : "#211529" };
  async function search() {
    if (request.current || !place) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    const timer = setTimeout(() => controller.abort(), 40000);
    try {
      const result = await fetchGoogleSearch(input, controller.signal);
      if (request.current === controller) setAnswer(result);
    } catch {
      if (request.current === controller) setAnswer({ status: "error" });
    } finally {
      clearTimeout(timer);
      if (request.current === controller) { request.current = null; setPending(false); }
    }
  }
  return <View style={[styles.panel, { backgroundColor: dark ? "#281D30" : "#F1EBF5" }]}>
    {!place ? <Text style={text}>{uk ? "Виберіть місто для пошуку в Google." : "Choose a city to search Google."}</Text>
      : (!answer || answer.status === "error") && <BrandPressable accessibilityRole="button" disabled={pending} onPress={search} style={styles.button}>
        <Text style={styles.buttonText}>{pending ? (uk ? "Шукаємо… " : "Searching… ") + input.query
          : (uk ? "Шукати в Google" : "Search Google") + " · " + place}</Text>
      </BrandPressable>}
    {answer?.status === "found" && <>
      <Text accessibilityRole="header" style={[styles.heading, text]}>{uk ? "Результати з Google" : "Results from Google"} · {place}</Text>
      {answer.results.map((row, index) => <View key={index} style={styles.result}>
        <Text style={text}>{row.text.split(/\s*\|\s*/).join(" · ")}</Text>
        {row.sources.map(source => <Text key={source.href} accessibilityRole="link" style={[styles.link, text]}
          onPress={() => openSource(source.href)}>{source.label} ↗</Text>)}
      </View>)}
    </>}
    {answer && answer.status !== "found" && <Text style={text}>{uk ? "Немає підтвердженої відповіді. Можна запитати у спільноти." : "No verified answer. Try asking the community."}</Text>}
    {answer && "suggestions" in answer && <WebView
      accessibilityLabel={uk ? "Підказки Google" : "Google search suggestions"}
      source={{ html: '<meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data: https:">' + answer.suggestions }}
      javaScriptEnabled={false} domStorageEnabled={false} allowFileAccess={false} originWhitelist={["*"]}
      onOpenWindow={event => openSource(event.nativeEvent.targetUrl)}
      onShouldStartLoadWithRequest={event => {
        if (event.url === "about:blank" || event.url.startsWith("data:text/html")) return true;
        openSource(event.url); return false;
      }}
      style={styles.suggestions} />}
  </View>;
}

const styles = StyleSheet.create({
  panel: { padding: 16, marginHorizontal: 12, gap: 12, borderRadius: 20 },
  heading: { fontSize: 17, fontWeight: "800" },
  button: { minHeight: 44, justifyContent: "center", alignItems: "center", backgroundColor: "#FFD54D", borderRadius: 24, paddingHorizontal: 14 },
  buttonText: { color: "#211529", fontWeight: "800" },
  result: { gap: 6 },
  link: { textDecorationLine: "underline", paddingVertical: 4 },
  suggestions: { height: 78, flex: 0, backgroundColor: "transparent" },
});
