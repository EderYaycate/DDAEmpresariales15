// The ONLY place where the base address of the API is written.
import axios from "axios";

export const TOKEN_KEY = "tecsupshop.token";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8001/api",
  headers: { "Content-Type": "application/json" },
  timeout: 10000,
});

// Every request carries the token if there is one. Doing it here means no
// component has to remember to attach it, and there is one place to change
// when week 15 swaps the token for a JWT.
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Token ${token}`;
  }
  return config;
});

export default apiClient;
