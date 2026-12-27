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

  const rawNameEn = typeof body.name_en === "string" ? body.name_en.trim() : "";
  const name_en = rawNameEn ? requireText(rawNameEn, "Nama kategori (EN)", 100) : "";
  const slug_en = name_en ? createSlug(name_en) : "";
  if (name_en && !slug_en) throw createError({ statusCode: 400, statusMessage: "Slug kategori (EN) tidak valid" });

  const db = admin.firestore();
  const existing = await db.collection("categories").where("slug", "==", slug).limit(1).get();
  if (!existing.empty) throw createError({ statusCode: 409, statusMessage: "Kategori sudah ada" });

  if (slug_en) {
    const existingEn = await db.collection("categories").where("slug_en", "==", slug_en).limit(1).get();
    if (!existingEn.empty) throw createError({ statusCode: 409, statusMessage: "Slug kategori (EN) sudah digunakan" });
  }

  const payload = name_en ? { name, slug, name_en, slug_en } : { name, slug };
  const docRef = await db.collection("categories").add(payload);
  await invalidateCategoryCache();
  await recordAdminAuditLog({
    action: "create",
    resource: "category",
    resourceId: docRef.id,
    adminUid: adminUser.uid,
    adminEmail: adminUser.email,
    details: payload,
  });
  return { success: true, id: docRef.id, category: { id: docRef.id, ...payload } };
});
