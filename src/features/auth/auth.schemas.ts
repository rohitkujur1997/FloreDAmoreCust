import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const signupSchema = z
  .object({
    firstName: z.string().trim().min(2, "First name is required").max(50),
    lastName: z.string().trim().max(50).optional(),
    email: z.string().trim().email("Enter a valid email"),
    phone: z.string().trim().max(20).optional(),
    dateOfBirth: z.string().optional(),
    marketingConsent: z.boolean(),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });
