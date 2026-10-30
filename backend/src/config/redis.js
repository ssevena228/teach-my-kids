import { createClient } from "redis";
import { env } from "./env.js";

const redisClient = env.redisUrl
  ? createClient({
      url: env.redisUrl,
      socket: {
        connectTimeout: 5000,
        reconnectStrategy: (retries) => Math.min(100 * 2 ** retries, 3000),
      },
    })
  : null;

redisClient?.on("ready", () => {
  console.log("Redis connected.");
});

redisClient?.on("error", (error) => {
  console.error(`Redis error: ${error.message}`);
});

const connectRedis = async () => {
  if (!redisClient) return false;

  try {
    if (redisClient.isReady) return true;
    if (!redisClient.isOpen) await redisClient.connect();
    return redisClient.isReady;
  } catch (error) {
    console.error(`Redis unavailable: ${error.message}`);
    return false;
  }
};

const disconnectRedis = async () => {
  if (redisClient?.isOpen) await redisClient.quit();
};

export { redisClient, connectRedis, disconnectRedis };
