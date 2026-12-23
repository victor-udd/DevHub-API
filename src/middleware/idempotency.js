import { createHash } from "node:crypto";
import redis from "../config/redisClient.js";
import logger from "../config/logger.js";
import AppError from "../utils/appError.js";

const TTL_SECONDS = 24 * 60 * 60;

// A client retries a POST after a timeout. With an Idempotency-Key header the
// retry returns the first response instead of creating a second resource.
export default async function idempotency(req, res, next) {
  const key = req.get("Idempotency-Key");
  if (!key) return next();
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(key)) {
    return next(new AppError("Invalid Idempotency-Key", 400));
  }

  const redisKey = `idem:${req.user.userId}:${req.method}:${req.baseUrl}:${key}`;
  const bodyHash = createHash("sha256")
    .update(JSON.stringify(req.body ?? {}))
    .digest("hex");

  try {
    // NX means "only set if it does not exist yet", which makes claiming the
    // key atomic even when two retries arrive at the same time.
    const claimed = await redis.set(
      redisKey,
      JSON.stringify({ state: "processing", bodyHash }),
      "EX",
      TTL_SECONDS,
      "NX"
    );

    if (!claimed) {
      const savedRaw = await redis.get(redisKey);
      let saved = {};
      try {
        saved = JSON.parse(savedRaw || "{}");
      } catch {
        // Corrupt/tampered value: fail closed so we don't guess.
        return next(new AppError("Idempotency state is unavailable", 503));
      }

      if (saved.bodyHash !== bodyHash) {
        return next(
          new AppError(
            "Idempotency-Key was already used with a different request",
            422
          )
        );
      }

      if (saved.state === "done") {
        res.set("Idempotent-Replay", "true");
        return res.status(saved.status).json(saved.body);
      }

      return next(
        new AppError(
          "A request with this Idempotency-Key is still processing",
          409
        )
      );
    }
  } catch {
    // Fail closed: when a client provides an Idempotency-Key we must not
    // proceed without a working idempotency store, or retries could create
    // duplicate side effects.
    return next(new AppError("Idempotency service unavailable", 503));
  }

  const send = res.json.bind(res);
  res.json = (body) => {
    const ok = res.statusCode >= 200 && res.statusCode < 300;
    const save = ok
      ? redis.set(
          redisKey,
          JSON.stringify({
            state: "done",
            status: res.statusCode,
            body,
            bodyHash,
          }),
          "EX",
          TTL_SECONDS
        )
      : redis.del(redisKey); // failed attempts can be retried with the same key
    save.catch((err) => {
      // The claim stays in "processing", so retries are rejected rather than
      // performing a duplicate write.
      logger.error({ err, redisKey }, "Failed to persist idempotency result");
    });
    return send(body);
  };

  next();
}
