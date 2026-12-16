import { readBody, createError } from "h3";
import admin from "firebase-admin";
import { requireAdmin } from "../../../utils/admin-auth";
import { recordAdminAuditLog } from "../../../utils/audit-log";
import { invalidateNewsletterCache } from "../../../utils/firestore-cache";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default defineEventHandler(async (event) => {
  const adminUser = await requireAdmin(event);

  const body = await readBody(event);
  const email = String(body?.email || "").trim().toLowerCase();
  const source = String(body?.source || "Dashboard Admin").trim().slice(0, 80);

  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    throw createError({ statusCode: 400, statusMessage: "Format email tidak valid" });
  }

  const db = admin.firestore();
  const existing = await db.collection("newsletters").where("email", "==", email).limit(1).get();
  if (!existing.empty) {
    throw createError({ statusCode: 409, statusMessage: "Email sudah terdaftar" });
  }

  const docRef = await db.collection("newsletters").add({
    email,
    status: "subscribed",
    active: true,
    source,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  await invalidateNewsletterCache();
  await recordAdminAuditLog({
    action: "create",
    resource: "newsletter",
    resourceId: docRef.id,
    adminUid: adminUser.uid,
    adminEmail: adminUser.email,
    details: { email, source },
  });

  return {
    success: true,
    id: docRef.id,
    subscriber: {
      id: docRef.id,
      email,
      status: "subscribed",
      source,
      createdAt: new Date().toISOString(),
    },
  };
});
