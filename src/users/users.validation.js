import { z } from "zod";

const MAX = 255;

export const createUserSchema = z.object({
  username: z
    .string()
    .min(3, "Username is required")
    .max(MAX, "Username is too long"),
  email: z
    .string()
    .email("Enter a valid email")
    .max(MAX, "Email is too long"),
  // bcrypt ignores everything past 72 bytes
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(72, "Password must be at most 72 characters"),
});

export const loginSchema = z.object({
  email: z
    .string()
    .email("Enter a valid email")
    .max(MAX, "Email is too long"),
  password: z
    .string()
    .min(3, "Password must be entered correctly")
    .max(72, "Password must be at most 72 characters"),
});

export const updateUserSchema = z
  .object({
    username: z
      .string()
      .min(1, "Username is required")
      .max(MAX, "Username is too long")
      .optional(),
    email: z
      .string()
      .email("Enter a valid email")
      .max(MAX, "Email is too long")
      .optional(),
    password: z
      .string()
      .min(6, "Password must be at least 6 characters")
      .max(72, "Password must be at most 72 characters")
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update the user",
  });

export const idParamSchema = z.object({
  id: z.string().regex(/^\d+$/, "ID must be a positive integer"),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token is required").max(2048),
});
