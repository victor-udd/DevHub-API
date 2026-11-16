import { z } from "zod";

export const createArticleSchema = z.object({
  title: z.string().min(1, "Title is required").max(255, "Title is too long"),
  content: z
    .string()
    .min(1, "Content is required")
    .max(100000, "Content is too long"),
  published: z.boolean().optional(),
});

export const slugParamSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug format"),
});

export const paginationSchema = z.object({
  page: z
    .string()
    .regex(/^[1-9]\d*$/, "page must be a positive integer")
    .optional()
    .default("1"),
  limit: z
    .string()
    .regex(/^[1-9]\d*$/, "limit must be a positive integer")
    .refine((v) => Number(v) <= 100, "limit cannot exceed 100")
    .optional()
    .default("10"),
  search: z
    .string()
    .trim()
    .min(1, "search cannot be empty")
    .max(100)
    .optional(),
});

export const updateArticleSchema = z
  .object({
    title: z
      .string()
      .min(1, "Title cannot be empty")
      .max(255, "Title is too long")
      .optional(),
    content: z
      .string()
      .min(1, "Content cannot be empty")
      .max(100000, "Content is too long")
      .optional(),
    published: z.boolean().optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one field to update"
  );
