import { readBody, createError, getRequestIP } from "h3";
import admin from "firebase-admin";
import { invalidateNewsletterCache } from "../../utils/firestore-cache";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

async function enforceSubscribeRateLimit(ip: string) {
  const safeKey = ip.replace(/[^a-zA-Z0-9_.-]/g, "_").slice(0, 120) || "unknown";
  const now = Date.now();
  const windowStartedAt = Math.floor(now / RATE_LIMIT_WINDOW_MS) * RATE_LIMIT_WINDOW_MS;
  const db = admin.firestore();
  const rateRef = db.collection("_newsletterRateLimits").doc(safeKey);
  let limited = false;

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(rateRef);
    const data = snap.data();
    const count = data?.windowStartedAt === windowStartedAt ? Number(data.count) || 0 : 0;

    if (count >= RATE_LIMIT_MAX) {
      limited = true;
      return;
    }

    tx.set(rateRef, {
      windowStartedAt,
      count: count + 1,
    });
  });

  if (limited) {
    throw createError({
      statusCode: 429,
      statusMessage: "Terlalu banyak permintaan. Coba lagi beberapa menit lagi.",
    });
  }
}

export default defineEventHandler(async (event) => {
  const ip = getRequestIP(event, { xForwardedFor: true }) || "unknown";
  await enforceSubscribeRateLimit(ip);

  const body = await readBody(event);
  const email = String(body?.email || "").trim().toLowerCase();
  const source = String(body?.source || "Website").trim().slice(0, 80);

  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    throw createError({
      statusCode: 400,
      statusMessage: "Format email tidak valid.",
    });
  }

  const db = admin.firestore();
  const existing = await db.collection("newsletters").where("email", "==", email).limit(1).get();

  if (!existing.empty) {
    const doc = existing.docs[0];
    const current = doc.data() || {};
    if (current.status === "unsubscribed" || current.active === false) {
      await doc.ref.update({
        status: "subscribed",
        active: true,
        source,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      await invalidateNewsletterCache();
      return { success: true, reactivated: true, message: "Email berhasil diaktifkan kembali." };
    }
    return { success: true, alreadySubscribed: true, message: "Email sudah terdaftar." };
  }

  const docRef = await db.collection("newsletters").add({
    email,
    status: "subscribed",
    active: true,
    source,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  await invalidateNewsletterCache();
  return {
    success: true,
    id: docRef.id,
    message: "Terima kasih, email Anda berhasil didaftarkan.",
  };
});
