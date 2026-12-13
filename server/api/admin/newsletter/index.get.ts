import admin from "firebase-admin";
import { requireAdmin } from "../../../utils/admin-auth";

function toIsoString(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === "object" && value !== null && "toDate" in value && typeof (value as { toDate: unknown }).toDate === "function") {
    const date = (value as { toDate: () => Date }).toDate();
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }
  if (typeof value === "number" || typeof value === "string") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  return null;
}

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const db = admin.firestore();
  const snapshot = await db.collection("newsletters").get();

  const subscribers = snapshot.docs
    .map((doc) => {
      const data = doc.data() || {};
      const email = String(data.email || doc.id || "").trim();
      const createdAt = toIsoString(data.createdAt ?? data.subscribedAt ?? data.created_at ?? data.timestamp);
      const status = String(data.status || (data.active === false ? "unsubscribed" : "subscribed")).toLowerCase();
      const source = data.source ? String(data.source) : null;

      return {
        id: doc.id,
        email,
        status,
        source,
        createdAt,
      };
    })
    .filter((item) => item.email.includes("@"))
    .sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeB - timeA;
    });

  return {
    success: true,
    total: subscribers.length,
    subscribers,
  };
});
