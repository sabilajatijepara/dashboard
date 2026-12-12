import { defineNuxtPlugin } from "#app";
import { initializeApp } from "firebase/app";
import type { AppCheck } from "firebase/app-check";

export default defineNuxtPlugin(async () => {
  const firebaseConfig = {
    apiKey: "AIzaSyB5fMnpazeCCNA0lYn8pJhsKqo3UAwbw8k",
    authDomain: "sabilajati-jepara.firebaseapp.com",
    projectId: "sabilajati-jepara",
    storageBucket: "sabilajati-jepara.firebasestorage.app",
    messagingSenderId: "750945819003",
    appId: "1:750945819003:web:2e0925a0978319f66685de",
    measurementId: "G-09Z0NWWTVW",
  };

  const app = initializeApp(firebaseConfig);
  let appCheck: AppCheck | null = null;
  const siteKey = useRuntimeConfig().public.firebaseAppCheckSiteKey;

  if (siteKey) {
    const { initializeAppCheck, ReCaptchaV3Provider } = await import("firebase/app-check");
    appCheck = initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
  }

  return {
    provide: {
      firebase: app,
      appCheck,
    },
  };
});