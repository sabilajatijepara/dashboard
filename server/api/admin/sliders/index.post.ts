import { readBody, createError } from "h3";
import admin from "firebase-admin";
import { requireAdmin } from "../../../utils/admin-auth";
import { recordAdminAuditLog } from "../../../utils/audit-log";
import { invalidateSliderCache } from "../../../utils/firestore-cache";
import { requireText, requireImageUrls } from "../../../utils/product-validation";

export default defineEventHandler(async (event) => {
  const adminUser = await requireAdmin(event);
  const body = await readBody(event);
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const buttonText = typeof body.buttonText === "string" ? body.buttonText.trim() : "";
  const buttonLink = typeof body.buttonLink === "string" ? body.buttonLink.trim() : "";
  const imageURL = requireImageUrls([body.imageURL])[0];

  if (title.length > 200) throw createError({ statusCode: 400, statusMessage: "Judul terlalu panjang" });
  if (description.length > 1000) throw createError({ statusCode: 400, statusMessage: "Deskripsi terlalu panjang" });
  if (buttonLink) {
    try {
      const parsed = new URL(buttonLink);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error();
    } catch {
      throw createError({ statusCode: 400, statusMessage: "Link tombol tidak valid" });
    }
  }

  const db = admin.firestore();
  const docRef = await db.collection("sliders").add({
    title,
    description,
    imageURL,
    buttonText,
    buttonLink,
    order: Date.now(),
  });
  await invalidateSliderCache();
  await recordAdminAuditLog({
    action: "create",
    resource: "slider",
    resourceId: docRef.id,
    adminUid: adminUser.uid,
    adminEmail: adminUser.email,
    details: { title: title || null },
  });
  return { success: true, id: docRef.id };
});
