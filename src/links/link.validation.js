import { z } from "zod";

export const createLinkSchema = z.object({
  url: z
    .string()
    .max(2048, "URL is too long")
    .url("Valid URL is required")
    .refine(
      (v) => /^https?:\/\//i.test(v),
      "URL must start with http:// or https://"
    ),
    expiresInDays: z.number().int().min(1).max(365).optional()
});

export const codeParamSchema = z.object({
  code: z.string().regex(/^[0-9A-Za-z]{1,16}$/, "Invalid code format"),
});
