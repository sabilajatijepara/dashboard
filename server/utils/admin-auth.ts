import { getHeader, createError, type H3Event } from "h3";
import { getAuth } from "firebase-admin/auth";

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

  try {
    const decodedToken = await getAuth().verifyIdToken(idToken);
    const config = useRuntimeConfig();
    const adminEmail = config.adminEmail?.toLowerCase();
    if (!adminEmail || decodedToken.email?.toLowerCase() !== adminEmail) {
      throw createError({
        statusCode: 403,
        statusMessage: "Forbidden",
      });
    }

    return decodedToken;
  } catch (error: any) {
    if (error?.statusCode) throw error;

    throw createError({
      statusCode: 401,
      statusMessage: "Unauthorized",
    });
  }
}
