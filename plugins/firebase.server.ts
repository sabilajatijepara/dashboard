import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth"

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig();
  const { projectId, privateKey, clientEmail } = config.firebaseAdmin;

  if (import.meta.dev && process.env.FIREBASE_ADMIN_DISABLED === "true") {
    console.warn("[firebase] Firebase Admin disabled for UI-only development testing.");
    return {};
  }

  if (!projectId || !privateKey || !clientEmail) {
    throw new Error("Firebase Admin credentials are required to start the server.");
  }
  
  // Inisialisasi Firebase Admin hanya jika belum diinisialisasi
  if (!getApps().length) {
    initializeApp({
      credential: cert({
        projectId,
        privateKey,
        clientEmail,
      }),
    });
  }

  // Dapatkan instance Firestore
  const firestore = getFirestore();
  const aauth = getAuth();

  // Provide Firestore agar bisa diakses melalui useNuxtApp()
  return {
    provide: {
      adminDb: firestore,
      adminAuth: aauth,
    },
  };
});