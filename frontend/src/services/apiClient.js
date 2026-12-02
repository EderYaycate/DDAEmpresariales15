// The ONLY place where the API address lives, and the ONLY place that touches
// the tokens. No component reads or writes them, and nothing here is printed
// to the console: a token in the console is a token in a screenshot.
import axios from "axios";

const ACCESS_KEY = "tecsupshop.access";
const REFRESH_KEY = "tecsupshop.refresh";

// VITE_API_URL is the only variable the browser is allowed to receive: Vite
// bakes env variables into the bundle it downloads, so a secret put here would
// be readable by anyone who opens the developer tools. Addresses only.
const BASE_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8001/api";

export const tokenStore = {
  getAccess: () => localStorage.getItem(ACCESS_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  save: ({ access, refresh }) => {
    if (access) localStorage.setItem(ACCESS_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear: () => {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 10000,
});

// A second instance without interceptors, used only to ask for a new access
// token. Using apiClient here would recurse: a failed refresh would trigger
// the refresh logic again.
const plainClient = axios.create({ baseURL: BASE_URL, timeout: 10000 });

// --- request: the token is attached here, once, for every call -------------
apiClient.interceptors.request.use((config) => {
  const access = tokenStore.getAccess();
  if (access) {
    config.headers.Authorization = `Bearer ${access}`;
  }
  return config;
});

// --- response: expiry is resolved here, not in the screens -----------------
// What the app must do when the access token expires is always the same, so it
// is written once. onSessionExpired is set by the AuthProvider, so this module
// does not need to know about React or the router.
let onSessionExpired = () => {};
export const setSessionExpiredHandler = (handler) => {
  onSessionExpired = handler;
};

// While one refresh is in flight, the other failed requests wait for it
// instead of each asking for its own new token.
let refreshing = null;

const refreshAccess = async () => {
  const refresh = tokenStore.getRefresh();
  if (!refresh) return null;
  try {
    const { data } = await plainClient.post("/auth/token/refresh/", { refresh });
    tokenStore.save({ access: data.access, refresh: data.refresh });
    return data.access;
  } catch {
    return null; // the refresh token is expired or blacklisted too
  }
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const isUnauthorized = error.response?.status === 401;

    // Only retry once per request, and never for the login call itself.
    if (!isUnauthorized || original?._retried || original?.url?.includes("/auth/token")) {
      return Promise.reject(error);
    }

    original._retried = true;
    refreshing = refreshing ?? refreshAccess().finally(() => {
      refreshing = null;
    });
    const access = await refreshing;

    if (!access) {
      // Refreshing did not work either: close the session and send the user
      // to the login screen. Leaving them on a screen that keeps failing
      // would look like the app is broken.
      tokenStore.clear();
      onSessionExpired();
      return Promise.reject(error);
    }

    original.headers.Authorization = `Bearer ${access}`;
    return apiClient(original);
  }
);

export default apiClient;
