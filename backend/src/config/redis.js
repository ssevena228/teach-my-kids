import { createClient } from "redis";
import { env } from "./env.js";

const redisClient = createClient({
  url: env.redisUrl,
});

redisClient.on("ready", () => {
  console.log("Redis connected.");
});

const connectRedis = async () => {
  try {
    if (!redisClient.isOpen) {
      await redisClient.connect();
    }
    return true;
  } catch (error) {
    console.error(`Redis unavailable: ${error.message}`);
    return false;
  }
};

export { redisClient, connectRedis };
