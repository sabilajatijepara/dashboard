import { getHeader, createError, type H3Event } from "h3";
import { getAuth } from "firebase-admin/auth";
import { getAppCheck } from "firebase-admin/app-check";
import { getFirestore } from "firebase-admin/firestore";

const ADMIN_SESSION_MAX_AGE_SECONDS = 3 * 24 * 60 * 60;
const ADMIN_API_RATE_LIMIT = 60;
const ADMIN_API_RATE_WINDOW_MS = 15 * 60 * 1000;

async function enforceAdminApiRateLimit(uid: string) {
  const now = Date.now();
  const windowStartedAt = Math.floor(now / ADMIN_API_RATE_WINDOW_MS) * ADMIN_API_RATE_WINDOW_MS;
  const db = getFirestore();
  const rateLimitRef = db.collection("_adminApiRateLimits").doc(uid);
  let limited = false;

  await db.runTransaction(async (transaction) => {
    limited = false;
    const snapshot = await transaction.get(rateLimitRef);
    const data = snapshot.data();
    const currentCount = data?.windowStartedAt === windowStartedAt ? Number(data.count) || 0 : 0;

    if (currentCount >= ADMIN_API_RATE_LIMIT) {
      limited = true;
      return;
    }

    transaction.set(rateLimitRef, {
      windowStartedAt,
      count: currentCount + 1,
    });
  });

  if (limited) {
    throw createError({
      statusCode: 429,
      statusMessage: "Too many admin requests",
    });
  }
}

export async function requireAdmin(event: H3Event) {
  const authorization = getHeader(event, "authorization");

  if (!authorization?.startsWith("Bearer ")) {
    throw createError({
      statusCode: 401,
      statusMessage: "Unauthorized",
    });
  }

  const idToken = authorization.slice("Bearer ".length).trim();

  if (!idToken) {
    throw createError({
      statusCode: 401,
      statusMessage: "Unauthorized",
    });
  }

  let decodedToken;
  try {
    decodedToken = await getAuth().verifyIdToken(idToken);
  } catch {
    throw createError({
      statusCode: 401,
      statusMessage: "Unauthorized",
    });
  }

  if (
    !Number.isFinite(decodedToken.auth_time) ||
    Date.now() / 1000 - decodedToken.auth_time >= ADMIN_SESSION_MAX_AGE_SECONDS
  ) {
    throw createError({
      statusCode: 401,
      statusMessage: "Session expired",
    });
  }

  const config = useRuntimeConfig();
  const adminEmail = config.adminEmail?.toLowerCase();
  if (!adminEmail || decodedToken.email?.toLowerCase() !== adminEmail) {
    throw createError({
      statusCode: 403,
      statusMessage: "Forbidden",
    });
  }

  if (config.firebaseAppCheckRequired) {
    if (!config.public.firebaseAppCheckSiteKey) {
      throw createError({
        statusCode: 503,
        statusMessage: "App Check is required but its site key is not configured",
      });
    }

    const appCheckToken = getHeader(event, "x-firebase-appcheck");
    if (!appCheckToken) {
      throw createError({
        statusCode: 401,
        statusMessage: "Missing App Check token",
      });
    }

    try {
      await getAppCheck().verifyToken(appCheckToken);
    } catch {
      throw createError({
        statusCode: 401,
        statusMessage: "Invalid App Check token",
      });
    }
  }

  await enforceAdminApiRateLimit(decodedToken.uid);
  return decodedToken;
}
