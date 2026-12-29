import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { KeyRound, PencilLine, Trash2 } from "lucide-react-native";
import { listingCopy, requestKinds, validRequest, type RequestKind } from "../../../shared/listing-requests";
import { supabase } from "../supabase";
import type { Locale } from "../types";

const icons = { claim: KeyRound, edit: PencilLine, remove: Trash2 };

export function UnclaimedListing({ businessId, locale, dark }: { businessId: string; locale: Locale; dark: boolean }) {
  const t = listingCopy[locale];
  const [kind, setKind] = useState<RequestKind | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState("");
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");
  const color = dark ? "#f8f4fc" : "#211529";
  const ink = { color };
  function reset() {
    setKind(null);
    setEmail("");
    setDetails("");
    setError("");
    setSent(false);
  }
  async function send() {
    if (pending || !kind) return;
    if (!validRequest(email, details)) return setError(t.invalid);
    setPending(true);
    setError("");
    try {
      const result = await supabase.from("business_listing_requests").insert({
        business_id: businessId, kind, email: email.trim(), details: details.trim(),
      });
      if (result.error) throw result.error;
      setSent(true);
      setDetails("");
      setEmail("");
    } catch {
      setError(t.error);
    } finally {
      setPending(false);
    }
  }
  return <View style={[s.panel, { backgroundColor: dark ? "#34273e" : "#f4eff7" }]}>
    <Text accessibilityRole="header" style={[s.title, ink]}>{sent ? t.received : kind ? t[kind] : t.badge}</Text>
    <Text style={[s.body,ink]}>{sent ? t.next : kind ? t.prompts[kind] : t.notice}</Text>
    {!kind && requestKinds.map(key => {
      const Icon = icons[key];
      return <Pressable key={key} accessibilityRole="button" style={[s.button, key === "claim" && s.primary]} onPress={() => setKind(key)}>
        <Icon size={16} color={key === "claim" ? "#211529" : color} />
        <Text style={[s.label, key === "claim" ? s.primaryText : ink]}>{t[key]}</Text>
      </Pressable>;
    })}
    {kind && !sent && <>
      {kind === "claim" && <Text style={[s.body,ink]}>{t.invite}</Text>}
      <Text style={[s.title,ink]}>{t.email}</Text>
      <TextInput accessibilityLabel={t.email} autoCapitalize="none" autoCorrect={false} autoComplete="email"
        style={[s.input,ink]} value={email} onChangeText={setEmail} maxLength={254} editable={!pending} keyboardType="email-address" />
      <Text style={[s.title,ink]}>{t.details}</Text>
      <TextInput accessibilityLabel={t.details} multiline textAlignVertical="top" style={[s.input,ink,{minHeight:100}]}
        value={details} onChangeText={setDetails} maxLength={1200} editable={!pending} />
      <Text style={[s.body,ink]}>{t.privacy}</Text>
      {error ? <Text accessibilityRole="alert" style={[s.title,ink]}>{error}</Text> : null}
      <Pressable accessibilityRole="button" style={[s.button,s.primary]} disabled={pending} onPress={send}>
        <Text style={[s.label,s.primaryText]}>{pending ? t.busy : t.send}</Text>
      </Pressable>
    </>}
    {kind && <Pressable accessibilityRole="button" style={s.button} disabled={pending} onPress={reset}>
      <Text style={[s.label,ink]}>{sent ? t.done : t.cancel}</Text>
    </Pressable>}
  </View>;
}

const s = StyleSheet.create({
  panel: { padding: 15, borderRadius: 18, gap: 8 },
  body: { fontSize: 14, lineHeight: 20 },
  title: { fontWeight: "700", fontSize: 15 },
  input: { borderWidth: 1, borderColor: "#9885a3", borderRadius: 12, padding: 10, fontSize: 16, minHeight: 44 },
  button: { minHeight: 44, paddingHorizontal: 12, paddingVertical: 10, gap: 7, alignItems: "center", justifyContent: "center", flexDirection: "row", borderRadius: 22 },
  primary: { backgroundColor: "#ffd54d" },
  primaryText: { color: "#211529" },
  label: { fontSize: 14, fontWeight: "700", textAlign: "center", flexShrink: 1 },
});
