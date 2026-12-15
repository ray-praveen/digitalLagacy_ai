import { SignIn, SignUp, useSignIn, useSignUp } from '@clerk/clerk-react';
import { AnimatePresence, motion } from 'motion/react';
import { FormEvent, useState } from 'react';
import { useClerkAuth } from '../context/ClerkAuthContext';
import { ViewId } from '../types/legacy';

interface ClerkAuthPanelProps {
  authTab: 'login' | 'signup';
  onChangeTab: (tab: 'login' | 'signup') => void;
  onAuthSuccess: (targetView: ViewId, fullName?: string, email?: string) => void;
  onShowToast: (msg: string) => void;
}

const DISPOSABLE_OR_FAKE_DOMAINS = new Set([
  'example.com',
  'example.org',
  'example.net',
  'test.com',
  'fake.com',
  'mailinator.com',
  'tempmail.com',
  '10minutemail.com',
  'guerrillamail.com',
  'yopmail.com',
  'trashmail.com',
  'throwawaymail.com',
]);

function validateRealEmail(email: string): string | null {
  const clean = email.trim().toLowerCase();
  if (!clean) return 'Email address is required.';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
  if (!emailRegex.test(clean)) {
    return 'Please enter a valid email address (e.g., name@domain.com).';
  }
  const domain = clean.split('@')[1];
  if (DISPOSABLE_OR_FAKE_DOMAINS.has(domain)) {
    return 'Disposable or test email domains are not permitted. Please use a real personal email.';
  }
  return null;
}

function validateRealName(name: string): string | null {
  const clean = name.trim();
  if (clean.length < 2) return 'Please enter your full name (at least 2 characters).';
  if (!/^[a-zA-Z][a-zA-Z\s'.-]{1,}$/.test(clean)) {
    return 'Full name must contain valid alphabetic characters.';
  }
  const lower = clean.toLowerCase();
  if (['test', 'asdf', 'fake', 'user', 'demo', 'admin'].includes(lower)) {
    return 'Please enter your real name to create an encrypted legacy vault.';
  }
  return null;
}

function validatePassword(password: string, isSignup: boolean): string | null {
  if (!password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters long.';
  if (isSignup && (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password))) {
    return 'Password must include at least one letter and one number.';
  }
  return null;
}

function ClerkConfiguredForm({
  authTab,
  onChangeTab,
  onAuthSuccess,
  onShowToast,
}: ClerkAuthPanelProps) {
  const { signIn, isLoaded: signInLoaded, setActive: setSignInActive } = useSignIn();
  const { signUp, isLoaded: signUpLoaded, setActive: setSignUpActive } = useSignUp();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pendingEmailCode, setPendingEmailCode] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [useHostedWidget, setUseHostedWidget] = useState(false);

  const handleOAuth = async (strategy: 'oauth_google' | 'oauth_apple') => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      if (authTab === 'login') {
        if (!signInLoaded || !signIn) return;
        await signIn.authenticateWithRedirect({
          strategy,
          redirectUrl: '/sso-callback',
          redirectUrlComplete: '/?auth=complete',
        });
      } else {
        if (!signUpLoaded || !signUp) return;
        await signUp.authenticateWithRedirect({
          strategy,
          redirectUrl: '/sso-callback',
          redirectUrlComplete: '/?auth=setup',
        });
      }
    } catch (err) {
      const msg =
        (err as { errors?: { longMessage?: string; message?: string }[] })?.errors?.[0]
          ?.longMessage ||
        (err as { errors?: { message?: string }[] })?.errors?.[0]?.message ||
        `Unable to start ${strategy === 'oauth_google' ? 'Google' : 'Apple'} sign-in. Ensure the provider is enabled in your Clerk Dashboard.`;
      setErrorMsg(msg);
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const emailErr = validateRealEmail(email);
    if (emailErr) {
      setErrorMsg(emailErr);
      return;
    }

    if (authTab === 'signup') {
      const nameErr = validateRealName(fullName);
      if (nameErr) {
        setErrorMsg(nameErr);
        return;
      }
    }

    const passErr = validatePassword(password, authTab === 'signup');
    if (passErr) {
      setErrorMsg(passErr);
      return;
    }

    setSubmitting(true);
    try {
      if (authTab === 'login') {
        if (!signInLoaded || !signIn) return;
        const result = await signIn.create({
          identifier: email.trim(),
          password,
        });

        if (result.status === 'complete' && result.createdSessionId) {
          await setSignInActive({ session: result.createdSessionId });
          onShowToast('Verified with Clerk. Opening your vault.');
          onAuthSuccess('dash', fullName.trim() || undefined, email.trim());
        } else {
          setErrorMsg(
            'Additional verification is required by Clerk. Please use the Clerk widget below or verify via Google/Apple.',
          );
        }
      } else {
        if (!signUpLoaded || !signUp) return;
        const [firstName, ...rest] = fullName.trim().split(/\s+/);
        const lastName = rest.join(' ');
        await signUp.create({
          firstName,
          lastName: lastName || undefined,
          emailAddress: email.trim(),
          password,
        });
        await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
        setPendingEmailCode(true);
        onShowToast(`Verification code sent to ${email.trim()}.`);
      }
    } catch (err) {
      const msg =
        (err as { errors?: { longMessage?: string; message?: string }[] })?.errors?.[0]
          ?.longMessage ||
        (err as { errors?: { message?: string }[] })?.errors?.[0]?.message ||
        'Authentication failed. Only verified real accounts are permitted.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyEmailCode = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!verificationCode.trim() || verificationCode.trim().length < 6) {
      setErrorMsg('Please enter the 6-digit verification code from your email.');
      return;
    }
    if (!signUpLoaded || !signUp) return;

    setSubmitting(true);
    try {
      const attempt = await signUp.attemptEmailAddressVerification({
        code: verificationCode.trim(),
      });
      if (attempt.status === 'complete' && attempt.createdSessionId) {
        await setSignUpActive({ session: attempt.createdSessionId });
        onShowToast('Email verified. Let’s set up your encrypted vault.');
        onAuthSuccess('setup', fullName.trim(), email.trim());
      } else {
        setErrorMsg('Verification incomplete. Please check the code and try again.');
      }
    } catch (err) {
      const msg =
        (err as { errors?: { longMessage?: string; message?: string }[] })?.errors?.[0]
          ?.longMessage ||
        'Invalid or expired verification code.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (useHostedWidget) {
    return (
      <div className="space-y-gutter-md flex flex-col items-center">
        <div className="w-full flex items-center justify-between">
          <span className="font-label text-label-sm text-light-secondary dark:text-dark-secondary">
            Clerk Verified Auth
          </span>
          <button
            type="button"
            onClick={() => setUseHostedWidget(false)}
            className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
          >
            Back to custom view
          </button>
        </div>
        {authTab === 'login' ? (
          <SignIn
            routing="hash"
            fallbackRedirectUrl="/?auth=complete"
            signUpFallbackRedirectUrl="/?auth=setup"
          />
        ) : (
          <SignUp
            routing="hash"
            fallbackRedirectUrl="/?auth=setup"
            signInFallbackRedirectUrl="/?auth=complete"
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-gutter-md">
      {/* OAuth Providers: Continue with Google / Apple */}
      {!pendingEmailCode && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <motion.button
              type="button"
              whileHover={{ y: -2, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              disabled={submitting}
              onClick={() => handleOAuth('oauth_google')}
              className="rounded-full py-2.5 px-4 glass-card flex items-center justify-center gap-2 font-label text-label-lg text-light-on-surface dark:text-dark-on-surface disabled:opacity-50"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46c-.28 1.5-1.12 2.77-2.39 3.62v3.01h3.87c2.26-2.08 3.58-5.15 3.58-8.84z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.87-3.01c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11C3.25 21.31 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.27A7.22 7.22 0 0 1 4.9 12c0-.79.14-1.56.37-2.27V6.62H1.27A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4-3.11z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.27 6.62l4 3.11c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              <span>Continue with Google</span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -2, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              disabled={submitting}
              onClick={() => handleOAuth('oauth_apple')}
              className="rounded-full py-2.5 px-4 glass-card flex items-center justify-center gap-2 font-label text-label-lg text-light-on-surface dark:text-dark-on-surface disabled:opacity-50"
            >
              <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M16.36 1.64c0 1.14-.42 2.2-1.18 3.01-.81.86-2.01 1.52-3.22 1.43-.14-1.1.38-2.26 1.14-3.04.81-.83 2.13-1.45 3.26-1.4zM20.66 17.34c-.53 1.21-.78 1.75-1.46 2.82-.95 1.49-2.28 3.35-3.93 3.37-1.47.02-1.85-.96-3.84-.95-1.99.01-2.41.97-3.88.95-1.65-.02-2.91-1.69-3.86-3.18-2.65-4.14-2.93-9-1.29-11.55 1.16-1.81 3-2.87 4.74-2.87 1.77 0 2.88.97 4.35.97 1.42 0 2.29-.97 4.34-.97 1.55 0 3.19.85 4.35 2.31-3.82 2.09-3.2 7.54.48 9.1z" />
              </svg>
              <span>Continue with Apple</span>
            </motion.button>
          </div>

          <div className="flex items-center gap-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="h-px flex-1 bg-light-outline-variant/40 dark:bg-dark-outline-variant/40" />
            <span className="font-label text-label-sm">or continue with verified email</span>
            <span className="h-px flex-1 bg-light-outline-variant/40 dark:bg-dark-outline-variant/40" />
          </div>
        </>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl p-3 bg-light-error-container/85 text-light-on-error-container font-body text-body-md flex items-start gap-2"
        >
          <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
            gpp_maybe
          </span>
          <span>{errorMsg}</span>
        </div>
      )}

      <AnimatePresence mode="wait">
      {!pendingEmailCode ? (
        <motion.form
          key={`form-${authTab}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.22 }}
          className="space-y-gutter-md"
          onSubmit={handleSubmit}
          noValidate
        >
          {authTab === 'signup' && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              transition={{ duration: 0.2 }}
            >
              <label
                htmlFor="clerk-auth-name"
                className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1"
              >
                Full Name
              </label>
              <input
                id="clerk-auth-name"
                type="text"
                required
                placeholder="Glenn Parker"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl px-gutter-md py-3 bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:ring-2 focus:ring-light-primary focus:border-transparent outline-none transition-shadow"
              />
            </motion.div>
          )}

          <div>
            <label
              htmlFor="clerk-auth-email"
              className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1"
            >
              Real Email Address
            </label>
            <input
              id="clerk-auth-email"
              type="email"
              required
              placeholder="you@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded px-gutter-md py-3 bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:ring-2 focus:ring-light-primary focus:border-transparent outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="clerk-auth-pass"
              className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1"
            >
              Password
            </label>
            <input
              id="clerk-auth-pass"
              type="password"
              required
              placeholder="Minimum 8 characters (letters & numbers)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded px-gutter-md py-3 bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:ring-2 focus:ring-light-primary focus:border-transparent outline-none"
            />
          </div>

          {/* Clerk Captcha mount target */}
          <div id="clerk-captcha" />

          <motion.button
            type="submit"
            whileHover={{ y: -2, scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            disabled={submitting}
            className="w-full rounded-full py-3.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink shadow-md disabled:opacity-50"
          >
            <span className="font-label text-label-lg">
              {submitting
                ? 'Verifying with Clerk…'
                : authTab === 'login'
                  ? 'Log in to vault'
                  : 'Create verified account'}
            </span>
          </motion.button>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => onChangeTab(authTab === 'login' ? 'signup' : 'login')}
              className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:underline"
            >
              {authTab === 'login' ? 'Need an account? Sign up' : 'Already verified? Log in'}
            </button>
            <button
              type="button"
              onClick={() => setUseHostedWidget(true)}
              className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
            >
              Use Clerk widget
            </button>
          </div>
        </motion.form>
      ) : (
        <motion.form
          key="form-otp"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.22 }}
          className="space-y-gutter-md"
          onSubmit={handleVerifyEmailCode}
        >
          <div className="rounded-xl p-gutter-md bg-light-secondary-container/45 text-light-on-secondary-container font-body text-body-md">
            We sent a 6-digit verification code to <strong>{email}</strong>. Enter it below to prove you are a real user and unlock your vault.
          </div>
          <div>
            <label
              htmlFor="clerk-otp-code"
              className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1"
            >
              6-Digit Verification Code
            </label>
            <input
              id="clerk-otp-code"
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              placeholder="123456"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
              className="w-full text-center tracking-[0.4em] rounded px-gutter-md py-3 bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-headline text-title-lg tabular-nums outline-none focus:ring-2 focus:ring-light-primary"
            />
          </div>
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => {
                setPendingEmailCode(false);
                setVerificationCode('');
              }}
              className="rounded-full px-gutter-lg py-3 glass-card font-label text-label-lg"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-full py-3 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink shadow-sm font-label text-label-lg disabled:opacity-50"
            >
              {submitting ? 'Confirming…' : 'Verify & enter vault'}
            </button>
          </div>
        </motion.form>
      )}
      </AnimatePresence>
    </div>
  );
}

export function ClerkAuthPanel(props: ClerkAuthPanelProps) {
  const { clerkConfigured, isLoaded } = useClerkAuth();
  const [previewEmail, setPreviewEmail] = useState('');
  const [previewName, setPreviewName] = useState('');
  const [previewPassword, setPreviewPassword] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  if (!isLoaded) {
    return (
      <div className="py-12 text-center font-body text-body-md text-light-on-surface-variant">
        Initializing Clerk security…
      </div>
    );
  }

  if (clerkConfigured) {
    return <ClerkConfiguredForm {...props} />;
  }

  // Strict unconfigured fallback: validates fields and blocks unauthenticated/fake users from accessing the vault
  const handleUnconfiguredSubmit = (e: FormEvent) => {
    e.preventDefault();
    const emailErr = validateRealEmail(previewEmail);
    if (emailErr) {
      setValidationError(emailErr);
      return;
    }
    if (props.authTab === 'signup') {
      const nameErr = validateRealName(previewName);
      if (nameErr) {
        setValidationError(nameErr);
        return;
      }
    }
    const passErr = validatePassword(previewPassword, props.authTab === 'signup');
    if (passErr) {
      setValidationError(passErr);
      return;
    }
    setValidationError(
      'Access denied: Clerk authentication is required to verify real users. Add VITE_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY in .env.local (with Google, Apple, and Email verification enabled in Clerk) to sign in.',
    );
  };

  return (
    <div className="space-y-gutter-md">
      <div className="rounded-xl p-3 bg-light-tertiary-container/45 text-light-on-tertiary-container dark:text-dark-tertiary font-body text-label-sm flex items-start gap-2">
        <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
          verified_user
        </span>
        <span>
          <strong>Strict Real-User Gate Active:</strong> Configure{' '}
          <code>VITE_CLERK_PUBLISHABLE_KEY</code> and <code>CLERK_SECRET_KEY</code> in{' '}
          <code>.env.local</code> to activate live Google, Apple, and email-verified Clerk login.
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
        <button
          type="button"
          onClick={() =>
            setValidationError(
              'Google Sign-In requires VITE_CLERK_PUBLISHABLE_KEY in .env.local with Google OAuth enabled in Clerk.',
            )
          }
          className="rounded-full py-2.5 px-4 glass-card flex items-center justify-center gap-2 font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46c-.28 1.5-1.12 2.77-2.39 3.62v3.01h3.87c2.26-2.08 3.58-5.15 3.58-8.84z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.87-3.01c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11C3.25 21.31 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.27 14.27A7.22 7.22 0 0 1 4.9 12c0-.79.14-1.56.37-2.27V6.62H1.27A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4-3.11z"
            />
            <path
              fill="#EA4335"
              d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.27 6.62l4 3.11c.95-2.85 3.6-4.96 6.73-4.96z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setValidationError(
              'Apple Sign-In requires VITE_CLERK_PUBLISHABLE_KEY in .env.local with Apple OAuth enabled in Clerk.',
            )
          }
          className="rounded-full py-2.5 px-4 glass-card flex items-center justify-center gap-2 font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
        >
          <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M16.36 1.64c0 1.14-.42 2.2-1.18 3.01-.81.86-2.01 1.52-3.22 1.43-.14-1.1.38-2.26 1.14-3.04.81-.83 2.13-1.45 3.26-1.4zM20.66 17.34c-.53 1.21-.78 1.75-1.46 2.82-.95 1.49-2.28 3.35-3.93 3.37-1.47.02-1.85-.96-3.84-.95-1.99.01-2.41.97-3.88.95-1.65-.02-2.91-1.69-3.86-3.18-2.65-4.14-2.93-9-1.29-11.55 1.16-1.81 3-2.87 4.74-2.87 1.77 0 2.88.97 4.35.97 1.42 0 2.29-.97 4.34-.97 1.55 0 3.19.85 4.35 2.31-3.82 2.09-3.2 7.54.48 9.1z" />
          </svg>
          <span>Continue with Apple</span>
        </button>
      </div>

      {validationError && (
        <div
          role="alert"
          className="rounded-xl p-3 bg-light-error-container/85 text-light-on-error-container font-body text-body-md flex items-start gap-2"
        >
          <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
            lock
          </span>
          <span>{validationError}</span>
        </div>
      )}

      <form className="space-y-gutter-md" onSubmit={handleUnconfiguredSubmit} noValidate>
        {props.authTab === 'signup' && (
          <div>
            <label
              htmlFor="auth-name-check"
              className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1"
            >
              Full Name
            </label>
            <input
              id="auth-name-check"
              type="text"
              placeholder="Glenn Parker"
              value={previewName}
              onChange={(e) => setPreviewName(e.target.value)}
              className="w-full rounded px-gutter-md py-3 bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md outline-none focus:ring-2 focus:ring-light-primary"
            />
          </div>
        )}
        <div>
          <label
            htmlFor="auth-email-check"
            className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1"
          >
            Real Email Address
          </label>
          <input
            id="auth-email-check"
            type="email"
            placeholder="you@domain.com"
            value={previewEmail}
            onChange={(e) => setPreviewEmail(e.target.value)}
            className="w-full rounded px-gutter-md py-3 bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md outline-none focus:ring-2 focus:ring-light-primary"
          />
        </div>
        <div>
          <label
            htmlFor="auth-pass-check"
            className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1"
          >
            Password
          </label>
          <input
            id="auth-pass-check"
            type="password"
            placeholder="Minimum 8 characters (letters & numbers)"
            value={previewPassword}
            onChange={(e) => setPreviewPassword(e.target.value)}
            className="w-full rounded px-gutter-md py-3 bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md outline-none focus:ring-2 focus:ring-light-primary"
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-full py-3.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink shadow-sm hover:-translate-y-0.5 transition-transform"
        >
          <span className="font-label text-label-lg">
            {props.authTab === 'login' ? 'Log in to vault' : 'Create verified account'}
          </span>
        </button>
      </form>
    </div>
  );
}
