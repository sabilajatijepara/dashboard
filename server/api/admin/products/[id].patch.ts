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
  const id = event.context.params?.id;
  if (!id) throw createError({ statusCode: 400, statusMessage: "ID produk wajib diisi" });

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
  const docRef = db.collection("products").doc(id);
  const current = await docRef.get();
  if (!current.exists) throw createError({ statusCode: 404, statusMessage: "Produk tidak ditemukan" });

  const snapshot = await db.collection("products").get();
  const uniqueSlug = (value: string, field: "slug" | "slug_en") => {
    const base = createSlug(value);
    if (!base) throw createError({ statusCode: 400, statusMessage: "Slug tidak valid" });
    let slug = base;
    let counter = 2;
    while (snapshot.docs.some((doc) => doc.id !== id && doc.data()[field] === slug)) {
      slug = `${base}-${counter++}`;
    }
    return slug;
  };

  const data = {
    name,
    name_en,
    slug: uniqueSlug(name, "slug"),
    slug_en: uniqueSlug(name_en, "slug_en"),
    price,
    description,
    desc_en,
    categories,
    imageURL,
    variants,
  };

  await docRef.update(data);
  await recordAdminAuditLog({
    action: "update",
    resource: "product",
    resourceId: id,
    adminUid: adminUser.uid,
    adminEmail: adminUser.email,
    details: { name },
  });
  return { success: true, id, product: { id, ...data } };
});
