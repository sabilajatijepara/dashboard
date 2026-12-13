import admin from "firebase-admin";

export interface AdminAuditEntry {
  action: "create" | "update" | "delete" | "bulk_delete";
  resource: "product" | "category" | "slider" | "newsletter";
  resourceId: string;
  adminUid?: string;
  adminEmail?: string;
  details?: Record<string, unknown>;
}

export async function recordAdminAuditLog(entry: AdminAuditEntry): Promise<void> {
  try {
    const db = admin.firestore();
    await db.collection("_adminAuditLogs").add({
      action: entry.action,
      resource: entry.resource,
      resourceId: entry.resourceId,
      adminUid: entry.adminUid || null,
      adminEmail: entry.adminEmail || null,
      details: entry.details || null,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  } catch (error) {
    console.warn("Failed to write admin audit log:", error);
  }
}
