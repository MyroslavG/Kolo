import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Pressable,
  Text,
  TextInput,
  StyleSheet,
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
  const [open, setOpen] = useState(false);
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
  function closePanel() {
    Keyboard.dismiss();
    setOpen(false);
    setRating(0);
    setBody("");
    setMessage("");
  }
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
              .insert({
                business_id: businessId,
                rating,
                body: body.trim() || null,
              });
      if (result.error) {
        setMessage(result.error.code === "23505" ? t.duplicate : t.error);
        return;
      }
      closePanel();
      setLoading(true);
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
  const muted = dark ? "#c4b8cc" : "#65566e";
  const line = dark ? "#493c50" : "#ddd5e1";
  const actionLabel = mine
    ? open
      ? t.close
      : t.write
    : open
      ? t.cancel
      : t.add;
  return (
    <View
      style={{
        borderRadius: 20,
        paddingHorizontal: 18,
        paddingVertical: 10,
        backgroundColor: dark ? "#2a2033" : "#f3eef6",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
        }}
      >
        <Text
          accessibilityRole="header"
          style={{ color: ink, fontSize: 21, fontWeight: "800" }}
        >
          {t.title}
        </Text>
        {loading ? (
          <ActivityIndicator color={accent} />
        ) : (
          !failed && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={userId ? actionLabel : t.signIn}
              accessibilityState={
                userId ? { expanded: open, disabled: busy } : undefined
              }
              disabled={busy}
              onPress={() => {
                if (!userId) onSignIn();
                else if (open) closePanel();
                else setOpen(true);
              }}
              style={{ minHeight: 44, justifyContent: "center" }}
            >
              <Text style={{ color: accent, fontWeight: "700" }}>
                {actionLabel}
              </Text>
            </Pressable>
          )
        )}
      </View>
      {!loading &&
        (failed ? (
          <>
            <Text style={{ color: ink }}>{t.error}</Text>
            {button(t.retry, () => setRefresh((n) => n + 1))}
          </>
        ) : (
          <>
            {open &&
              userId &&
              (mine ? (
                <View>
                  {mine.status === "approved" ? (
                    <Text style={{ color: muted }}>{t.approved}</Text>
                  ) : (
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
                </View>
              ) : (
                <View style={{ gap: 6, paddingVertical: 6 }}>
                  <View
                    accessibilityRole="radiogroup"
                    accessibilityLabel={t.rating}
                    style={{ flexDirection: "row" }}
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Pressable
                        key={n}
                        accessibilityRole="radio"
                        accessibilityState={{
                          checked: rating === n,
                          disabled: busy,
                        }}
                        accessibilityLabel={t.rating + " " + n + "/5"}
                        disabled={busy}
                        onPress={() => setRating(n)}
                        style={{
                          width: 44,
                          height: 44,
                          justifyContent: "center",
                          alignItems: "center",
                        }}
                      >
                        <Text style={{ color: accent, fontSize: 30 }}>
                          {n <= rating ? "★" : "☆"}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  <TextInput
                    accessibilityLabel={t.body}
                    placeholder={t.body}
                    placeholderTextColor={muted}
                    editable={!busy}
                    multiline
                    maxLength={reviewLimit}
                    textAlignVertical="top"
                    value={body}
                    onChangeText={setBody}
                    style={{
                      color: ink,
                      backgroundColor: dark ? "#1a141e" : "#fff",
                      minHeight: 64,
                      padding: 12,
                      borderRadius: 12,
                    }}
                  />
                  {button(t.submit, () => void save(), busy || !rating)}
                </View>
              ))}
            {(message || (mine && mine.status !== "approved")) && (
              <Text
                accessibilityLiveRegion="polite"
                style={{ color: muted, paddingVertical: 4 }}
              >
                {message || (mine && t[mine.status])}
              </Text>
            )}
            {!rows.length && !mine && !open && (
              <Text style={{ color: muted, paddingBottom: 4 }}>{t.empty}</Text>
            )}
            {rows.slice(0, limit).map((row) => (
              <View
                key={row.id}
                style={{
                  gap: 4,
                  paddingVertical: 10,
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderColor: line,
                }}
              >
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
            {rows.length > limit &&
              button(t.more, () => setLimit((n) => n + 10))}
          </>
        ))}
    </View>
  );
}
