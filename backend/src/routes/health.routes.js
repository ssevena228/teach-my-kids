import { Router } from "express";
import { env } from "../config/env.js";
import { redisClient } from "../config/redis.js";
import { isDatabaseReady } from "../config/db.js";

const router = Router();

router.get("/live", (req, res) => {
  void req;
  res.status(200).json({
    success: true,
    status: "alive",
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

router.get(["/", "/ready"], (req, res) => {
  void req;
  const checks = {
    database: isDatabaseReady(),
    cache: !env.redisUrl || redisClient?.isReady === true,
  };
  const ready = Object.values(checks).every(Boolean);

  res.status(ready ? 200 : 503).json({
    success: ready,
    status: ready ? "ready" : "not_ready",
    checks,
  });
});

export default router;
