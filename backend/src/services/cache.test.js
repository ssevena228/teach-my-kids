import assert from "node:assert/strict";
import { test } from "node:test";
import { createCacheService } from "./cache.service.js";

const createFakeRedis = () => {
  const values = new Map();
  const ttls = new Map();
  const client = {
    isReady: true,
    async get(key) {
      return values.get(key) ?? null;
    },
    async setEx(key, ttlSeconds, value) {
      values.set(key, value);
      ttls.set(key, ttlSeconds);
      return "OK";
    },
    async incr(key) {
      const value = Number(values.get(key) || 0) + 1;
      values.set(key, String(value));
      return value;
    },
    async del(key) {
      return Number(values.delete(key));
    },
  };
  return { client, values, ttls };
};

test("cache-aside reads Redis hits and stores misses with the requested TTL", async () => {
  const { client, ttls } = createFakeRedis();
  const cache = createCacheService({ client, logger: { error() {} } });
  let loads = 0;
  const load = async () => {
    loads += 1;
    return { content: "homepage" };
  };

  assert.deepEqual(await cache.getOrSet("public:homepage", 60, load), { content: "homepage" });
  assert.deepEqual(await cache.getOrSet("public:homepage", 60, load), { content: "homepage" });
  assert.equal(loads, 1);
  assert.equal(ttls.get("teach-my-kids:cache:v1:public:homepage:0"), 60);
});

test("cache invalidation prevents subsequent reads from using the prior generation", async () => {
  const { client } = createFakeRedis();
  const cache = createCacheService({ client, logger: { error() {} } });
  let version = "first";

  await cache.getOrSet("public:homepage", 60, async () => version);
  version = "updated";
  await cache.invalidate("public:homepage");

  assert.equal(await cache.getOrSet("public:homepage", 60, async () => version), "updated");
});

test("a write overlapping an invalidation cannot repopulate the active cache generation", async () => {
  const { client } = createFakeRedis();
  const cache = createCacheService({ client, logger: { error() {} } });
  let releaseLoad;
  const oldRead = cache.getOrSet("public:homepage-race", 60, () => new Promise((resolve) => {
    releaseLoad = () => resolve("old");
  }));
  await new Promise((resolve) => setImmediate(resolve));

  await cache.invalidate("public:homepage-race");
  assert.equal(await cache.getOrSet("public:homepage-race", 60, async () => "new"), "new");
  releaseLoad();
  assert.equal(await oldRead, "old");
  assert.equal(await cache.getOrSet("public:homepage-race", 60, async () => "unexpected"), "new");
});

test("Redis read failures fall back to the loader without failing the request", async () => {
  const errors = [];
  const cache = createCacheService({
    client: {
      isReady: true,
      async get() {
        throw new Error("connection lost");
      },
    },
    logger: { error: (message) => errors.push(message) },
  });

  assert.deepEqual(await cache.getOrSet("public:subjects", 60, async () => ["Math"]), ["Math"]);
  assert.match(errors[0], /Redis cache read failed/);
});

test("Redis write failures do not replace a successful database response", async () => {
  const errors = [];
  const cache = createCacheService({
    client: {
      isReady: true,
      async get() {
        return null;
      },
      async setEx() {
        throw new Error("write unavailable");
      },
    },
    logger: { error: (message) => errors.push(message) },
  });

  assert.deepEqual(await cache.getOrSet("public:classes", 60, async () => ["Class 1"]), ["Class 1"]);
  assert.match(errors[0], /Redis cache write failed/);
});

test("hung Redis commands time out and fall back to the database", async () => {
  const errors = [];
  const cache = createCacheService({
    client: {
      isReady: true,
      get: () => new Promise(() => {}),
    },
    logger: { error: (message) => errors.push(message) },
    operationTimeoutMs: 5,
  });

  assert.deepEqual(await cache.getOrSet("public:timeout", 60, async () => ["database"]), ["database"]);
  assert.match(errors[0], /timed out/);
});

test("cache is bypassed when Redis is unavailable", async () => {
  let redisCalls = 0;
  const cache = createCacheService({
    client: {
      isReady: false,
      async get() {
        redisCalls += 1;
        throw new Error("must not be called");
      },
    },
    logger: { error() {} },
  });

  assert.deepEqual(await cache.getOrSet("public:vacancies", 60, async () => []), []);
  await cache.invalidate("public:vacancies");
  assert.equal(redisCalls, 0);
});

test("cache loader errors continue to propagate to the API error handler", async () => {
  const { client } = createFakeRedis();
  const cache = createCacheService({ client, logger: { error() {} } });
  const expectedError = new Error("database unavailable");

  await assert.rejects(cache.getOrSet("public:about", 60, async () => {
    throw expectedError;
  }), expectedError);
});

test("concurrent cache misses share one database load", async () => {
  const { client } = createFakeRedis();
  const cache = createCacheService({ client, logger: { error() {} } });
  let loads = 0;
  let releaseLoad;
  const load = async () => {
    loads += 1;
    await new Promise((resolve) => {
      releaseLoad = resolve;
    });
    return ["shared"];
  };

  const first = cache.getOrSet("public:concurrent", 60, load);
  const second = cache.getOrSet("public:concurrent", 60, load);
  await new Promise((resolve) => setImmediate(resolve));
  releaseLoad();

  assert.deepEqual(await Promise.all([first, second]), [["shared"], ["shared"]]);
  assert.equal(loads, 1);
});
