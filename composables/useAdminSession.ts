const ADMIN_SESSION_MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000;

let expiryTimer: ReturnType<typeof setTimeout> | undefined;
let focusListenerRegistered = false;

export const useAdminSession = () => {
  const router = useRouter();
  const getAuth = useFirebaseAuth();

  const expireSession = async (expectedSignInTime?: string | null) => {
    const auth = await getAuth();
    if (
      expectedSignInTime &&
      auth.currentUser?.metadata.lastSignInTime !== expectedSignInTime
    ) {
      return;
    }

    const { signOut } = await import("firebase/auth");
    await signOut(auth);
    await router.replace("/");
  };

  const enforceExpiry = async (lastSignInTime: string | null) => {
    const signedInAt = Date.parse(lastSignInTime || "");
    const expiresAt = signedInAt + ADMIN_SESSION_MAX_AGE_MS;
    const remaining = expiresAt - Date.now();

    if (!Number.isFinite(signedInAt) || remaining <= 0) {
      await expireSession();
      return false;
    }

    if (expiryTimer) clearTimeout(expiryTimer);
    expiryTimer = setTimeout(() => {
      void expireSession(lastSignInTime).catch((error) => {
        console.error("Failed to expire admin session:", error);
      });
    }, remaining);

    if (!focusListenerRegistered) {
      window.addEventListener("focus", () => {
        void (async () => {
          const auth = await getAuth();
          const currentSignInTime = auth.currentUser?.metadata.lastSignInTime;
          const currentExpiry = Date.parse(currentSignInTime || "") + ADMIN_SESSION_MAX_AGE_MS;
          if (!Number.isFinite(currentExpiry) || Date.now() >= currentExpiry) {
            await expireSession(currentSignInTime);
          }
        })().catch((error) => {
          console.error("Failed to verify admin session expiry:", error);
        });
      });
      focusListenerRegistered = true;
    }

    return true;
  };

  return { enforceExpiry };
};
