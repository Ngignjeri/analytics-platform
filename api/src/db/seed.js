import bcrypt from "bcryptjs";
import { pool } from "./pool.js";
import { encrypt } from "../lib/crypto.js";

const DEMO_USER = {
  email: "demo@analytics.local",
  password: "demo1234",
  display_name: "Demo User",
};

const CATEGORIES = ["Subscription", "One-time", "Upgrade", "Add-on", "Refund"];
const CHANNELS = ["web", "ios", "android", "desktop", "api"];

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function seed() {
  const hash = await bcrypt.hash(DEMO_USER.password, 10);
  await pool.query(
    `INSERT INTO users (email, password_hash, display_name, role)
     VALUES (:email, :hash, :name, 'admin')
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), display_name = VALUES(display_name)`,
    { email: DEMO_USER.email, hash, name: DEMO_USER.display_name },
  );

  const [[user]] = await pool.query("SELECT id FROM users WHERE email = :email", {
    email: DEMO_USER.email,
  });

  await pool.query("DELETE FROM events WHERE user_id = :uid", { uid: user.id });

  const now = new Date();
  const rows = [];
  for (let i = 0; i < 180; i += 1) {
    const day = new Date(now.getTime() - i * 86_400_000);
    const eventsForDay = randomBetween(2, 10);
    for (let j = 0; j < eventsForDay; j += 1) {
      const occurred = new Date(day.getTime() + randomBetween(0, 86_400_000));
      const category = CATEGORIES[randomBetween(0, CATEGORIES.length - 1)];
      const channel = CHANNELS[randomBetween(0, CHANNELS.length - 1)];
      const amount = category === "Refund" ? -randomBetween(500, 5000) : randomBetween(500, 25_000);
      const email = `customer${randomBetween(1, 400)}@example.com`;
      rows.push([
        user.id,
        occurred.toISOString().slice(0, 19).replace("T", " "),
        category,
        channel,
        amount,
        "USD",
        JSON.stringify(encrypt(email)),
        JSON.stringify({ source: "seed", customer_tier: randomBetween(1, 4) }),
      ]);
    }
  }

  const placeholders = rows.map(() => "(?, ?, ?, ?, ?, ?, ?, ?)").join(", ");
  const values = rows.flat();
  await pool.query(
    `INSERT INTO events
       (user_id, occurred_at, category, channel, amount_cents, currency, customer_email_enc, metadata)
     VALUES ${placeholders}`,
    values,
  );

  console.log(`Seeded ${rows.length} events for ${DEMO_USER.email} (password: ${DEMO_USER.password}).`);
  await pool.end();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
