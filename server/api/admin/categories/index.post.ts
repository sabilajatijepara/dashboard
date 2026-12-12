import { readBody, createError } from "h3";
import admin from "firebase-admin";
import { requireAdmin } from "../../../utils/admin-auth";
import { requireText, createSlug } from "../../../utils/product-validation";

export default defineEventHandler(async (event) => {
  await requireAdmin(event);
  const body = await readBody(event);
  const name = requireText(body.name, "Nama kategori", 100);
  const slug = createSlug(name);
  if (!slug) throw createError({ statusCode: 400, statusMessage: "Slug kategori tidak valid" });

  const db = admin.firestore();
  const existing = await db.collection("categories").where("slug", "==", slug).limit(1).get();
  if (!existing.empty) throw createError({ statusCode: 409, statusMessage: "Kategori sudah ada" });

  const docRef = await db.collection("categories").add({ name, slug });
  return { success: true, id: docRef.id, category: { id: docRef.id, name, slug } };
});
