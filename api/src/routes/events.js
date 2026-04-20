import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { requireAuth } from "../middleware/auth.js";
import { encrypt, decrypt, maskEmail } from "../lib/crypto.js";

const router = Router();

const eventSchema = z.object({
  occurredAt: z.string().datetime().optional(),
  category: z.string().min(1).max(64),
  channel: z.string().min(1).max(64),
  amountCents: z.number().int(),
  currency: z.string().length(3).default("USD"),
  customerEmail: z.string().email().max(255).optional(),
  metadata: z.record(z.unknown()).optional(),
});

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const offset = Math.max(Number(req.query.offset) || 0, 0);
    const [rows] = await pool.query(
      `SELECT id, occurred_at, category, channel, amount_cents, currency,
              customer_email_enc, metadata
       FROM events
       WHERE user_id = :uid
       ORDER BY occurred_at DESC
       LIMIT :limit OFFSET :offset`,
      { uid: req.user.id, limit, offset },
    );
    const data = rows.map((r) => {
      let email = null;
      if (r.customer_email_enc) {
        try {
          email = maskEmail(decrypt(r.customer_email_enc));
        } catch {
          email = null;
        }
      }
      return {
        id: r.id,
        occurredAt: r.occurred_at,
        category: r.category,
        channel: r.channel,
        amountCents: r.amount_cents,
        currency: r.currency,
        customerEmailMasked: email,
        metadata: r.metadata,
      };
    });
    return res.json({ data, limit, offset });
  } catch (err) {
    return next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const body = eventSchema.parse(req.body);
    const occurredAt = body.occurredAt ? new Date(body.occurredAt) : new Date();
    const [result] = await pool.query(
      `INSERT INTO events
         (user_id, occurred_at, category, channel, amount_cents, currency, customer_email_enc, metadata)
       VALUES (:uid, :occurred_at, :category, :channel, :amount, :currency, :email_enc, :metadata)`,
      {
        uid: req.user.id,
        occurred_at: occurredAt.toISOString().slice(0, 19).replace("T", " "),
        category: body.category,
        channel: body.channel,
        amount: body.amountCents,
        currency: body.currency,
        email_enc: body.customerEmail ? JSON.stringify(encrypt(body.customerEmail)) : null,
        metadata: body.metadata ? JSON.stringify(body.metadata) : null,
      },
    );
    return res.status(201).json({ id: result.insertId });
  } catch (err) {
    return next(err);
  }
});

export default router;
