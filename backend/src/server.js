import "dotenv/config";

import app from "./app.js";
import { connectDB } from "./config/db.js";
import { connectRedis } from "./config/redis.js";
import { env } from "./config/env.js";
import { seedAdmin } from "./models/admin.model.js";

const startServer = async () => {
  try {
    const [dbConnected] = await Promise.all([connectDB(), connectRedis()]);

    if (dbConnected) {
      await seedAdmin();
    }

    const server = app.listen(env.port, () => {
      console.log(`Server is running on port ${env.port}`);
    });

    const shutdown = () => {
      server.close(() => process.exit(0));
    };

    process.on("SIGTERM", shutdown);
    process.on("SIGINT", shutdown);
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
