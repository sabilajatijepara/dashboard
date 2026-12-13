import { readBody, createError, getRouterParam } from "h3";
import admin from "firebase-admin";
import { requireAdmin } from "../../../utils/admin-auth";

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const id = getRouterParam(event, "id");
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: "ID subscriber tidak valid" });
  }

  const body = await readBody(event);
  const rawStatus = String(body?.status || "").toLowerCase();
  if (rawStatus !== "subscribed" && rawStatus !== "unsubscribed") {
    throw createError({ statusCode: 400, statusMessage: "Status tidak valid" });
  }

  const db = admin.firestore();
  const docRef = db.collection("newsletters").doc(id);
  const existing = await docRef.get();
  if (!existing.exists) {
    throw createError({ statusCode: 404, statusMessage: "Email tidak ditemukan" });
  }

  await docRef.update({
    status: rawStatus,
    active: rawStatus === "subscribed",
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  return { success: true, id, status: rawStatus };
});
