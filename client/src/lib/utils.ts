import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { ApiError, getErrorMessage } from "../api/client";
export const cn = (...values: ClassValue[]) => twMerge(clsx(values));
export function createId(): string {
  const cryptoApi = globalThis.crypto;
  if (typeof cryptoApi?.randomUUID === "function") return cryptoApi.randomUUID();

  const bytes = new Uint8Array(16);
  let secureRandomAvailable = false;
  try {
    if (typeof cryptoApi?.getRandomValues === "function") {
      cryptoApi.getRandomValues(bytes);
      secureRandomAvailable = true;
    }
  } catch {
    secureRandomAvailable = false;
  }
  if (!secureRandomAvailable)
    for (let index = 0; index < bytes.length; index++)
      bytes[index] = Math.floor(Math.random() * 256);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
}
export const idOf = (value: { id?: string; _id?: string }) => value.id || value._id || "";
export const errorMessage = (error: unknown) =>
  error instanceof ApiError
    ? getErrorMessage(error.code)
    : "Something went wrong. Please try again.";
export const formatDate = (date?: string) =>
  date
    ? new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(date))
    : "Date to be announced";
export const fileToForm = (
  data: Record<string, unknown>,
  files: { banner?: File; logo?: File },
) => {
  const form = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "")
      form.append(key, String(value));
  });
  if (files.banner) form.append("banner", files.banner);
  if (files.logo) form.append("logo", files.logo);
  return form;
};
export const safeUrl = (value?: string) => {
  if (!value) return undefined;
  try {
    const url = new URL(value, location.origin);
    return ["http:", "https:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
};
export async function copyTextToClipboard(value: string): Promise<void> {
  try {
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.clipboard?.writeText === "function" &&
      typeof window !== "undefined" &&
      window.isSecureContext
    ) {
      await navigator.clipboard.writeText(value);
      return;
    }
  } catch {
    // Try the document selection fallback when browser permissions reject the API.
  }

  const input = document.createElement("textarea");
  input.value = value;
  input.setAttribute("readonly", "");
  input.setAttribute("aria-hidden", "true");
  input.style.position = "fixed";
  input.style.top = "0";
  input.style.left = "-9999px";
  input.style.opacity = "0";
  document.body.appendChild(input);
  input.focus();
  input.select();
  input.setSelectionRange(0, input.value.length);

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } finally {
    input.remove();
  }

  if (!copied) throw new Error("Clipboard access is unavailable");
}
