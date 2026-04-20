import crypto from "node:crypto";
import { config } from "../config.js";

// AES-256-GCM envelope encryption for sensitive fields.
// The stored JSON envelope contains base64-encoded { v, iv, tag, ct }.

const ALGO = "aes-256-gcm";

function getKey() {
  const key = Buffer.from(config.encryptionKeyB64, "base64");
  if (key.length !== 32) {
    throw new Error("ENCRYPTION_KEY must decode to exactly 32 bytes (base64-encoded).");
  }
  return key;
}

export function encrypt(plaintext) {
  if (plaintext == null) return null;
  const key = getKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const ct = Buffer.concat([cipher.update(String(plaintext), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    v: 1,
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    ct: ct.toString("base64"),
  };
}

export function decrypt(envelope) {
  if (envelope == null) return null;
  const parsed = typeof envelope === "string" ? JSON.parse(envelope) : envelope;
  if (!parsed || parsed.v !== 1) {
    throw new Error("Unsupported or missing encryption envelope.");
  }
  const key = getKey();
  const iv = Buffer.from(parsed.iv, "base64");
  const tag = Buffer.from(parsed.tag, "base64");
  const ct = Buffer.from(parsed.ct, "base64");
  const decipher = crypto.createDecipheriv(ALGO, key, iv);
  decipher.setAuthTag(tag);
  const pt = Buffer.concat([decipher.update(ct), decipher.final()]);
  return pt.toString("utf8");
}

// Hide all but the domain portion for list views.
export function maskEmail(email) {
  if (!email) return null;
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  const visible = local.slice(0, 1);
  return `${visible}${"*".repeat(Math.max(1, local.length - 1))}@${domain}`;
}
