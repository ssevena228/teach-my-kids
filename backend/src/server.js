import "dotenv/config";

import app from "./app.js";
import { connectDB, disconnectDB } from "./config/db.js";
import { connectRedis, disconnectRedis } from "./config/redis.js";
import { env, isProduction } from "./config/env.js";
import { seedAdmin } from "./models/admin.model.js";
import { seedSubjectsOnFirstInstall } from "./models/subject.model.js";
import { seedClassesOnFirstInstall } from "./models/academic-class.model.js";
import { startNotificationBroker, startNotificationMaintenance, stopNotificationBroker } from "./services/notification.service.js";

const startServer = async () => {
  let server;
  let shuttingDown = false;

  const shutdown = async (signal, exitCode = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${signal} received; shutting down.`);

    let forced = false;
    const forceClose = setTimeout(() => {
      forced = true;
      console.error("Graceful shutdown timed out; closing remaining connections.");
      server?.closeAllConnections?.();
    }, env.shutdownTimeoutMs);
    forceClose.unref();

    try {
      if (server?.listening) {
        await new Promise((resolve, reject) => {
          server.close((error) => (error ? reject(error) : resolve()));
          server.closeIdleConnections?.();
        });
      }
      await Promise.allSettled([stopNotificationBroker(), disconnectDB()]);
      await disconnectRedis().catch(() => {});
      clearTimeout(forceClose);
      process.exit(forced ? 1 : exitCode);
    } catch (error) {
      console.error("Shutdown failed:", error);
      process.exit(1);
    }
  };

  try {
    const [dbConnected, redisConnected] = await Promise.all([connectDB(), connectRedis()]);

    if (isProduction && !dbConnected) {
      throw new Error("MySQL connection is required in production.");
    }
    if (dbConnected) {
      await seedAdmin();
      await seedSubjectsOnFirstInstall();
      await seedClassesOnFirstInstall();
      await startNotificationMaintenance();
    }
    if (redisConnected) {
      try {
        await startNotificationBroker();
      } catch (error) {
        console.error(`Notification broker unavailable: ${error.message}`);
      }
    }

    server = app.listen(env.port, env.host, (error) => {
      if (error) return;
      console.log(`Server listening on ${env.host}:${env.port} (${env.nodeEnv}).`);
    });

    server.on("error", (error) => {
      console.error("HTTP server error:", error);
      void shutdown("server error", 1);
    });

    process.once("SIGTERM", () => void shutdown("SIGTERM"));
    process.once("SIGINT", () => void shutdown("SIGINT"));
    process.once("uncaughtException", (error) => {
      console.error("Uncaught exception:", error);
      void shutdown("uncaughtException", 1);
    });
    process.once("unhandledRejection", (reason) => {
      console.error("Unhandled rejection:", reason);
      void shutdown("unhandledRejection", 1);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    await Promise.allSettled([stopNotificationBroker(), disconnectDB()]);
    await disconnectRedis().catch(() => {});
    process.exit(1);
  }
};

void startServer();
