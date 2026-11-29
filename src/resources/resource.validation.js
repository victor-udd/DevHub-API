import { z } from "zod";

export const createResourceSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(255),
  url: z
    .string()
    .url("Valid URL is required")
    .refine(
      (v) => /^https?:\/\//i.test(v),
      "URL must start with http:// or https://"
    ),
  tags: z
    .array(
      z
        .string()
        .trim()
        .min(1)
        .max(30)
        .transform((t) => t.toLowerCase())
    )
    .max(10, "Maximum 10 tags")
    .optional()
    .default([]),
});

export const resourceQuerySchema = z.object({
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
  tags: z.string().trim().min(1).max(200).optional(),
});

export const resourceIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^\d+$/, "ID must be a positive integer")
    .refine((v) => Number(v) <= 2147483647, "ID is too large"),
});
