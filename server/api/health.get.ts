import { setResponseStatus } from "h3";
import admin from "firebase-admin";

export default defineEventHandler(async (event) => {
  const startedAt = Date.now();
  let firestoreOk = false;

  try {
    const db = admin.firestore();
    await db.collection("categories").limit(1).get();
    firestoreOk = true;
  } catch {
    firestoreOk = false;
  }

  const healthy = firestoreOk;
  if (!healthy) {
    setResponseStatus(event, 503);
  }

  return {
    status: healthy ? "ok" : "degraded",
    timestamp: new Date().toISOString(),
    latencyMs: Date.now() - startedAt,
    services: {
      nitro: "ok",
      firestore: firestoreOk ? "ok" : "error",
    },
  };
});
