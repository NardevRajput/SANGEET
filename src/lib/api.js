import { Capacitor } from "@capacitor/core";

const configuredBase = String(import.meta.env.VITE_API_URL || "")
  .trim()
  .replace(/\/+$/, "");

// Web development/production uses same-origin requests (Vite proxy locally).
// Capacitor builds must set VITE_API_URL to the deployed HTTPS backend.
export const API_BASE_URL = configuredBase;

export function apiUrl(path) {
  if (Capacitor.isNativePlatform() && !API_BASE_URL) {
    throw new Error(
      "SANGEET server URL is missing. Set VITE_API_URL to your deployed HTTPS backend and rebuild the app.",
    );
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}
