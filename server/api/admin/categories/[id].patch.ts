import { readBody, createError } from "h3";
import admin from "firebase-admin";
import { requireAdmin } from "../../../utils/admin-auth";
import { recordAdminAuditLog } from "../../../utils/audit-log";
import { invalidateCategoryCache } from "../../../utils/firestore-cache";
import { requireText, createSlug } from "../../../utils/product-validation";

export default defineEventHandler(async (event) => {
  const adminUser = await requireAdmin(event);
  const id = event.context.params?.id;
  if (!id) throw createError({ statusCode: 400, statusMessage: "ID kategori wajib diisi" });

  const body = await readBody(event);
  const name = requireText(body.name, "Nama kategori", 100);
  const slug = createSlug(name);
  if (!slug) throw createError({ statusCode: 400, statusMessage: "Slug kategori tidak valid" });

  const db = admin.firestore();
  const docRef = db.collection("categories").doc(id);
  if (!(await docRef.get()).exists) throw createError({ statusCode: 404, statusMessage: "Kategori tidak ditemukan" });

  await docRef.update({ name, slug });
  await invalidateCategoryCache();
  await recordAdminAuditLog({
    action: "update",
    resource: "category",
    resourceId: id,
    adminUid: adminUser.uid,
    adminEmail: adminUser.email,
    details: { name, slug },
  });
  return { success: true, id, category: { id, name, slug } };
});
