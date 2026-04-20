import { verifyToken } from "../lib/jwt.js";
import { pool } from "../db/pool.js";

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ error: "Missing bearer token" });
  }
  try {
    const decoded = verifyToken(match[1]);
    const [revoked] = await pool.query("SELECT 1 FROM revoked_tokens WHERE jti = :jti", {
      jti: decoded.jti,
    });
    if (revoked.length > 0) {
      return res.status(401).json({ error: "Token revoked" });
    }
    req.user = {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role,
      jti: decoded.jti,
      exp: decoded.exp,
    };
    return next();
  } catch (_err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({ error: "Forbidden" });
    }
    return next();
  };
}
