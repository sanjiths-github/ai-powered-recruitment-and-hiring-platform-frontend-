'use client';

// ======================================================
// 1. Backend-backed account forms with shared validation and pending states
// ======================================================
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import { LoaderCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/forms/form-field';
import { PasswordInput } from '@/components/forms/password-input';
import { useAuth } from '@/providers/auth-provider';
import { data, api } from '@/services/api/client';
import {
  loginSchema,
  registerSchema,
  emailSchema,
  resetSchema,
  verifySchema,
} from '../schemas/auth.schemas';
import { useSession } from '@/stores/session.store';
import type { User } from '@/types/api';

function FormError({ message }: { message?: string }) {
  return message ? (
    <p className="form-alert" role="alert">
      {message}
    </p>
  ) : null;
}
function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <Button type="submit" className="full-width" disabled={pending}>
      {pending && <LoaderCircle className="spin" size={17} />}
      {children}
    </Button>
  );
}

export function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });
  const mutation = useMutation({
    mutationFn: async (values: z.infer<typeof loginSchema>) => {
      router.replace(await login(values.email, values.password));
    },
  });
  return (
    <>
      <p className="eyebrow">YOUR NEXT GREAT HIRE STARTS HERE</p>
      <h1>Welcome back.</h1>
      <p className="form-intro">Sign in to your recruiter workspace.</p>
      <form
        noValidate
        onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
        className="form-stack"
      >
        <Field label="Work email" id="email" error={form.formState.errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            aria-invalid={Boolean(form.formState.errors.email)}
            {...form.register('email')}
          />
        </Field>
        <Field label="Password" id="password" error={form.formState.errors.password?.message}>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            {...form.register('password')}
          />
        </Field>
        <div className="form-link-row">
          <span>Secure access. One workspace.</span>
          <Link href="/forgot-password">Forgot password?</Link>
        </div>
        <FormError message={mutation.error?.message} />
        <Submit pending={mutation.isPending}>Sign in</Submit>
      </form>
      <p className="form-switch">
        New to RemoteSaaS? <Link href="/register/recruiter">Create a recruiter account</Link>
      </p>
      <div className="local-note">
        Local development workspace. Use your registered account or a configured demo recruiter.
      </div>
    </>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [termsOpen, setTermsOpen] = useState(false);
  const form = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '', terms: false },
  });
  const mutation = useMutation({
    mutationFn: async (values: z.infer<typeof registerSchema>) => {
      await api('/auth/register/recruiter', {
        auth: false,
        method: 'POST',
        body: { name: values.name, email: values.email, password: values.password },
      });
      router.push(`/verify-email?email=${encodeURIComponent(values.email)}`);
    },
  });
  return (
    <>
      <p className="eyebrow">A BETTER WAY TO BUILD YOUR TEAM</p>
      <h1>Create your recruiter account</h1>
      <p className="form-intro">Great teams begin with the right connection.</p>
      <form
        noValidate
        onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
        className="form-stack"
      >
        <Field label="Full name" id="name" error={form.formState.errors.name?.message}>
          <Input
            id="name"
            autoComplete="name"
            placeholder="Your full name"
            {...form.register('name')}
          />
        </Field>
        <Field label="Work email" id="email" error={form.formState.errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            {...form.register('email')}
          />
        </Field>
        <Field
          label="Password"
          id="password"
          error={form.formState.errors.password?.message}
          hint="At least 12 characters. A longer, unique passphrase is best."
        >
          <PasswordInput id="password" autoComplete="new-password" {...form.register('password')} />
        </Field>
        <Field
          label="Confirm password"
          id="confirmPassword"
          error={form.formState.errors.confirmPassword?.message}
        >
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            {...form.register('confirmPassword')}
          />
        </Field>
        <label className="checkbox-label">
          <input type="checkbox" {...form.register('terms')} />
          <span>
            I agree to the{' '}
            <button type="button" className="text-link" onClick={() => setTermsOpen(!termsOpen)}>
              local preview terms and privacy notice
            </button>
            .
          </span>
        </label>
        {termsOpen && (
          <div className="local-note">
            This is a local development preview. Use fictional recruitment information only. Account
            and application data is stored in your configured local PostgreSQL database; complete
            retention and erasure policies are not yet implemented. No payment is collected.
          </div>
        )}
        {form.formState.errors.terms && (
          <p className="field-error">{form.formState.errors.terms.message}</p>
        )}
        <FormError message={mutation.error?.message} />
        <Submit pending={mutation.isPending}>Create account</Submit>
      </form>
      <p className="form-switch">
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
    </>
  );
}

export function ForgotPasswordForm() {
  const form = useForm({ resolver: zodResolver(emailSchema), defaultValues: { email: '' } });
  const mutation = useMutation({
    mutationFn: (values: z.infer<typeof emailSchema>) =>
      api('/auth/forgot-password', { auth: false, method: 'POST', body: values }),
  });
  return (
    <>
      <p className="eyebrow">LET’S GET YOU BACK IN</p>
      <h1>Forgot your password?</h1>
      <p className="form-intro">We’ll help you securely reset your access.</p>
      {mutation.isSuccess ? (
        <div className="success-state">
          <CheckCircle2 />
          <h2>Check your email</h2>
          <p>
            If an eligible account exists, a reset message has been sent. In local development,
            check the configured mock inbox or Mailpit.
          </p>
          <Button asChild>
            <Link href="/reset-password">I have a reset token</Link>
          </Button>
        </div>
      ) : (
        <form
          className="form-stack"
          noValidate
          onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
        >
          <Field label="Work email" id="email" error={form.formState.errors.email?.message}>
            <Input id="email" autoComplete="email" type="email" {...form.register('email')} />
          </Field>
          <FormError message={mutation.error?.message} />
          <Submit pending={mutation.isPending}>Send reset link</Submit>
        </form>
      )}
      <p className="form-switch">
        <Link href="/login">Back to sign in</Link>
      </p>
    </>
  );
}

export function ResetPasswordForm() {
  const params = useSearchParams();
  const router = useRouter();
  const form = useForm({
    resolver: zodResolver(resetSchema),
    defaultValues: { token: params.get('token') ?? '', password: '', confirmPassword: '' },
  });
  const mutation = useMutation({
    mutationFn: async (values: z.infer<typeof resetSchema>) => {
      await api('/auth/reset-password', {
        auth: false,
        method: 'POST',
        body: { token: values.token, password: values.password },
      });
      router.replace('/login?reset=success');
    },
  });
  return (
    <>
      <p className="eyebrow">A FRESH START</p>
      <h1>Create a new password</h1>
      <p className="form-intro">Choose a unique password for your workspace.</p>
      <form
        className="form-stack"
        noValidate
        onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
      >
        <Field
          label="Reset token"
          id="token"
          error={form.formState.errors.token?.message}
          hint="Use the token from your reset email. It expires after 15 minutes."
        >
          <Input id="token" autoComplete="off" {...form.register('token')} />
        </Field>
        <Field
          label="New password"
          id="password"
          error={form.formState.errors.password?.message}
          hint="Use 12 or more characters, up to 72 UTF-8 bytes."
        >
          <PasswordInput id="password" autoComplete="new-password" {...form.register('password')} />
        </Field>
        <Field
          label="Confirm password"
          id="confirmPassword"
          error={form.formState.errors.confirmPassword?.message}
        >
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            {...form.register('confirmPassword')}
          />
        </Field>
        <FormError message={mutation.error?.message} />
        <Submit pending={mutation.isPending}>Reset password</Submit>
      </form>
      <p className="form-switch">
        <Link href="/login">Back to sign in</Link>
      </p>
    </>
  );
}

export function VerifyEmailForm() {
  const params = useSearchParams();
  const router = useRouter();
  const user = useSession((state) => state.user);
  const [email, setEmail] = useState(params.get('email') ?? user?.email ?? '');
  const [cooldown, setCooldown] = useState(false);
  const form = useForm({
    resolver: zodResolver(verifySchema),
    defaultValues: { token: params.get('token') ?? '' },
  });
  const mutation = useMutation({
    mutationFn: async (values: z.infer<typeof verifySchema>) => {
      await api('/auth/verify-email', { auth: false, method: 'POST', body: values });
      if (useSession.getState().accessToken) {
        useSession.getState().setUser(await data<User>('/auth/me'));
      }
    },
  });
  const resend = useMutation({
    mutationFn: async () => {
      const value = emailSchema.parse({ email });
      await api('/auth/resend-verification', { auth: false, method: 'POST', body: value });
      setCooldown(true);
      setTimeout(() => setCooldown(false), 60000);
    },
  });
  return (
    <>
      <p className="eyebrow">ONE QUICK CHECK</p>
      <h1>Verify your email</h1>
      <p className="form-intro">A secure link or token confirms that this email belongs to you.</p>
      {mutation.isSuccess || user?.emailVerifiedAt ? (
        <div className="success-state">
          <CheckCircle2 />
          <h2>You’re verified.</h2>
          <p>Your account is ready for the next step.</p>
          <Button onClick={() => router.replace(user ? '/recruiter/onboarding/profile' : '/login')}>
            Continue
          </Button>
        </div>
      ) : (
        <>
          <form
            className="form-stack"
            noValidate
            onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
          >
            <Field
              label="Verification token"
              id="token"
              hint="In local development, open the verification message in the backend mock inbox or Mailpit."
              error={form.formState.errors.token?.message}
            >
              <Input
                id="token"
                autoComplete="off"
                placeholder="Paste your email verification token"
                {...form.register('token')}
              />
            </Field>
            <FormError message={mutation.error?.message} />
            <Submit pending={mutation.isPending}>Verify email</Submit>
          </form>
          <div className="resend-section">
            <Field label="Work email" id="resend-email">
              <Input
                id="resend-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </Field>
            <Button
              variant="outline"
              className="full-width"
              disabled={resend.isPending || cooldown}
              onClick={() => resend.mutate()}
            >
              {cooldown ? 'Email sent · wait 60 seconds' : 'Resend verification email'}
            </Button>
            <FormError message={resend.error?.message} />
          </div>
        </>
      )}
      <p className="form-switch">
        <Link href="/login">Return to sign in</Link>
      </p>
    </>
  );
}
