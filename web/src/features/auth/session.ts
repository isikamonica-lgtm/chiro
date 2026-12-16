import { useEffect, useSyncExternalStore } from "react";

export type AuthUser = {
  id: number;
  name: string;
  email: string;
  role: string;
  photoUrl?: string | null;
};
type Session = { accessToken: string; user: AuthUser };
export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}
const key = "chiro.session.v1";
const subscribers = new Set<() => void>();

function readSession(): Session | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? "null");
    return value &&
      typeof value.accessToken === "string" &&
      typeof value.user?.id === "number" &&
      typeof value.user.name === "string" &&
      typeof value.user.email === "string" &&
      typeof value.user.role === "string"
      ? value
      : null;
  } catch {
    return null;
  }
}
let session = readSession();
export function useSession() {
  return useSyncExternalStore(
    (listener) => {
      subscribers.add(listener);
      return () => {
        subscribers.delete(listener);
      };
    },
    () => session,
    () => null,
  );
}
function setSession(next: Session | null) {
  session = next;
  try {
    if (next) sessionStorage.setItem(key, JSON.stringify(next));
    else sessionStorage.removeItem(key);
  } catch {
    /* The session remains usable for this visit. */
  }
  subscribers.forEach((listener) => listener());
}
export function signOut() {
  setSession(null);
}
export function getSessionUserId() {
  return session?.user.id;
}
export function updateSessionUser(user: AuthUser) {
  if (session && session.user.id === user.id) setSession({ ...session, user });
}

// Login responses omit profile media. Hydrate once per token, and discard
// responses from a previous session if the person signs out or switches users.
export function useSessionProfileSync() {
  const current = useSession();
  const token = current?.accessToken;
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    authRequest<AuthUser>("me", undefined, controller.signal)
      .then((user) => {
        if (!controller.signal.aborted && session?.accessToken === token &&
            user?.id === session.user.id && typeof user.name === "string" &&
            typeof user.email === "string" && typeof user.role === "string")
          updateSessionUser(user);
      })
      .catch(() => { /* Keep cached identity during temporary connection failures. */ });
    return () => controller.abort();
  }, [token]);
}

export async function apiRequest<T>(
  path: string,
  body?: object,
  signal?: AbortSignal,
  method?: "PATCH" | "DELETE",
): Promise<T> {
  const base = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");
  const multipart = body instanceof FormData;
  const requestSession = session;
  const timeout = multipart ? 125000 : 15000;
  let response: Response;
  try {
    response = await fetch(base + "/" + path, {
      method: method ?? (body ? "POST" : "GET"),
      headers: {
        ...(body && !multipart ? { "Content-Type": "application/json" } : {}),
        ...(requestSession
          ? { Authorization: "Bearer " + requestSession.accessToken }
          : {}),
      },
      body: multipart ? body : body ? JSON.stringify(body) : undefined,
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(timeout)])
        : AbortSignal.timeout(timeout),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error("We couldn’t reach Chiro. Please try again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (
      response.status === 401 &&
      path !== "auth/login" &&
      path !== "auth/register"
    ) {
      if (session?.accessToken === requestSession?.accessToken) signOut();
      throw new ApiError("Please sign in again to continue.", response.status);
    }
    const message = data?.message;
    throw new ApiError(
      typeof message === "string"
        ? message
        : Array.isArray(message)
          ? message.join(" ")
          : "Something went wrong. Please try again.",
      response.status,
    );
  }
  return data as T;
}
export function authRequest<T>(
  path: string,
  body?: object,
  signal?: AbortSignal,
  method?: "PATCH",
) {
  return apiRequest<T>("auth/" + path, body, signal, method);
}
export async function authenticate(mode: "login" | "register", body: object) {
  const result = await authRequest<Session>(mode, body);
  if (!result?.accessToken || !result.user?.id)
    throw new Error("We couldn’t sign you in. Please try again.");
  setSession(result);
}
export function safeReturnPath(path: string | null) {
  return path?.startsWith("/") &&
    !path.startsWith("//") &&
    !path.includes("\\") &&
    !/^\/(sign-in|sign-up|sign-out)([/?#]|$)/.test(path)
    ? path
    : "/products";
}
