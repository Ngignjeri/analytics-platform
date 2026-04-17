import "dotenv/config";

function required(name) {
  const value = process.env[name];
  if (!value || value.startsWith("REPLACE_")) {
    throw new Error(`Missing required env var ${name}. See .env.example.`);
  }
  return value;
}

function optional(name, fallback) {
  const value = process.env[name];
  return value && value.length > 0 ? value : fallback;
}

export const config = {
  nodeEnv: optional("NODE_ENV", "development"),
  port: Number(optional("API_PORT", "4000")),
  databaseUrl: required("DATABASE_URL"),
  jwtSecret: required("JWT_SECRET"),
  jwtExpiresIn: optional("JWT_EXPIRES_IN", "1d"),
  encryptionKeyB64: required("ENCRYPTION_KEY"),
  corsOrigins: optional("CORS_ORIGIN", "http://localhost:8081")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
};
