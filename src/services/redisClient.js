// src/services/redisClient.js
import Redis from "ioredis";
let redis;

export async function initRedis() {
  redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379");
  await redis.ping();
  console.log("Redis connected");
}

const TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days default TTL

export async function createSession(sessionId) {
  // create key with TTL
  await redis.set(`session:${sessionId}:createdAt`, Date.now(), "EX", TTL_SECONDS);
}

export async function appendSessionMessage(sessionId, message) {
  // message: { role, text, ts? }
  const key = `session:${sessionId}:history`;
  await redis.rpush(key, JSON.stringify({ ...message, ts: Date.now() }));
  await redis.expire(key, TTL_SECONDS);
}

export async function getSessionHistory(sessionId) {
  const key = `session:${sessionId}:history`;
  const arr = await redis.lrange(key, 0, -1);
  return arr.map(s => JSON.parse(s));
}

export async function clearSession(sessionId) {
  const keys = [`session:${sessionId}:history`, `session:${sessionId}:createdAt`];
  await redis.del(...keys);
}
