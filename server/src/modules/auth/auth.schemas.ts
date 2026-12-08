import { z } from "zod";

const email = z
  .string({ error: "Please enter your email" })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Please enter a valid email address" }));

const bodyError = { error: "Please enter your email and password" };

export const signupSchema = z.object(
  {
    email,
    password: z
      .string({ error: "Please enter a password" })
      .min(8, "Password must be at least 8 characters")
      .max(200, "Password must be at most 200 characters"),
  },
  bodyError,
);

// No minimum here: a short password is just a wrong password.
export const loginSchema = z.object(
  {
    email,
    password: z
      .string({ error: "Please enter your password" })
      .max(200, "Password must be at most 200 characters"),
  },
  bodyError,
);
