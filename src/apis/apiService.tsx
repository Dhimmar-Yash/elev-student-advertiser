"use client";

import Messages from "@/utils/Messages";

type HttpMethod = "GET" | "POST" | "PATCH" | "DELETE";
const TIMEOUT_DURATION = 120000;

interface ApiOptions {
  method?: HttpMethod;
  body?: Record<string, unknown> | FormData;
  isAccessToken?: boolean;
  signal?: AbortSignal;
}

function createTimeoutPromise(timeout: number) {
  return new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error("Request timed out"));
    }, timeout);
  });
}

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

export async function apiCall(url: string, options: ApiOptions = {}) {
  const { method = "GET", body, isAccessToken = false, signal } = options;
  const accessToken =
    typeof window !== "undefined"
      ? window.localStorage.getItem(Messages.COMMON.ACCESS_TOKEN) || ""
      : "";

  if (isAccessToken && !accessToken) {
    console.error("Invalid or corrupted token.");
    throw new Error("Invalid token");
  }

  try {
    const isFormData =
      typeof FormData !== "undefined" && body instanceof FormData;
    const headers: HeadersInit = {};
    if (!isFormData) {
      headers["Content-Type"] = "application/json";
      headers["language"] = "no";
    }

    if (isAccessToken) {
      headers["auth_token"] = `${accessToken}`;
    }

    const requestOptions: RequestInit = {
      method,
      headers,
      signal,
    };

    if (body) {
      requestOptions.body = isFormData ? body : JSON.stringify(body);
    }

    const responsePromise = fetch(`${BASE_URL}${url}`, requestOptions);
    const response = (await Promise.race([
      responsePromise,
      createTimeoutPromise(TIMEOUT_DURATION),
    ])) as Response;

    if (response?.ok) {
      return await response.json();
    } else if (response?.status === 401) {
      if (
        typeof window !== "undefined" &&
        window.location.pathname.includes("/login")
      ) {
        return await response.json();
      }
      return await response.json().catch(() => undefined);
    } else {
      return await response.json();
    }
  } catch (error: unknown) {
    if (error instanceof Error && error.name === "AbortError") {
      return "Aborted";
    }
    console.error(
      `Error ${method.toLowerCase()}ing data ${
        method === "GET" ? "from" : "to"
      } ${url}:`,
      error
    );
  }
}

export const fetchApi = (
  url: string,
  isAccessToken?: boolean,
  signal?: AbortSignal
) => apiCall(url, { method: "GET", isAccessToken, signal });

export const postApi = (
  url: string,
  body?: Record<string, unknown> | FormData,
  isAccessToken?: boolean
) => apiCall(url, { method: "POST", body, isAccessToken });

export const patchApi = (
  url: string,
  body?: Record<string, unknown> | FormData,
  isAccessToken?: boolean
) => apiCall(url, { method: "PATCH", body, isAccessToken });

export const deleteApi = (url: string, isAccessToken?: boolean) =>
  apiCall(url, { method: "DELETE", isAccessToken });
