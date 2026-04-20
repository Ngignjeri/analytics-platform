import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { signToken } from "../lib/jwt.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const credentialsSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(8).max(200),
  displayName: z.string().min(1).max(120).optional(),
});

router.post("/register", async (req, res, next) => {
  try {
    const { email, password, displayName } = credentialsSchema.parse(req.body);
    const hash = await bcrypt.hash(password, 10);
    const [existing] = await pool.query("SELECT id FROM users WHERE email = :email", { email });
    if (existing.length > 0) {
      return res.status(409).json({ error: "Email already registered" });
    }
    const [result] = await pool.query(
      `INSERT INTO users (email, password_hash, display_name)
       VALUES (:email, :hash, :name)`,
      { email, hash, name: displayName || email.split("@")[0] },
    );
    const user = { id: result.insertId, email, role: "user", display_name: displayName || email.split("@")[0] };
    const { token } = signToken({ sub: user.id, email: user.email, role: user.role });
    return res.status(201).json({ token, user });
  } catch (err) {
    return next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = credentialsSchema.pick({ email: true, password: true }).parse(req.body);
    const [rows] = await pool.query(
      "SELECT id, email, password_hash, display_name, role FROM users WHERE email = :email",
      { email },
    );
    const user = rows[0];
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const { token } = signToken({ sub: user.id, email: user.email, role: user.role });
    return res.json({
      token,
      user: { id: user.id, email: user.email, display_name: user.display_name, role: user.role },
    });
  } catch (err) {
    return next(err);
  }
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, email, display_name, role, created_at FROM users WHERE id = :id",
      { id: req.user.id },
    );
    if (rows.length === 0) return res.status(404).json({ error: "Not found" });
    return res.json({ user: rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.post("/logout", requireAuth, async (req, res, next) => {
  try {
    // Stateless JWT: record the jti so this token is rejected for the rest of
    // its lifetime. expires_at mirrors the token's own exp claim so a future
    // cleanup job can safely drop rows once the token can no longer validate.
    await pool.query(
      `INSERT IGNORE INTO revoked_tokens (jti, user_id, expires_at)
       VALUES (:jti, :uid, FROM_UNIXTIME(:exp))`,
      { jti: req.user.jti, uid: req.user.id, exp: req.user.exp },
    );
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

export default router;
