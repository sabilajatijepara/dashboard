import { readBody, createError } from "h3";
import admin from "firebase-admin";
import { requireAdmin } from "../../../utils/admin-auth";
import { recordAdminAuditLog } from "../../../utils/audit-log";
import {
  requireText,
  requirePrice,
  requireStringArray,
  requireImageUrls,
  createSlug,
  optionalVariants,
} from "../../../utils/product-validation";

export default defineEventHandler(async (event) => {
  const adminUser = await requireAdmin(event);
  const body = await readBody(event);

  const name = requireText(body.name, "Nama produk", 200);
  const name_en = requireText(body.name_en, "Nama produk Inggris", 200);
  const description = requireText(body.description, "Deskripsi", 5000);
  const desc_en = requireText(body.desc_en, "Deskripsi Inggris", 5000);
  const categories = requireStringArray(body.categories, "Kategori");
  const imageURL = requireImageUrls(body.imageURL);
  const variants = optionalVariants(body.variants);
  const price = variants.length > 0
    ? Math.min(...variants.map((v) => v.price))
    : requirePrice(body.price);

  const db = admin.firestore();
  const snapshot = await db.collection("products").get();
  const usedIndonesianSlugs = new Set(snapshot.docs.map((doc) => doc.data().slug).filter(Boolean));
  const usedEnglishSlugs = new Set(snapshot.docs.map((doc) => doc.data().slug_en).filter(Boolean));

  const uniqueSlug = (value: string, used: Set<string>) => {
    const base = createSlug(value);
    if (!base) throw createError({ statusCode: 400, statusMessage: "Slug tidak valid" });
    let slug = base;
    let counter = 2;
    while (used.has(slug)) slug = `${base}-${counter++}`;
    used.add(slug);
    return slug;
  };

  const data = {
    name,
    name_en,
    slug: uniqueSlug(name, usedIndonesianSlugs),
    slug_en: uniqueSlug(name_en, usedEnglishSlugs),
    price,
    description,
    desc_en,
    categories,
    imageURL,
    variants,
    createdAt: admin.firestore.Timestamp.now(),
  };

  const docRef = await db.collection("products").add(data);
  await recordAdminAuditLog({
    action: "create",
    resource: "product",
    resourceId: docRef.id,
    adminUid: adminUser.uid,
    adminEmail: adminUser.email,
    details: { name },
  });
  return { success: true, id: docRef.id, product: { id: docRef.id, ...data } };
});
