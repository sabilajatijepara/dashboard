import { createError } from "h3";
import admin from "firebase-admin";
import { requireAdmin } from "../../../utils/admin-auth";

export default defineEventHandler(async (event) => {
  await requireAdmin(event);
  const id = event.context.params?.id;
  if (!id) throw createError({ statusCode: 400, statusMessage: "ID kategori wajib diisi" });

  const docRef = admin.firestore().collection("categories").doc(id);
  if (!(await docRef.get()).exists) throw createError({ statusCode: 404, statusMessage: "Kategori tidak ditemukan" });
  await docRef.delete();
  return { success: true, id };
});
