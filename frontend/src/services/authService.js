// Service layer of the identity: no component calls axios directly.
import apiClient from "./apiClient";

export const login = async (username, password) => {
  const { data } = await apiClient.post("/auth/login/", { username, password });
  return data; // { token, user }
};

export const logout = async () => {
  // Deletes the token on the server too; clearing only the browser would
  // leave a key that still opens the door.
  await apiClient.post("/auth/logout/");
};

export const getCurrentUser = async () => {
  const { data } = await apiClient.get("/auth/me/");
  return data;
};
