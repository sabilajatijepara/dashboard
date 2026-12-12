export const useAdminApi = () => {
  const getAuth = useFirebaseAuth();
  const getAppCheck = useFirebaseAppCheck();

  const request = async <T>(url: string, options: any = {}) => {
    const auth = await getAuth();
    const user = auth.currentUser;
    if (!user) throw new Error("Sesi admin tidak ditemukan");

    const token = await user.getIdToken();
    const headers: Record<string, string> = {
      ...options.headers,
      Authorization: `Bearer ${token}`,
    };
    const appCheck = await getAppCheck();
    if (appCheck) {
      const { getToken } = await import("firebase/app-check");
      headers["X-Firebase-AppCheck"] = (await getToken(appCheck)).token;
    }

    return $fetch<T>(url, {
      ...options,
      headers,
    });
  };

  return { request };
};
