import { readBody, createError } from "h3";
import admin from "firebase-admin";
import { requireAdmin } from "../../../utils/admin-auth";
import { recordAdminAuditLog } from "../../../utils/audit-log";
import { invalidateNewsletterCache } from "../../../utils/firestore-cache";

const MAX_BULK_DELETE = 100;

export default defineEventHandler(async (event) => {
  const adminUser = await requireAdmin(event);
  const body = await readBody(event);

  const rawIds: unknown[] = Array.isArray(body?.ids) ? body.ids : [];
  const ids = Array.from(
    new Set(
      rawIds
        .map((id) => (typeof id === "string" ? id.trim() : ""))
        .filter((id) => id.length > 0 && !id.includes("/"))
    )
  );

  if (ids.length === 0) {
    throw createError({ statusCode: 400, statusMessage: "Daftar ID wajib diisi." });
  }
  if (ids.length > MAX_BULK_DELETE) {
    throw createError({
      statusCode: 400,
      statusMessage: `Maksimal ${MAX_BULK_DELETE} item per permintaan.`,
    });
  }

  const db = admin.firestore();
  const batch = db.batch();
  for (const id of ids) {
    batch.delete(db.collection("newsletters").doc(id));
  }
  await batch.commit();

  await invalidateNewsletterCache();
  await recordAdminAuditLog({
    action: "bulk_delete",
    resource: "newsletter",
    resourceId: ids.join(","),
    adminUid: adminUser.uid,
    adminEmail: adminUser.email,
    details: { count: ids.length },
  });

  return {
    success: true,
    deletedCount: ids.length,
    ids,
  };
});
