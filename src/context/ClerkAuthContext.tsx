import {
  AuthenticateWithRedirectCallback,
  ClerkProvider,
  useAuth,
  useClerk,
  useUser,
} from '@clerk/clerk-react';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

export interface VerifiedClerkUser {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string;
  providerLabel: string;
}

export interface ClerkAuthContextValue {
  clerkConfigured: boolean;
  geminiConfigured: boolean;
  isLoaded: boolean;
  isSignedIn: boolean;
  isVerifiedUser: boolean;
  userProfile: VerifiedClerkUser | null;
  getBearerToken: () => Promise<string | null>;
  signOut: () => Promise<void>;
}

const ClerkAuthContext = createContext<ClerkAuthContextValue>({
  clerkConfigured: false,
  geminiConfigured: false,
  isLoaded: true,
  isSignedIn: false,
  isVerifiedUser: false,
  userProfile: null,
  getBearerToken: async () => null,
  signOut: async () => {},
});

function isValidPublishableKey(key?: string | null): key is string {
  return Boolean(
    key &&
      (key.startsWith('pk_test_') || key.startsWith('pk_live_')) &&
      !key.includes('YOUR_CLERK_PUBLISHABLE_KEY'),
  );
}

function ClerkBridge({
  geminiConfigured,
  children,
}: {
  geminiConfigured: boolean;
  children: ReactNode;
}) {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { user } = useUser();
  const { signOut: clerkSignOut } = useClerk();

  const isVerifiedUser = useMemo(() => {
    if (!isSignedIn || !user) return false;
    const hasVerifiedEmail =
      user.primaryEmailAddress?.verification?.status === 'verified' ||
      user.emailAddresses.some((e) => e.verification?.status === 'verified');
    const hasVerifiedExternal = user.verifiedExternalAccounts.length > 0;
    return hasVerifiedEmail || hasVerifiedExternal;
  }, [isSignedIn, user]);

  const userProfile = useMemo<VerifiedClerkUser | null>(() => {
    if (!isSignedIn || !user || !isVerifiedUser) return null;
    const email = user.primaryEmailAddress?.emailAddress || user.emailAddresses[0]?.emailAddress || '';
    const fullName =
      user.fullName ||
      [user.firstName, user.lastName].filter(Boolean).join(' ') ||
      email.split('@')[0] ||
      'Verified Member';
    const provider = user.verifiedExternalAccounts[0]?.provider;
    const providerLabel =
      provider === 'google'
        ? 'Google'
        : provider === 'apple'
          ? 'Apple'
          : 'Verified Email';
    return {
      id: user.id,
      fullName,
      email,
      avatarUrl: user.imageUrl || '',
      providerLabel,
    };
  }, [isSignedIn, user, isVerifiedUser]);

  const getBearerToken = useCallback(async () => {
    try {
      const token = await getToken();
      if (token) return token;
      return await getToken({ skipCache: true });
    } catch {
      return null;
    }
  }, [getToken]);

  const signOut = useCallback(async () => {
    await clerkSignOut({ redirectUrl: '/' });
  }, [clerkSignOut]);

  const value = useMemo<ClerkAuthContextValue>(
    () => ({
      clerkConfigured: true,
      geminiConfigured,
      isLoaded,
      isSignedIn: Boolean(isSignedIn),
      isVerifiedUser,
      userProfile,
      getBearerToken,
      signOut,
    }),
    [
      geminiConfigured,
      isLoaded,
      isSignedIn,
      isVerifiedUser,
      userProfile,
      getBearerToken,
      signOut,
    ],
  );

  // Handle Clerk OAuth redirect callback for Google & Apple sign-in
  if (typeof window !== 'undefined' && window.location.pathname === '/sso-callback') {
    return (
      <div className="min-h-screen flex items-center justify-center p-gutter-lg">
        <div className="glass-card rounded-2xl p-gutter-xl text-center space-y-gutter-md max-w-md w-full">
          <div className="w-12 h-12 mx-auto rounded-full bg-gradient-to-br from-sky-aqua via-mist-aqua to-mint-glow flex items-center justify-center text-cta-ink">
            <span className="material-symbols-outlined text-[24px] animate-spin" aria-hidden="true">
              progress_activity
            </span>
          </div>
          <h1 className="font-headline text-title-lg">Completing secure verification…</h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Verifying your account with Clerk before unlocking your encrypted vault.
          </p>
          <AuthenticateWithRedirectCallback
            signInFallbackRedirectUrl="/?auth=complete"
            signUpFallbackRedirectUrl="/?auth=setup"
          />
        </div>
      </div>
    );
  }

  return (
    <ClerkAuthContext.Provider value={value}>{children}</ClerkAuthContext.Provider>
  );
}

export function ClerkAuthProvider({ children }: { children: ReactNode }) {
  const envKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined;
  const initialKey = isValidPublishableKey(envKey) ? envKey : null;

  const [publishableKey, setPublishableKey] = useState<string | null>(initialKey);
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [configLoaded, setConfigLoaded] = useState(Boolean(initialKey));

  useEffect(() => {
    let active = true;
    fetch('/api/config')
      .then((res) => res.json())
      .then(
        (data: {
          clerkPublishableKey?: string | null;
          clerkConfigured?: boolean;
          geminiConfigured?: boolean;
        }) => {
          if (!active) return;
          if (data.clerkConfigured && isValidPublishableKey(data.clerkPublishableKey)) {
            setPublishableKey(data.clerkPublishableKey);
          }
          setGeminiConfigured(Boolean(data.geminiConfigured));
          setConfigLoaded(true);
        },
      )
      .catch(() => {
        if (active) setConfigLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (publishableKey) {
    return (
      <ClerkProvider publishableKey={publishableKey} afterSignOutUrl="/">
        <ClerkBridge geminiConfigured={geminiConfigured}>{children}</ClerkBridge>
      </ClerkProvider>
    );
  }

  return (
    <ClerkAuthContext.Provider
      value={{
        clerkConfigured: false,
        geminiConfigured,
        isLoaded: configLoaded,
        isSignedIn: false,
        isVerifiedUser: false,
        userProfile: null,
        getBearerToken: async () => null,
        signOut: async () => {},
      }}
    >
      {children}
    </ClerkAuthContext.Provider>
  );
}

export function useClerkAuth() {
  return useContext(ClerkAuthContext);
}
