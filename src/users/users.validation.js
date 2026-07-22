import z from "zod";

const createUserSchema = z.object({
  username: z.string().min(3, "Username is required"),
  email: z.string().email("Valid email is required"),
});

export default createUserSchema;