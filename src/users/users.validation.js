import z from "zod";

export const createUserSchema = z.object({
  username: z.string().min(3, "Username is required"),
  email: z.string().email("Valid email is required"),
});

export const updateUserSchema = z.object({
  username: z.string().min(1).optional(),
  email: z.string().email().optional(),
});

export const idParamSchema = z.object({
  id: z.string().regex(/^\d+$/, 'ID must be a positive integer'),
});