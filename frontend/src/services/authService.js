// Service layer of the identity: no component calls axios directly, and no
// component sees a token. Saving and clearing them is the api client's job.
import apiClient, { tokenStore } from "./apiClient";

export const login = async (username, password) => {
  const { data } = await apiClient.post("/auth/login/", { username, password });
  tokenStore.save({ access: data.access, refresh: data.refresh });
  return data.user;
};

export const logout = async () => {
  const refresh = tokenStore.getRefresh();
  try {
    // Blacklists the refresh token on the server. Clearing only the browser
    // would leave a key that still renews the session.
    if (refresh) await apiClient.post("/auth/logout/", { refresh });
  } finally {
    tokenStore.clear();
  }
};

export const getCurrentUser = async () => {
  const { data } = await apiClient.get("/auth/me/");
  return data;
};

export const hasSession = () => Boolean(tokenStore.getRefresh());
