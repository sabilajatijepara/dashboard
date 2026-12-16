import { readBody, createError, getRouterParam } from "h3";
import admin from "firebase-admin";
import { requireAdmin } from "../../../utils/admin-auth";
import { recordAdminAuditLog } from "../../../utils/audit-log";
import { invalidateSliderCache } from "../../../utils/firestore-cache";

export default defineEventHandler(async (event) => {
  const adminUser = await requireAdmin(event);

  const id = getRouterParam(event, "id");
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: "ID slide tidak valid" });
  }

  const body = await readBody(event);
  const updates: Record<string, unknown> = {};

  if (body.title !== undefined) updates.title = String(body.title).trim().slice(0, 160);
  if (body.description !== undefined) updates.description = String(body.description).trim().slice(0, 500);
  if (body.buttonText !== undefined) updates.buttonText = String(body.buttonText).trim().slice(0, 80);
  if (body.buttonLink !== undefined) {
    const link = String(body.buttonLink).trim();
    if (link && !/^https?:\/\//i.test(link) && !link.startsWith("/")) {
      throw createError({ statusCode: 400, statusMessage: "Link tombol tidak valid" });
    }
    updates.buttonLink = link.slice(0, 500);
  }
  if (body.order !== undefined) {
    const parsedOrder = Number(body.order);
    if (!Number.isFinite(parsedOrder)) {
      throw createError({ statusCode: 400, statusMessage: "Urutan slide tidak valid" });
    }
    updates.order = Math.round(parsedOrder);
  }

  if (Object.keys(updates).length === 0) {
    throw createError({ statusCode: 400, statusMessage: "Tidak ada data yang diperbarui" });
  }

  const db = admin.firestore();
  const docRef = db.collection("sliders").doc(id);
  const existing = await docRef.get();
  if (!existing.exists) {
    throw createError({ statusCode: 404, statusMessage: "Slide tidak ditemukan" });
  }

  await docRef.update(updates);
  await invalidateSliderCache();
  await recordAdminAuditLog({
    action: "update",
    resource: "slider",
    resourceId: id,
    adminUid: adminUser.uid,
    adminEmail: adminUser.email,
    details: updates,
  });
  return { success: true, id, slide: { id, ...existing.data(), ...updates } };
});
