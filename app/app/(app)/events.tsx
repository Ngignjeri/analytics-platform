import { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/context/AuthContext";
import { api, type EventsResponse } from "@/api/client";
import { formatCurrencyCents, formatDateShort } from "@/lib/format";
import { colors, radius, spacing, typography } from "@/theme";

type Row = EventsResponse["data"][number];

export default function EventsScreen() {
  const { token } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    setError(null);
    try {
      const res = await api.events.list(token, 100);
      setRows(res.data);
    } catch (e) {
      setError((e as { message?: string })?.message || "Failed to load events");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  return (
    <View style={styles.screen}>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <FlatList
        data={rows}
        keyExtractor={(r) => String(r.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.text} />}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.category}>{item.category}</Text>
              <Text style={styles.meta}>
                {formatDateShort(item.occurredAt)} · {item.channel} ·{" "}
                {item.customerEmailMasked || "anonymous"}
              </Text>
            </View>
            <Text
              style={[
                styles.amount,
                { color: item.amountCents < 0 ? colors.danger : colors.success },
              ]}
            >
              {formatCurrencyCents(item.amountCents, item.currency)}
            </Text>
          </View>
        )}
        ListEmptyComponent={
          !loading ? <Text style={styles.empty}>No events yet. Seed the demo data.</Text> : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.lg, gap: spacing.sm },
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    gap: spacing.md,
  },
  category: { ...typography.body, color: colors.text, fontWeight: "600" },
  meta: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  amount: { ...typography.body, fontWeight: "700" },
  error: { ...typography.body, color: colors.danger, padding: spacing.md },
  empty: { ...typography.body, color: colors.textMuted, textAlign: "center", padding: spacing.lg },
});
