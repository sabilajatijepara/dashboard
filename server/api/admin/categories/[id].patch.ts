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

  const rawNameEn = typeof body.name_en === "string" ? body.name_en.trim() : "";
  const name_en = rawNameEn ? requireText(rawNameEn, "Nama kategori (EN)", 100) : "";
  const slug_en = name_en ? createSlug(name_en) : "";
  if (name_en && !slug_en) throw createError({ statusCode: 400, statusMessage: "Slug kategori (EN) tidak valid" });

  const db = admin.firestore();
  const docRef = db.collection("categories").doc(id);
  if (!(await docRef.get()).exists) throw createError({ statusCode: 404, statusMessage: "Kategori tidak ditemukan" });

  const existing = await db.collection("categories").where("slug", "==", slug).limit(2).get();
  if (existing.docs.some((doc) => doc.id !== id)) {
    throw createError({ statusCode: 409, statusMessage: "Slug kategori sudah digunakan" });
  }

  if (slug_en) {
    const existingEn = await db.collection("categories").where("slug_en", "==", slug_en).limit(2).get();
    if (existingEn.docs.some((doc) => doc.id !== id)) {
      throw createError({ statusCode: 409, statusMessage: "Slug kategori (EN) sudah digunakan" });
    }
  }

  const updatePayload = name_en
    ? { name, slug, name_en, slug_en }
    : { name, slug, name_en: admin.firestore.FieldValue.delete(), slug_en: admin.firestore.FieldValue.delete() };
  const responseCategory = name_en ? { id, name, slug, name_en, slug_en } : { id, name, slug };

  await docRef.update(updatePayload);
  await invalidateCategoryCache();
  await recordAdminAuditLog({
    action: "update",
    resource: "category",
    resourceId: id,
    adminUid: adminUser.uid,
    adminEmail: adminUser.email,
    details: name_en ? { name, slug, name_en, slug_en } : { name, slug },
  });
  return { success: true, id, category: responseCategory };
});
