import { createClient } from "redis";
import { log } from "./logger.js";

const redisUrl = process.env.REDIS_URL ?? "redis://localhost:6379";

export const redis = createClient({ url: redisUrl });

redis.on("error", (err) => {
  log.error({ err }, "Redis client error");
});

export async function initRedis() {
  if (!redis.isOpen) {
    await redis.connect();
    log.info({ redisUrl }, "Connected to Redis");
  }
}

export async function getCache(key: string) {
  if (!redis.isOpen) return null;
  return redis.get(key);
}

export async function setCache(key: string, value: string, ttlSeconds = 300) {
  if (!redis.isOpen) return;
  await redis.set(key, value, { EX: ttlSeconds });
}
