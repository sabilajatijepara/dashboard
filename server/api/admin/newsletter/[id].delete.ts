import { createError, getRouterParam } from "h3";
import admin from "firebase-admin";
import { requireAdmin } from "../../../utils/admin-auth";
import { recordAdminAuditLog } from "../../../utils/audit-log";
import { invalidateNewsletterCache } from "../../../utils/firestore-cache";

export default defineEventHandler(async (event) => {
  const adminUser = await requireAdmin(event);

  const id = getRouterParam(event, "id");
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: "ID subscriber tidak valid" });
  }

  const db = admin.firestore();
  const docRef = db.collection("newsletters").doc(id);
  const existing = await docRef.get();

  if (!existing.exists) {
    throw createError({ statusCode: 404, statusMessage: "Email tidak ditemukan" });
  }

  await docRef.delete();
  await recordAdminAuditLog({
    action: "delete",
    resource: "newsletter",
    resourceId: id,
    adminUid: adminUser.uid,
    adminEmail: adminUser.email,
    details: { email: existing.data()?.email || null },
  });
  await invalidateNewsletterCache();
  return { success: true, id };
});
