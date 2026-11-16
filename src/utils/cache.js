import logger from "../config/logger.js";
import redis from "../config/redisClient.js";

export const TTL_SECONDS = Number(process.env.CACHE_TTL_SECONDS) || 300;

async function getJSON(key) {
  try {
    const value = await redis.get(key);
    return value ? JSON.parse(value) : null;
  } catch (err) {
    logger.warn({ err, key }, "Cache get failed");
    return null;
  }
}

async function setJSON(key, value, ttl = TTL_SECONDS) {
  try {
    await redis.set(key, JSON.stringify(value), "EX", ttl);
  } catch (err) {
    logger.warn({ err, key }, "Cache set failed");
  }
}

async function del(...keys) {
  try {
    if (keys.length) await redis.del(...keys);
  } catch (err) {
    logger.warn({ err, keys }, "Cache del failed");
  }
}

async function deleteByPrefix(prefix) {
  try {
    for await (const keys of redis.scanStream({
      match: `${prefix}*`,
      count: 100,
    })) {
      if (keys.length) await redis.del(...keys);
    }
  } catch (err) {
    logger.warn({ err, prefix }, "Cache prefix delete failed");
  }
}

export default { getJSON, setJSON, del, deleteByPrefix };
