import { create } from "axios";
import { store } from "@/store";

/**
 * Real backend client. Screens currently use the fake backend in ./mock.ts (through ./hooks.ts);
 * when the API is ready, swap the mockApi calls in hooks.ts for `api.get/post` calls.
 * Nothing imports this file yet, so axios isn't in the app bundle until it's used.
 * (The TanStack QueryClient lives in ./queryClient.)
 */
export const api = create({ baseURL: process.env.EXPO_PUBLIC_API_URL ?? "https://api.example.com" });

api.interceptors.request.use((config) => {
  const token = store.getState().auth.token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
