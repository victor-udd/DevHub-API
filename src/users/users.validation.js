import z from "zod";

export const createUserSchema = z.object({
  username: z.string().min(3, "Username is required"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(3, "Password must be entered correctly"),
});

export const updateUserSchema = z
  .object({
    username: z.string().min(1, "Username is required").optional(),
    email: z.string().email("Enter a valid email").optional(),
    password: z
      .string()
      .min(6, "Password must be at least 6 characters")
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update the user",
  });

export const idParamSchema = z.object({
  id: z.string().regex(/^\d+$/, "ID must be a positive integer"),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token is required"),
});
