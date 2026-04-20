import { Router } from "express";
import { pool } from "../db/pool.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

// Overview: totals + day-over-day trend for the last N days.
router.get("/overview", async (req, res, next) => {
  try {
    const days = Math.min(Number(req.query.days) || 30, 365);
    const [summaryRows] = await pool.query(
      `SELECT
         COUNT(*)                                    AS event_count,
         COALESCE(SUM(amount_cents), 0)              AS revenue_cents,
         COUNT(DISTINCT DATE(occurred_at))           AS active_days,
         COALESCE(AVG(amount_cents), 0)              AS avg_order_cents
       FROM events
       WHERE user_id = :uid
         AND occurred_at >= DATE_SUB(CURDATE(), INTERVAL :days DAY)`,
      { uid: req.user.id, days },
    );

    const [series] = await pool.query(
      `SELECT DATE(occurred_at) AS day,
              COUNT(*)          AS event_count,
              SUM(amount_cents) AS revenue_cents
       FROM events
       WHERE user_id = :uid
         AND occurred_at >= DATE_SUB(CURDATE(), INTERVAL :days DAY)
       GROUP BY DATE(occurred_at)
       ORDER BY day ASC`,
      { uid: req.user.id, days },
    );

    return res.json({
      range: { days },
      summary: summaryRows[0],
      series: series.map((r) => ({
        day: r.day,
        eventCount: Number(r.event_count),
        revenueCents: Number(r.revenue_cents),
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.get("/by-category", async (req, res, next) => {
  try {
    const days = Math.min(Number(req.query.days) || 30, 365);
    const [rows] = await pool.query(
      `SELECT category,
              COUNT(*)          AS event_count,
              SUM(amount_cents) AS revenue_cents
       FROM events
       WHERE user_id = :uid
         AND occurred_at >= DATE_SUB(CURDATE(), INTERVAL :days DAY)
       GROUP BY category
       ORDER BY revenue_cents DESC`,
      { uid: req.user.id, days },
    );
    return res.json({ range: { days }, data: rows });
  } catch (err) {
    return next(err);
  }
});

router.get("/by-channel", async (req, res, next) => {
  try {
    const days = Math.min(Number(req.query.days) || 30, 365);
    const [rows] = await pool.query(
      `SELECT channel,
              COUNT(*)          AS event_count,
              SUM(amount_cents) AS revenue_cents
       FROM events
       WHERE user_id = :uid
         AND occurred_at >= DATE_SUB(CURDATE(), INTERVAL :days DAY)
       GROUP BY channel
       ORDER BY revenue_cents DESC`,
      { uid: req.user.id, days },
    );
    return res.json({ range: { days }, data: rows });
  } catch (err) {
    return next(err);
  }
});

export default router;
