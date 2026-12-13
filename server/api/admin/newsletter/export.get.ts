import { setHeader } from "h3";
import admin from "firebase-admin";
import { requireAdmin } from "../../../utils/admin-auth";

function toIsoString(value: unknown): string {
  if (!value) return "";
  if (typeof value === "object" && value !== null && "toDate" in value && typeof (value as { toDate: unknown }).toDate === "function") {
    const date = (value as { toDate: () => Date }).toDate();
    return Number.isNaN(date.getTime()) ? "" : date.toISOString();
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : value.toISOString();
  }
  if (typeof value === "number" || typeof value === "string") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : date.toISOString();
  }
  return "";
}

function escapeCsv(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const db = admin.firestore();
  const snapshot = await db.collection("newsletters").get();

  const rows = snapshot.docs
    .map((doc) => {
      const data = doc.data() || {};
      const email = String(data.email || doc.id || "").trim();
      const status = String(data.status || (data.active === false ? "unsubscribed" : "subscribed")).toLowerCase();
      const source = String(data.source || "Website");
      const createdAt = toIsoString(data.createdAt ?? data.subscribedAt ?? data.created_at ?? data.timestamp);
      return { email, status, source, createdAt };
    })
    .filter((item) => item.email.includes("@"))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const header = ["Email", "Status", "Sumber", "Tanggal Daftar (ISO)"];
  const csvLines = [
    header.join(","),
    ...rows.map((r) => [
      escapeCsv(r.email),
      escapeCsv(r.status === "unsubscribed" || r.status === "inactive" ? "Berhenti" : "Aktif"),
      escapeCsv(r.source),
      escapeCsv(r.createdAt),
    ].join(",")),
  ];

  const filename = `newsletter-sabilajati-${new Date().toISOString().slice(0, 10)}.csv`;
  setHeader(event, "Content-Type", "text/csv; charset=utf-8");
  setHeader(event, "Content-Disposition", `attachment; filename="${filename}"`);

  return csvLines.join("\n");
});
