import { createHash } from "node:crypto";
import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import prisma from "../src/config/prismaClient.js";
import pool from "../src/config/db.js";
import redis from "../src/config/redisClient.js";

const api = request(app);
const creds = {
  username: "tester",
  email: "tester@example.com",
  password: "secret123",
};
const auth = (token) => ({ Authorization: `Bearer ${token}` });
let token;

beforeAll(async () => {
  await prisma.short_links.deleteMany();
  await prisma.resources.deleteMany();
  await prisma.articles.deleteMany();
  await prisma.refresh_tokens.deleteMany();
  await prisma.users.deleteMany();
  await redis.flushdb();
});

afterAll(async () => {
  await prisma.$disconnect();
  await pool.end();
  redis.disconnect();
});

describe("auth", () => {
  it("registers without leaking the password", async () => {
    const res = await api
      .post("/api/v1/users/register")
      .send(creds)
      .expect(201);
    expect(res.body.password).toBeUndefined();
  });

  it("rejects a duplicate username (409) and a bad email (400)", async () => {
    await api.post("/api/v1/users/register").send(creds).expect(409);
    await api
      .post("/api/v1/users/register")
      .send({ ...creds, username: "other", email: "nope" })
      .expect(400);
  });

  it("rejects a wrong password and accepts the right one", async () => {
    await api
      .post("/api/v1/users/login")
      .send({ email: creds.email, password: "wrong-pass" })
      .expect(401);
    const res = await api
      .post("/api/v1/users/login")
      .send({ email: creds.email, password: creds.password })
      .expect(200);
    token = res.body.accessToken;
    expect(token).toBeTruthy();
  });

  it("protects private routes", async () => {
    await api
      .post("/api/v1/articles")
      .send({ title: "x", content: "y" })
      .expect(401);
    await api.get("/api/v1/users").expect(401);
  });

  it("rotates refresh tokens and revokes everything when one is reused", async () => {
    const login = await api
      .post("/api/v1/users/login")
      .send({ email: creds.email, password: creds.password })
      .expect(200);
    const first = login.body.refreshToken;

    const rotated = await api
      .post("/api/v1/users/refresh-token")
      .send({ refreshToken: first })
      .expect(200);
    expect(rotated.body.accessToken).toBeTruthy();
    expect(rotated.body.refreshToken).toBeTruthy();
    expect(rotated.body.refreshToken).not.toBe(first);

    // reuse of the consumed token is treated as theft
    await api
      .post("/api/v1/users/refresh-token")
      .send({ refreshToken: first })
      .expect(401);

    // ...and the whole family is revoked, so the newest token dies too
    await api
      .post("/api/v1/users/refresh-token")
      .send({ refreshToken: rotated.body.refreshToken })
      .expect(401);
  });

  it("stores refresh tokens hashed, never as plaintext", async () => {
    const login = await api
      .post("/api/v1/users/login")
      .send({ email: creds.email, password: creds.password })
      .expect(200);
    const raw = login.body.refreshToken;
    const digest = createHash("sha256").update(raw).digest("hex");

    const rows = await prisma.refresh_tokens.findMany({
      where: { user_id: login.body.user.id },
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].token).toBe(digest);
    expect(rows[0].token).not.toBe(raw);
  });

  it("allows only one winner when two refreshes race with the same token", async () => {
    const login = await api
      .post("/api/v1/users/login")
      .send({ email: creds.email, password: creds.password })
      .expect(200);
    const first = login.body.refreshToken;

    const results = await Promise.all(
      Array.from({ length: 2 }, () =>
        api.post("/api/v1/users/refresh-token").send({ refreshToken: first })
      )
    );

    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    expect(results.filter((r) => r.status === 401)).toHaveLength(1);

    // The losing attempt is treated as token reuse, revoking the whole family.
    const winner = results.find((r) => r.status === 200).body.refreshToken;
    await api
      .post("/api/v1/users/refresh-token")
      .send({ refreshToken: winner })
      .expect(401);
  });

  it("revokes a session on logout using the token hash", async () => {
    const login = await api
      .post("/api/v1/users/login")
      .send({ email: creds.email, password: creds.password })
      .expect(200);

    await api
      .post("/api/v1/users/logout")
      .send({ refreshToken: login.body.refreshToken })
      .expect(204);
    await api
      .post("/api/v1/users/refresh-token")
      .send({ refreshToken: login.body.refreshToken })
      .expect(401);
  });
});

describe("articles", () => {
  it("creates a draft with a slug, rejects duplicates and bad input", async () => {
    const res = await api
      .post("/api/v1/articles")
      .set(auth(token))
      .send({ title: "My First Post", content: "Hello" })
      .expect(201);
    expect(res.body.slug).toBe("my-first-post");
    expect(res.body.published).toBe(false);

    await api
      .post("/api/v1/articles")
      .set(auth(token))
      .send({ title: "My First Post", content: "Hello" })
      .expect(409);

    await api
      .post("/api/v1/articles")
      .set(auth(token))
      .send({ content: "no title" })
      .expect(400);
  });

  it("rejects a title that is longer than the column (400, not 500)", async () => {
    await api
      .post("/api/v1/articles")
      .set(auth(token))
      .send({ title: "x".repeat(300), content: "Hello" })
      .expect(400);
  });

  it("hides drafts from the public until published (and the cache follows)", async () => {
    const before = await api.get("/api/v1/articles").expect(200);
    expect(before.body.data).toHaveLength(0);

    await api
      .patch("/api/v1/articles/my-first-post")
      .set(auth(token))
      .send({ published: true })
      .expect(200);

    const after = await api.get("/api/v1/articles").expect(200);
    expect(after.body.data).toHaveLength(1);
  });

  it("returns 404 for a missing slug and 400 for a malformed one", async () => {
    await api.get("/api/v1/articles/does-not-exist").expect(404);
    await api.get("/api/v1/articles/Bad_Slug!").expect(400);
  });
});

describe("resources", () => {
  it("creates, filters by tag, and deletes", async () => {
    const created = await api
      .post("/api/v1/resources")
      .set(auth(token))
      .send({
        title: "Express docs",
        url: "https://expressjs.com",
        tags: ["Node", "API"],
      })
      .expect(201);
    expect(created.body.tags).toEqual(["node", "api"]);

    const hit = await api
      .get("/api/v1/resources?tags=node")
      .set(auth(token))
      .expect(200);
    expect(hit.body.data).toHaveLength(1);

    const miss = await api
      .get("/api/v1/resources?tags=missing")
      .set(auth(token))
      .expect(200);
    expect(miss.body.data).toHaveLength(0);

    await api
      .delete(`/api/v1/resources/${created.body.id}`)
      .set(auth(token))
      .expect(204);
    await api
      .delete(`/api/v1/resources/${created.body.id}`)
      .set(auth(token))
      .expect(404);
  });
});

describe("links", () => {
  it("creates a link and redirects with a 302", async () => {
    const res = await api
      .post("/api/v1/links")
      .set(auth(token))
      .send({ url: "https://example.com" })
      .expect(201);

    const redirect = await api.get(`/${res.body.code}`).expect(302);
    expect(redirect.headers.location).toBe("https://example.com");
  });

  it("sets an expiry when expiresInDays is given", async () => {
    const res = await api
      .post("/api/v1/links")
      .set(auth(token))
      .send({ url: "https://example.com", expiresInDays: 7 })
      .expect(201);
    expect(res.body.expiresAt).toBeTruthy();

    await api
      .post("/api/v1/links")
      .set(auth(token))
      .send({ url: "https://example.com", expiresInDays: 0 })
      .expect(400);
  });

  it("rejects unsafe URLs and unknown codes", async () => {
    await api
      .post("/api/v1/links")
      .set(auth(token))
      .send({ url: "javascript:alert(1)" })
      .expect(400);
    await api.get("/abcdefghij").expect(404);
  });

  it("returns 410 for an expired link", async () => {
    const res = await api
      .post("/api/v1/links")
      .set(auth(token))
      .send({ url: "https://old.example.com" })
      .expect(201);

    await prisma.short_links.update({
      where: { code: res.body.code },
      data: { expires_at: new Date(Date.now() - 1000) },
    });

    await api.get(`/${res.body.code}`).expect(410);
  });

  it("is idempotent when the same key is replayed", async () => {
    const headers = { ...auth(token), "Idempotency-Key": "test-key-1" };
    const a = await api
      .post("/api/v1/links")
      .set(headers)
      .send({ url: "https://idem.example.com" })
      .expect(201);
    const b = await api
      .post("/api/v1/links")
      .set(headers)
      .send({ url: "https://idem.example.com" })
      .expect(201);

    expect(b.body.code).toBe(a.body.code);
    expect(b.headers["idempotent-replay"]).toBe("true");
  });

  it("rejects the same key with a different body (422)", async () => {
    const headers = { ...auth(token), "Idempotency-Key": "test-key-2" };
    await api
      .post("/api/v1/links")
      .set(headers)
      .send({ url: "https://one.example.com" })
      .expect(201);
    await api
      .post("/api/v1/links")
      .set(headers)
      .send({ url: "https://two.example.com" })
      .expect(422);
  });

  it("fails closed with 503 when Redis is unavailable", async () => {
    const before = await prisma.short_links.count();
    const spy = vi
      .spyOn(redis, "set")
      .mockRejectedValue(new Error("Redis down"));
    try {
      await api
        .post("/api/v1/links")
        .set({ ...auth(token), "Idempotency-Key": "redis-down-key" })
        .send({ url: "https://down.example.com" })
        .expect(503);
    } finally {
      spy.mockRestore();
    }
    expect(await prisma.short_links.count()).toBe(before);
  });
});

describe("observability", () => {
  it("returns an X-Request-Id and echoes a supplied one", async () => {
    const res = await api.get("/health").expect(200);
    expect(res.headers["x-request-id"]).toBeTruthy();

    const echoed = await api
      .get("/health")
      .set("X-Request-Id", "abc-1")
      .expect(200);
    expect(echoed.headers["x-request-id"]).toBe("abc-1");
  });

  it("sets the helmet security headers", async () => {
    const res = await api.get("/health").expect(200);
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("returns 400 for broken JSON", async () => {
    await api
      .post("/api/v1/users/login")
      .set("Content-Type", "application/json")
      .send('{"email":')
      .expect(400);
  });
});

describe("webhooks", () => {
  it("accepts a correctly signed GitHub payload", async () => {
    const { createHmac } = await import("node:crypto");
    process.env.GITHUB_WEBHOOK_SECRET =
      process.env.GITHUB_WEBHOOK_SECRET || "test-webhook-secret";
    const body = JSON.stringify({ zen: "test" });
    const signature =
      "sha256=" +
      createHmac("sha256", process.env.GITHUB_WEBHOOK_SECRET)
        .update(body)
        .digest("hex");

    await api
      .post("/api/v1/webhooks/github")
      .set("Content-Type", "application/json")
      .set("X-GitHub-Event", "ping")
      .set("X-Hub-Signature-256", signature)
      .send(body)
      .expect(202);
  });

  it("rejects a bad signature (401)", async () => {
    await api
      .post("/api/v1/webhooks/github")
      .set("Content-Type", "application/json")
      .set("X-GitHub-Event", "ping")
      .set("X-Hub-Signature-256", "sha256=deadbeef")
      .send(JSON.stringify({ zen: "test" }))
      .expect(401);
  });
});
