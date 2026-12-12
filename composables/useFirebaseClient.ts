export const useFirebaseAuth = () => {
  const app = useNuxtApp().$firebase;

  return async () => {
    const { getAuth } = await import("firebase/auth");
    return getAuth(app);
  };
};

export const useFirebaseDb = () => {
  const app = useNuxtApp().$firebase;

  return async () => {
    const { getFirestore } = await import("firebase/firestore");
    return getFirestore(app);
  };
};
