/**
 * API Client module configured for Spring Boot REST API integration.
 *
 * Spring Boot Architecture Parallel:
 * In Spring Boot, you might use RestTemplate or WebClient to communicate with downstream services.
 * In React, fetch() or an apiClient function serves as the centralized HTTP client.
 *
 * To connect to your Spring Boot backend:
 * 1. Set VITE_USE_MOCK=false in your .env file
 * 2. Set VITE_API_BASE_URL=http://localhost:8080/api (or configure Vite server.proxy)
 * 3. In Spring Boot, annotate your controller with @CrossOrigin(origins = "http://localhost:5173")
 */

const env = typeof import.meta !== "undefined" && import.meta.env ? import.meta.env : {};
const BASE_URL = (env.VITE_API_BASE_URL || "/api").replace(/\/+$/, "");
export const IS_MOCK = env.VITE_USE_MOCK !== "false";

export class ApiError extends Error {
  constructor(message, status = 500, details = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

/**
 * Universal HTTP request wrapper handling serialization, headers, and status validation.
 *
 * @param {string} endpoint - API path (e.g., '/tasks')
 * @param {object} options - Fetch options (method, headers, body)
 * @returns {Promise<any>}
 */
export function apiUrl(endpoint) {
  const path = BASE_URL.endsWith("/api") && endpoint.startsWith("/api/") ? endpoint.slice(4) : endpoint;
  return `${BASE_URL}${path}`;
}

export async function request(endpoint, options = {}) {
  const url = apiUrl(endpoint);
  
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...options.headers
  };

  const config = {
    ...options,
    headers
  };

  if (options.body && typeof options.body === "object" && !(options.body instanceof FormData)) {
    config.body = JSON.stringify(options.body);
  }

  try {
    const response = await fetch(url, config);

    // 204 No Content (commonly returned by Spring Boot DELETE mappings)
    if (response.status === 204) {
      return null;
    }

    let responseData = null;
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      responseData = await response.json();
    } else {
      responseData = await response.text();
    }

    // Check if HTTP status code is outside 200-299 range
    if (!response.ok) {
      const errorMessage =
        (responseData?.errorMessage || responseData?.message) ||
        `HTTP Request failed with status ${response.status}: ${response.statusText}`;
      throw new ApiError(errorMessage, response.status, responseData);
    }

    return responseData;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    // Network failures, connection refused, or DNS issues
    throw new ApiError(
      error.message || "Network error: Unable to reach backend server.",
      0,
      error
    );
  }
}

/**
 * Helper to simulate network latency in mock mode.
 * Gives realistic asynchronous UI behavior (showing loading spinners).
 */
export function simulateDelay(ms = 200) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
