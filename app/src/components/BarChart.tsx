import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, radius, spacing, typography } from "@/theme";

type Datum = { label: string; value: number };

type Props = {
  title: string;
  data: Datum[];
  formatValue?: (value: number) => string;
};

export function BarChart({ title, data, formatValue }: Props) {
  const max = Math.max(1, ...data.map((d) => Math.abs(d.value)));
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.rows}>
        {data.length === 0 ? (
          <Text style={styles.empty}>No data</Text>
        ) : (
          data.map((d) => {
            const pct = Math.max(0.02, Math.abs(d.value) / max);
            return (
              <View key={d.label} style={styles.row}>
                <Text style={styles.rowLabel} numberOfLines={1}>
                  {d.label}
                </Text>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { width: `${pct * 100}%` }]} />
                </View>
                <Text style={styles.rowValue}>
                  {formatValue ? formatValue(d.value) : d.value.toLocaleString()}
                </Text>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  title: { ...typography.h2, color: colors.text },
  rows: { gap: spacing.sm },
  empty: { ...typography.body, color: colors.textMuted },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  rowLabel: { ...typography.body, color: colors.textMuted, width: 110 },
  rowValue: { ...typography.body, color: colors.text, width: 90, textAlign: "right" },
  barTrack: {
    flex: 1,
    height: 10,
    borderRadius: 999,
    backgroundColor: colors.surfaceElevated,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: 999,
  },
});
