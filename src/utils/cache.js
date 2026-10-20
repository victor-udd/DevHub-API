import redis from '../config/redisClient.js';
import { configDotenv } from 'dotenv';

export const TTL_SECONDS = Number(process.env.CACHE_TTL_SECONDS) || 300;

async function getJSON(key) {
  try {
    const value = await redis.get(key);
    return value ? JSON.parse(value) : null;
  } catch (err) {
    console.error('Cache get failed:', err.message);
    return null;
  }
}

async function setJSON(key, value, ttl = TTL_SECONDS) {
  try {
    await redis.set(key, JSON.stringify(value), 'EX', ttl);
  } catch (err) {
    console.error('Cache set failed:', err.message);
  }
}

async function del(...keys) {
  try {
    if (keys.length) await redis.del(...keys);
  } catch (err) {
    console.error('Cache del failed:', err.message);
  }
}

async function deleteByPrefix(prefix) {
  try {
    for await (const keys of redis.scanStream({ match: `${prefix}*`, count: 100 })) {
      if (keys.length) await redis.del(...keys);
    }
  } catch (err) {
    console.error('Cache prefix delete failed:', err.message);
  }
}

export default { getJSON, setJSON, del, deleteByPrefix };