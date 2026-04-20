import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Polyline, Rect } from "react-native-svg";
import { colors, radius, spacing, typography } from "@/theme";

type Props = {
  title: string;
  values: number[];
  labels?: string[];
  height?: number;
};

export function Sparkline({ title, values, height = 160 }: Props) {
  const width = 600;
  const pad = 12;
  const max = Math.max(1, ...values);
  const min = Math.min(0, ...values);
  const range = Math.max(1, max - min);
  const step = values.length > 1 ? (width - pad * 2) / (values.length - 1) : 0;
  const points = values
    .map((v, i) => {
      const x = pad + i * step;
      const y = height - pad - ((v - min) / range) * (height - pad * 2);
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      <View style={{ width: "100%", height }}>
        <Svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} preserveAspectRatio="none">
          <Rect x={0} y={0} width={width} height={height} fill="transparent" />
          <Polyline
            points={points}
            fill="none"
            stroke={colors.primary}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </Svg>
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
    gap: spacing.sm,
  },
  title: { ...typography.h2, color: colors.text },
});
