import { z } from 'zod';

// 1. Match bcrypt's actual UTF-8 byte limit, not just a character count.
export const password = z
  .string()
  .min(12, 'Use at least 12 characters.')
  .refine(
    (value) => new TextEncoder().encode(value).length <= 72,
    'Use no more than 72 UTF-8 bytes.',
  );
const email = z.string().trim().email('Enter a valid email address.').max(254).toLowerCase();
export const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password.') });
export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name.').max(120),
    email,
    password,
    confirmPassword: z.string(),
    terms: z.boolean().refine(Boolean, 'Please accept the local preview terms to continue.'),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });
export const emailSchema = z.object({ email });
export const resetSchema = z
  .object({
    password,
    confirmPassword: z.string(),
    token: z.string().min(32, 'Paste the full reset token from your email.').max(200),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });
export const verifySchema = z.object({
  token: z.string().min(32, 'Paste the full verification token from your email.').max(200),
});
