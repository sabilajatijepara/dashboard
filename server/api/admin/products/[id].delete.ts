import { createError } from "h3";
import admin from "firebase-admin";
import { requireAdmin } from "../../../utils/admin-auth";

export default defineEventHandler(async (event) => {
  await requireAdmin(event);
  const id = event.context.params?.id;
  if (!id) throw createError({ statusCode: 400, statusMessage: "ID produk wajib diisi" });

  const db = admin.firestore();
  const docRef = db.collection("products").doc(id);
  const current = await docRef.get();
  if (!current.exists) throw createError({ statusCode: 404, statusMessage: "Produk tidak ditemukan" });

  await docRef.delete();
  return { success: true, id };
});
