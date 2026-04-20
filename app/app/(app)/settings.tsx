import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { useAuth } from "@/context/AuthContext";
import { api, type Integration } from "@/api/client";
import { colors, radius, spacing, typography } from "@/theme";

export default function SettingsScreen() {
  const { user, token, logout } = useAuth();
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [provider, setProvider] = useState("stripe");
  const [apiKey, setApiKey] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await api.integrations.list(token);
      setIntegrations(res.data);
    } catch (e) {
      setError((e as { message?: string })?.message || "Failed to load integrations");
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const connect = async () => {
    if (!token) return;
    setError(null);
    setSubmitting(true);
    try {
      await api.integrations.upsert(token, { provider: provider.trim(), apiKey: apiKey.trim() });
      setApiKey("");
      await load();
    } catch (e) {
      setError((e as { message?: string })?.message || "Failed to connect integration");
    } finally {
      setSubmitting(false);
    }
  };

  const disconnect = async (p: string) => {
    if (!token) return;
    try {
      await api.integrations.remove(token, p);
      await load();
    } catch (e) {
      setError((e as { message?: string })?.message || "Failed to disconnect");
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.title}>Account</Text>
        <Text style={styles.meta}>{user?.email}</Text>
        <Text style={styles.meta}>Role: {user?.role}</Text>
        <Button label="Sign out" onPress={logout} variant="ghost" />
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Integrations</Text>
        <Text style={styles.meta}>
          API keys are encrypted at rest with AES-256-GCM. They are never returned from the server.
        </Text>
        <View style={styles.form}>
          <TextField label="Provider" value={provider} onChangeText={setProvider} autoCapitalize="none" />
          <TextField label="API key" value={apiKey} onChangeText={setApiKey} secureTextEntry />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Button label="Connect" onPress={connect} loading={submitting} />
        </View>

        <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
          {integrations.length === 0 ? (
            <Text style={styles.meta}>No integrations connected yet.</Text>
          ) : null}
          {integrations.map((it) => (
            <View key={it.id} style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{it.provider}</Text>
                <Text style={styles.meta}>status: {it.status}</Text>
              </View>
              <Button label="Disconnect" variant="danger" onPress={() => disconnect(it.provider)} />
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  card: {
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  title: { ...typography.h2, color: colors.text },
  meta: { ...typography.body, color: colors.textMuted },
  form: { gap: spacing.md, marginTop: spacing.md },
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.sm,
    gap: spacing.md,
  },
  rowTitle: { ...typography.body, color: colors.text, fontWeight: "600" },
  error: { ...typography.body, color: colors.danger },
});
