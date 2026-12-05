import { z } from "zod";

const emailSchema = z.string().trim().toLowerCase().pipe(z.email());
const fitsPasswordHash = (password: string) =>
  new TextEncoder().encode(password).length <= 72;
const passwordSchema = z
  .string()
  .min(12, "Use at least 12 characters.")
  .refine(
    fitsPasswordHash,
    "Use no more than 72 UTF-8 bytes.",
  );

export const signInSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, "Enter your password.")
    .refine(fitsPasswordHash, "Use no more than 72 UTF-8 bytes."),
});

export const signUpSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const authUserSchema = z.object({
  id: z.string(),
  email: z.email(),
  createdAt: z.iso.datetime(),
});

export const authSessionSchema = z.object({
  user: authUserSchema,
  accessToken: z.string().min(1),
});

export const currentUserSchema = z.object({
  user: authUserSchema,
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;
