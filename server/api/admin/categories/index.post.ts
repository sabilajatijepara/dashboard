import { readBody, createError } from "h3";
import admin from "firebase-admin";
import { requireAdmin } from "../../../utils/admin-auth";
import { recordAdminAuditLog } from "../../../utils/audit-log";
import { invalidateCategoryCache } from "../../../utils/firestore-cache";
import { requireText, createSlug } from "../../../utils/product-validation";

export default defineEventHandler(async (event) => {
  const adminUser = await requireAdmin(event);
  const body = await readBody(event);
  const name = requireText(body.name, "Nama kategori", 100);
  const slug = createSlug(name);
  if (!slug) throw createError({ statusCode: 400, statusMessage: "Slug kategori tidak valid" });

  const db = admin.firestore();
  const existing = await db.collection("categories").where("slug", "==", slug).limit(1).get();
  if (!existing.empty) throw createError({ statusCode: 409, statusMessage: "Kategori sudah ada" });

  const docRef = await db.collection("categories").add({ name, slug });
  await invalidateCategoryCache();
  await recordAdminAuditLog({
    action: "create",
    resource: "category",
    resourceId: docRef.id,
    adminUid: adminUser.uid,
    adminEmail: adminUser.email,
    details: { name, slug },
  });
  return { success: true, id: docRef.id, category: { id: docRef.id, name, slug } };
});
