import { defineNuxtPlugin } from "#app";
import { initializeApp } from "firebase/app";
export default defineNuxtPlugin(() => {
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

  return {
    provide: {
      firebase: app,
    },
  };
});