import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

// Stub config before importing the module under test.
process.env.ENCRYPTION_KEY = crypto.randomBytes(32).toString("base64");
process.env.JWT_SECRET = "test-secret-test-secret-test-secret";
process.env.DATABASE_URL = "mysql://user:pass@localhost:3306/test";

const { encrypt, decrypt, maskEmail } = await import("../src/lib/crypto.js");

test("encrypt/decrypt round-trips utf8 strings", () => {
  const envelope = encrypt("hello@example.com");
  assert.equal(envelope.v, 1);
  assert.equal(decrypt(envelope), "hello@example.com");
});

test("decrypt rejects tampered ciphertext", () => {
  const envelope = encrypt("secret");
  const tampered = { ...envelope, ct: Buffer.from("00", "hex").toString("base64") };
  assert.throws(() => decrypt(tampered));
});

test("maskEmail hides the local part", () => {
  assert.equal(maskEmail("alice@example.com"), "a****@example.com");
  assert.equal(maskEmail(null), null);
});
