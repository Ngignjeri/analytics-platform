import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import { config } from "./config.js";
import { healthcheck } from "./db/pool.js";
import authRouter from "./routes/auth.js";
import eventsRouter from "./routes/events.js";
import analyticsRouter from "./routes/analytics.js";
import integrationsRouter from "./routes/integrations.js";
import { notFound, errorHandler } from "./middleware/error.js";

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (config.corsOrigins.includes("*") || config.corsOrigins.includes(origin)) {
        return cb(null, true);
      }
      return cb(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(morgan(config.nodeEnv === "test" ? "silent" : "combined"));

// Modest default limit. Auth endpoints get a tighter one below.
app.use(rateLimit({ windowMs: 60_000, max: 600 }));
const authLimiter = rateLimit({ windowMs: 60_000, max: 20 });

app.get("/health", async (_req, res) => {
  try {
    const ok = await healthcheck();
    return res.json({ status: ok ? "ok" : "degraded" });
  } catch (err) {
    return res.status(503).json({ status: "error", error: err.message });
  }
});

app.use("/auth", authLimiter, authRouter);
app.use("/events", eventsRouter);
app.use("/analytics", analyticsRouter);
app.use("/integrations", integrationsRouter);

app.use(notFound);
app.use(errorHandler);

const server = app.listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port} (${config.nodeEnv})`);
});

function shutdown(signal) {
  console.log(`${signal} received, shutting down.`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

export default app;
