export const useAdminApi = () => {
  const getAuth = useFirebaseAuth();

  const request = async <T>(url: string, options: any = {}) => {
    const auth = await getAuth();
    const user = auth.currentUser;
    if (!user) throw new Error("Sesi admin tidak ditemukan");

    const token = await user.getIdToken();
    return $fetch<T>(url, {
      ...options,
      headers: {
        ...options.headers,
        Authorization: `Bearer ${token}`,
      },
    });
  };

  return { request };
};
