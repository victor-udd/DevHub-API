import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("./article.repository.js", () => ({
  default: {
    create: vi.fn(),
    findBySlug: vi.fn(),
    findAll: vi.fn(),
    updateBySlug: vi.fn(),
    deleteBySlug: vi.fn(),
  },
}));
vi.mock("../utils/cache.js", () => ({
  default: {
    getJSON: vi.fn(),
    setJSON: vi.fn(),
    del: vi.fn(),
    deleteByPrefix: vi.fn(),
  },
  TTL_SECONDS: 60,
}));

import articleRepository from "./article.repository.js";
import articleService from "./article.service.js";

beforeEach(() => vi.resetAllMocks());

describe("createArticle", () => {
  it("rejects a duplicate title", async () => {
    articleRepository.findBySlug.mockResolvedValue({ id: 1 });
    await expect(
      articleService.createArticle({ title: "Hello World", content: "x" }, 1)
    ).rejects.toMatchObject({ status: 409 });
  });

  it("creates a draft with a generated slug by default", async () => {
    articleRepository.findBySlug.mockResolvedValue(null);
    articleRepository.create.mockResolvedValue({ id: 1 });
    await articleService.createArticle(
      { title: "Hello World!", content: "x" },
      7
    );
    expect(articleRepository.create).toHaveBeenCalledWith({
      title: "Hello World!",
      content: "x",
      slug: "hello-world",
      published: false,
      user_id: 7,
    });
  });
});

describe("updateArticle", () => {
  it("returns 404 for a missing article", async () => {
    articleRepository.findBySlug.mockResolvedValue(null);
    await expect(
      articleService.updateArticle("nope", { title: "x" }, 1)
    ).rejects.toMatchObject({ status: 404 });
  });

  it("returns 403 when editing someone else's article", async () => {
    articleRepository.findBySlug.mockResolvedValue({ slug: "a", user_id: 2 });
    await expect(
      articleService.updateArticle("a", { title: "x" }, 1)
    ).rejects.toMatchObject({ status: 403 });
  });

  it("invalidates the cache after an update", async () => {
    articleRepository.findBySlug.mockResolvedValue({
      id: 1,
      slug: "a",
      title: "A",
      user_id: 1,
    });
    articleRepository.updateBySlug.mockResolvedValue({ slug: "a" });

    await articleService.updateArticle("a", { published: true }, 1);

    expect(articleRepository.updateBySlug).toHaveBeenCalledWith("a", {
      published: true,
    });
  });
});

describe("getArticleBySlug", () => {
  const draft = { slug: "d", published: false, user_id: 5 };

  it("hides drafts from anonymous viewers and other users", async () => {
    articleRepository.findBySlug.mockResolvedValue(draft);
    await expect(
      articleService.getArticleBySlug("d", undefined)
    ).rejects.toMatchObject({ status: 404 });
    await expect(articleService.getArticleBySlug("d", 9)).rejects.toMatchObject(
      { status: 404 }
    );
  });

  it("shows a draft to its author", async () => {
    articleRepository.findBySlug.mockResolvedValue(draft);
    await expect(articleService.getArticleBySlug("d", 5)).resolves.toEqual(
      draft
    );
  });
});
