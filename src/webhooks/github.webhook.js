import express from "express";
import { createHmac, timingSafeEqual } from "node:crypto";
import cache from "../utils/cache.js";
import AppError from "../utils/appError.js";

const router = express.Router();

// express.raw keeps the body as a Buffer: the signature is computed over the
// exact bytes GitHub sent, so this route must be mounted before express.json().
router.post(
  "/github",
  express.raw({ type: "application/json", limit: "1mb" }),
  async (req, res, next) => {
    try {
      const secret = process.env.GITHUB_WEBHOOK_SECRET;
      if (!secret) throw new AppError("Webhook secret not configured", 503);
      if (!Buffer.isBuffer(req.body)) {
        throw new AppError("Expected a JSON body", 400);
      }

      const received = Buffer.from(req.get("X-Hub-Signature-256") || "");
      const expected = Buffer.from(
        "sha256=" + createHmac("sha256", secret).update(req.body).digest("hex")
      );

      // timingSafeEqual avoids leaking information through response timing
      if (
        received.length !== expected.length ||
        !timingSafeEqual(received, expected)
      ) {
        throw new AppError("Invalid signature", 401);
      }

      const event = req.get("X-GitHub-Event");
      // fresh activity after a push
      if (event === "push") await cache.deleteByPrefix("github:activity:");

      res.status(202).json({ received: true, event });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
