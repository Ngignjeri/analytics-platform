import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { config } from "../config.js";

export function signToken(payload) {
  const jti = crypto.randomUUID();
  const token = jwt.sign({ ...payload, jti }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
  return { token, jti };
}

export function verifyToken(token) {
  return jwt.verify(token, config.jwtSecret);
}
