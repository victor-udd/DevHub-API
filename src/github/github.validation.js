import { z } from "zod";

export const githubQuerySchema = z.object({
  username: z
    .string()
    .regex(/^[A-Za-z0-9-]{1,39}$/, "Invalid GitHub username")
    .optional(),
});
