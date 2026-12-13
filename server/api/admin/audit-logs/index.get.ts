import { getQuery } from "h3";
import admin from "firebase-admin";
import { requireAdmin } from "../../../utils/admin-auth";

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const query = getQuery(event);
  const requestedLimit = Number(query.limit ?? 50);
  const limitCount = Number.isFinite(requestedLimit)
    ? Math.min(Math.max(Math.round(requestedLimit), 1), 100)
    : 50;

  const db = admin.firestore();
  const snapshot = await db
    .collection("_adminAuditLogs")
    .orderBy("createdAt", "desc")
    .limit(limitCount)
    .get();

  const logs = snapshot.docs.map((doc) => {
    const data = doc.data() || {};
    const createdAt =
      data.createdAt && typeof data.createdAt.toDate === "function"
        ? data.createdAt.toDate().toISOString()
        : null;

    return {
      id: doc.id,
      action: data.action || null,
      resource: data.resource || null,
      resourceId: data.resourceId || null,
      adminEmail: data.adminEmail || null,
      details: data.details || null,
      createdAt,
    };
  });

  return {
    success: true,
    total: logs.length,
    logs,
  };
});
