import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  reviewColumns,
  reviewLimit,
  reviewsCopy,
  type BusinessReview,
} from "../../../shared/business-reviews";
import { supabase } from "../supabase";

export function BusinessReviews({
  businessId,
  userId,
  locale,
  dark,
  onSignIn,
  revision,
}: {
  businessId: string;
  userId?: string;
  locale: "uk" | "en";
  dark: boolean;
  onSignIn: () => void;
  revision: number;
}) {
  const t = reviewsCopy[locale],
    ink = dark ? "#f9f6fc" : "#211529",
    accent = dark ? "#ffd54d" : "#563963";
  const [rows, setRows] = useState<BusinessReview[]>([]),
    [mine, setMine] = useState<BusinessReview | null>(null);
  const [limit, setLimit] = useState(10),
    [loading, setLoading] = useState(true),
    [failed, setFailed] = useState(false),
    [busy, setBusy] = useState(false);
  const [rating, setRating] = useState(0),
    [body, setBody] = useState(""),
    [message, setMessage] = useState(""),
    [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let current = true;
    setLoading(true);
    setFailed(false);
    async function load() {
      try {
        const [list, own] = await Promise.all([
          supabase
            .from("business_reviews")
            .select(reviewColumns)
            .eq("business_id", businessId)
            .eq("status", "approved")
            .order("created_at", { ascending: false })
            .order("id")
            .limit(limit + 1),
          userId
            ? supabase
                .from("business_reviews")
                .select(reviewColumns)
                .eq("business_id", businessId)
                .eq("author_id", userId)
                .maybeSingle()
            : null,
        ]);
        if (list.error || own?.error) throw new Error();
        if (current) {
          setRows(list.data ?? []);
          setMine(own?.data ?? null);
        }
      } catch {
        if (current) setFailed(true);
      } finally {
        if (current) setLoading(false);
      }
    }
    void load();
    return () => {
      current = false;
    };
  }, [businessId, userId, limit, refresh, revision]);
  async function save(remove = false) {
    if (busy || !userId || (!remove && !rating)) return;
    setBusy(true);
    setMessage("");
    try {
      const result =
        remove && mine
          ? await supabase
              .from("business_reviews")
              .delete()
              .eq("id", mine.id)
              .select("id")
              .single()
          : await supabase
              .from("business_reviews")
              .insert({ business_id: businessId, rating, body: body.trim() || null });
      if (result.error) {
        setMessage(result.error.code === "23505" ? t.duplicate : t.error);
        return;
      }
      setRating(0);
      setBody("");
      setRefresh((n) => n + 1);
    } catch {
      setMessage(t.error);
    } finally {
      setBusy(false);
    }
  }
  function button(label: string, action: () => void, disabled = false) {
    return (
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={action}
        style={{
          minHeight: 44,
          justifyContent: "center",
          alignSelf: "flex-start",
          opacity: disabled ? 0.45 : 1,
        }}
      >
        <Text style={{ color: accent, fontWeight: "700" }}>{label}</Text>
      </Pressable>
    );
  }
  return (
    <View
      style={{
        borderRadius: 20,
        padding: 18,
        gap: 12,
        backgroundColor: dark ? "#2a2033" : "#f3eef6",
      }}
    >
      <Text
        accessibilityRole="header"
        style={{ color: ink, fontSize: 23, fontWeight: "800" }}
      >
        {t.title}
      </Text>
      {loading ? (
        <ActivityIndicator color={accent} />
      ) : failed ? (
        <>
          <Text style={{ color: ink }}>{t.error}</Text>
          {button(t.retry, () => setRefresh((n) => n + 1))}
        </>
      ) : (
        <>
          {!rows.length && <Text style={{ color: ink }}>{t.empty}</Text>}
          {rows.slice(0, limit).map((row) => (
            <View key={row.id} style={{ gap: 4 }}>
              <Text
                accessibilityLabel={t.rating + " " + row.rating + "/5"}
                style={{ color: accent }}
              >
                {"★".repeat(row.rating)}
                {"☆".repeat(5 - row.rating)}
              </Text>
              {row.body && <Text style={{ color: ink }}>{row.body}</Text>}
            </View>
          ))}
          {rows.length > limit && button(t.more, () => setLimit((n) => n + 10))}
          {!userId ? (
            button(t.signIn, onSignIn)
          ) : mine ? (
            <>
              <Text style={{ color: ink }}>{t[mine.status]}</Text>
              {mine.status !== "approved" && (
                <Text style={{ color: ink }}>
                  {mine.rating}/5{mine.body && ` · ${mine.body}`}
                </Text>
              )}
              {button(
                t.remove,
                () =>
                  Alert.alert(t.confirmRemove, undefined, [
                    { text: t.cancel, style: "cancel" },
                    {
                      text: t.remove,
                      style: "destructive",
                      onPress: () => void save(true),
                    },
                  ]),
                busy,
              )}
            </>
          ) : (
            <>
              <Text style={{ color: ink, fontWeight: "700" }}>{t.write}</Text>
              <View style={{ flexDirection: "row" }}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Pressable
                    key={n}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: rating === n }}
                    accessibilityLabel={t.rating + " " + n + "/5"}
                    onPress={() => setRating(n)}
                    style={{
                      width: 44,
                      height: 44,
                      justifyContent: "center",
                      alignItems: "center",
                    }}
                  >
                    <Text style={{ color: accent, fontSize: 31 }}>
                      {n <= rating ? "★" : "☆"}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <TextInput
                accessibilityLabel={t.body}
                placeholder={t.body}
                placeholderTextColor={dark ? "#bfb2c8" : "#64566d"}
                multiline
                maxLength={reviewLimit}
                textAlignVertical="top"
                value={body}
                onChangeText={setBody}
                style={{
                  color: ink,
                  backgroundColor: dark ? "#1a141e" : "#fff",
                  minHeight: 90,
                  padding: 12,
                  borderRadius: 12,
                }}
              />
              <Text style={{ color: ink }}>{t.notice}</Text>
              {button(
                t.submit,
                () => void save(),
                busy || !rating,
              )}
            </>
          )}
        </>
      )}
      {!!message && (
        <Text accessibilityLiveRegion="polite" style={{ color: ink }}>
          {message}
        </Text>
      )}
    </View>
  );
}
