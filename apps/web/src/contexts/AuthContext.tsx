import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import { ApiError } from "../lib/api-client";
import { authApi } from "../features/auth/auth-api";
import type {
  AuthUser,
  SignInInput,
  SignUpInput,
} from "../features/auth/auth.schemas";

const accessTokenKey = "todo-app.access-token";

interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  isLoading: boolean;
  sessionError: string | null;
  signIn: (credentials: SignInInput) => Promise<void>;
  signUp: (
    credentials: Pick<SignUpInput, "email" | "password">,
  ) => Promise<void>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    window.sessionStorage.getItem(accessTokenKey),
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(accessToken));
  const [sessionError, setSessionError] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    let active = true;
    setIsLoading(true);

    void authApi
      .getCurrentUser(accessToken)
      .then((currentUser) => {
        if (active) {
          setUser(currentUser);
          setSessionError(null);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;

        if (error instanceof ApiError && error.status === 401) {
          window.sessionStorage.removeItem(accessTokenKey);
          setAccessToken(null);
          setUser(null);
          return;
        }

        setSessionError(
          "Your saved session could not be checked. Sign in again or retry when the API is available.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken]);

  const saveSession = useCallback((session: {
    user: AuthUser;
    accessToken: string;
  }) => {
    window.sessionStorage.setItem(accessTokenKey, session.accessToken);
    setSessionError(null);
    setUser(session.user);
    setAccessToken(session.accessToken);
  }, []);

  const signIn = useCallback(
    async (credentials: SignInInput) => {
      const session = await authApi.signIn(credentials);
      saveSession(session);
    },
    [saveSession],
  );

  const signUp = useCallback(
    async (credentials: Pick<SignUpInput, "email" | "password">) => {
      const session = await authApi.signUp(credentials);
      saveSession(session);
    },
    [saveSession],
  );

  const signOut = useCallback(() => {
    window.sessionStorage.removeItem(accessTokenKey);
    setAccessToken(null);
    setUser(null);
    setSessionError(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      accessToken,
      isLoading,
      sessionError,
      signIn,
      signUp,
      signOut,
    }),
    [user, accessToken, isLoading, sessionError, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}
