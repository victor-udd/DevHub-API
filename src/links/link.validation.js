import { z } from "zod";

export const createLinkSchema = z.object({
  url: z
    .string()
    .max(2048, "URL is too long")
    .url("Valid URL is required")
    .refine(
      (value) => /^https?:\/\//i.test(value),
      "URL must start with http:// or https://"
    ),
  expiresInDays: z
    .number()
    .int("expiresInDays must be a whole number")
    .min(1, "expiresInDays must be at least 1")
    .max(365, "expiresInDays cannot exceed 365")
    .optional(),
});

export const codeParamSchema = z.object({
  code: z.string().regex(/^[0-9A-Za-z]{1,16}$/, "Invalid code format"),
});
