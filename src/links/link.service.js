import linkRepository from "./link.repository.js";
import cache, { TTL_SECONDS } from "../utils/cache.js";
import { generateId } from "../utils/snowflake.js";
import { encodeBase62 } from "../utils/base62.js";
import logger from "../config/logger.js";
import {
  LinkExpiredError,
  LinkNotFoundError,
} from "../utils/errors.js";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

async function createLink({ url, expiresInDays }, userId) {
  const code = encodeBase62(generateId());
  const expiresAt = expiresInDays
    ? new Date(Date.now() + expiresInDays * 86_400_000)
    : null;

  const link = await linkRepository.create({
    code,
    original_url: url,
    expires_at: expiresAt,
    user_id: userId,
  });

  return {
    id: link.id,
    code: link.code,
    originalUrl: link.original_url,
    shortUrl: `${BASE_URL}/${link.code}`,
    expiresAt: link.expires_at,
    createdAt: link.created_at,
  };
}

async function resolveCode(code) {
  const key = `links:${code}`;
  let link = await cache.getJSON(key);

  if (!link) {
    const row = await linkRepository.findByCode(code);
    if (!row) throw new LinkNotFoundError();

    link = { id: row.id, url: row.original_url, expiresAt: row.expires_at };

    // never keep a link in cache longer than it is valid
    const secondsLeft = row.expires_at
      ? Math.floor((row.expires_at - Date.now()) / 1000)
      : TTL_SECONDS;
    const ttl = Math.min(TTL_SECONDS, secondsLeft);
    if (ttl > 0) await cache.setJSON(key, link, ttl);
  }

  if (link.expiresAt && new Date(link.expiresAt) <= new Date()) {
    throw new LinkExpiredError();
  }

  // fire and forget: counting a click must never slow down or break the redirect
  linkRepository
    .incrementClicks(link.id)
    .catch((err) => logger.error({ err }, "Click count failed"));

  return link.url;
}

export default { createLink, resolveCode };
