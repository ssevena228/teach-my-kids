import { redisClient } from "../config/redis.js";

const CACHE_PREFIX = "teach-my-kids:cache:v1";
const REDIS_OPERATION_TIMEOUT_MS = 1000;
const cacheKeyFor = (key, generation) => `${CACHE_PREFIX}:${key}:${generation}`;
const generationKeyFor = (key) => `${CACHE_PREFIX}:generation:${key}`;

const logCacheFailure = (logger, operation, key, error) => {
  logger.error(`Redis cache ${operation} failed for "${key}": ${error.message}`);
};

export const createCacheService = ({
  client = redisClient,
  logger = console,
  operationTimeoutMs = REDIS_OPERATION_TIMEOUT_MS,
} = {}) => {
  const pendingLoads = new Map();
  const runRedisOperation = async (operation, key, work) => {
    let timeout;
    try {
      return await Promise.race([
        work(),
        new Promise((resolve, reject) => {
          timeout = setTimeout(() => reject(new Error(`Redis operation timed out after ${operationTimeoutMs}ms.`)), operationTimeoutMs);
        }),
      ]);
    } finally {
      clearTimeout(timeout);
    }
  };

  const getOrSet = async (key, ttlSeconds, load) => {
    let generation;
    let cacheAvailable = client?.isReady === true;

    if (cacheAvailable) {
      try {
        generation = (await runRedisOperation("read", key, () => client.get(generationKeyFor(key)))) || "0";
        const cached = await runRedisOperation("read", key, () => client.get(cacheKeyFor(key, generation)));
        if (cached !== null) {
          try {
            return JSON.parse(cached);
          } catch (error) {
            logger.error(`Redis cache value for "${key}" is invalid JSON: ${error.message}`);
            await runRedisOperation("delete invalid value", key, () => client.del(cacheKeyFor(key, generation)));
          }
        }
      } catch (error) {
        logCacheFailure(logger, "read", key, error);
        cacheAvailable = false;
      }
    }

    if (!cacheAvailable) return load();

    const flightKey = `${key}:${generation}`;
    if (pendingLoads.has(flightKey)) return pendingLoads.get(flightKey);

    const pending = (async () => {
      const value = await load();
      try {
        const currentGeneration = (await runRedisOperation("read generation", key, () => client.get(generationKeyFor(key)))) || "0";
        if (currentGeneration === generation) {
          await runRedisOperation("write", key, () => client.setEx(cacheKeyFor(key, generation), ttlSeconds, JSON.stringify(value)));
        }
      } catch (error) {
        logCacheFailure(logger, "write", key, error);
      }

      return value;
    })();
    pendingLoads.set(flightKey, pending);
    try {
      return await pending;
    } finally {
      if (pendingLoads.get(flightKey) === pending) pendingLoads.delete(flightKey);
    }
  };

  const invalidate = async (...keys) => {
    if (client?.isReady !== true) return;

    await Promise.all(keys.map(async (key) => {
      try {
        await runRedisOperation("invalidation", key, () => client.incr(generationKeyFor(key)));
      } catch (error) {
        logCacheFailure(logger, "invalidation", key, error);
      }
    }));
  };

  return { getOrSet, invalidate };
};

const cacheService = createCacheService();

export const getOrSetCache = cacheService.getOrSet;
export const invalidateCache = cacheService.invalidate;
