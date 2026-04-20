import { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatCard } from "@/components/StatCard";
import { Sparkline } from "@/components/Sparkline";
import { BarChart } from "@/components/BarChart";
import { useAuth } from "@/context/AuthContext";
import { api, type BucketResponse, type OverviewResponse } from "@/api/client";
import { formatCurrencyCents, formatNumber } from "@/lib/format";
import { colors, spacing, typography } from "@/theme";

const RANGES = [7, 30, 90] as const;

export default function DashboardScreen() {
  const { token, user } = useAuth();
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [byCategory, setByCategory] = useState<BucketResponse | null>(null);
  const [byChannel, setByChannel] = useState<BucketResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    setError(null);
    try {
      const [a, b, c] = await Promise.all([
        api.analytics.overview(token, days),
        api.analytics.byCategory(token, days),
        api.analytics.byChannel(token, days),
      ]);
      setOverview(a);
      setByCategory(b);
      setByChannel(c);
    } catch (e) {
      setError((e as { message?: string })?.message || "Failed to load analytics");
    } finally {
      setLoading(false);
    }
  }, [token, days]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const series = overview?.series || [];
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.text} />}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome back{user ? `, ${user.display_name}` : ""}.</Text>
          <Text style={styles.subtitle}>Here is what is happening with your workspace.</Text>
        </View>
        <View style={styles.rangeBar}>
          {RANGES.map((r) => (
            <Text
              key={r}
              onPress={() => setDays(r)}
              style={[styles.range, days === r && styles.rangeActive]}
            >
              {r}d
            </Text>
          ))}
        </View>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.grid}>
        <StatCard
          label="Revenue"
          value={formatCurrencyCents(overview?.summary.revenue_cents || 0)}
          hint={`last ${days} days`}
        />
        <StatCard
          label="Events"
          value={formatNumber(overview?.summary.event_count || 0)}
          hint={`${overview?.summary.active_days ?? 0} active days`}
        />
        <StatCard
          label="Avg order"
          value={formatCurrencyCents(Math.round(Number(overview?.summary.avg_order_cents || 0)))}
        />
      </View>

      <Sparkline
        title="Revenue trend"
        values={series.map((s) => s.revenueCents / 100)}
      />

      <BarChart
        title="Revenue by category"
        data={(byCategory?.data || []).map((d) => ({
          label: d.category || "—",
          value: Number(d.revenue_cents) || 0,
        }))}
        formatValue={(v) => formatCurrencyCents(v)}
      />

      <BarChart
        title="Events by channel"
        data={(byChannel?.data || []).map((d) => ({
          label: d.channel || "—",
          value: Number(d.event_count) || 0,
        }))}
        formatValue={(v) => formatNumber(v)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  header: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md, flexWrap: "wrap" },
  greeting: { ...typography.h1, color: colors.text },
  subtitle: { ...typography.body, color: colors.textMuted, marginTop: 4 },
  rangeBar: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    overflow: "hidden",
    alignSelf: "flex-start",
  },
  range: {
    ...typography.body,
    color: colors.textMuted,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  rangeActive: { color: colors.text, backgroundColor: colors.primaryMuted },
  grid: { flexDirection: "row", gap: spacing.md, flexWrap: "wrap" },
  error: { ...typography.body, color: colors.danger },
});
