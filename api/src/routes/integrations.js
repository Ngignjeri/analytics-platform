import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { requireAuth } from "../middleware/auth.js";
import { encrypt } from "../lib/crypto.js";

const router = Router();
router.use(requireAuth);

const upsertSchema = z.object({
  provider: z.string().min(1).max(64),
  apiKey: z.string().min(1).max(500),
});

router.get("/", async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, provider, status, last_synced_at
       FROM integrations
       WHERE user_id = :uid
       ORDER BY provider ASC`,
      { uid: req.user.id },
    );
    return res.json({ data: rows });
  } catch (err) {
    return next(err);
  }
});

// Credentials are encrypted at rest. We never return them to the client.
router.post("/", async (req, res, next) => {
  try {
    const { provider, apiKey } = upsertSchema.parse(req.body);
    const enc = JSON.stringify(encrypt(apiKey));
    await pool.query(
      `INSERT INTO integrations (user_id, provider, credentials_enc, status)
       VALUES (:uid, :provider, :enc, 'connected')
       ON DUPLICATE KEY UPDATE credentials_enc = VALUES(credentials_enc),
                               status = 'connected'`,
      { uid: req.user.id, provider, enc },
    );
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

router.delete("/:provider", async (req, res, next) => {
  try {
    await pool.query(
      "DELETE FROM integrations WHERE user_id = :uid AND provider = :provider",
      { uid: req.user.id, provider: req.params.provider },
    );
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

export default router;
