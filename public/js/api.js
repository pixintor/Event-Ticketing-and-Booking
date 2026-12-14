
/**
 * EVENTHUB API CLIENT
 * Handles all communication between the frontend and backend.
 */

// Use the same origin where the frontend is hosted.
const API_BASE_URL = window.location.origin;

// Keep the access token in memory.
let accessToken = null;


/**
 * Store the authentication token.
 */
export function setAccessToken(token) {
    accessToken = token || null;
}


/**
 * Retrieve the current authentication token.
 */
export function getAccessToken() {
    return accessToken;
}


/**
 * Clear the authentication token.
 */
export function clearAccessToken() {
    accessToken = null;
}


/**
 * Build a URL with optional query parameters.
 */
export function buildUrl(path, params = {}) {
    const url = new URL(path, API_BASE_URL);

    Object.entries(params).forEach(([key, value]) => {
        if (
            value !== undefined &&
            value !== null &&
            value !== ""
        ) {
            url.searchParams.set(key, String(value));
        }
    });

    return url.toString();
}


/**
 * Extract a readable error message from API responses.
 */
function extractErrorMessage(value) {
    if (typeof value === "string" && value.trim()) {
        return value;
    }

    if (Array.isArray(value)) {
        return value
            .map(item => extractErrorMessage(item))
            .filter(Boolean)
            .join(", ");
    }

    if (value && typeof value === "object") {
        // Check common backend error properties.
        const possibleMessages = [
            value.message,
            value.error,
            value.errors,
            value.details
        ];

        for (const item of possibleMessages) {
            const message = extractErrorMessage(item);

            if (message) {
                return message;
            }
        }

        // Handle validation objects such as:
        // { email: "Invalid email", password: "Required" }
        const messages = Object.values(value)
            .map(item => extractErrorMessage(item))
            .filter(Boolean);

        if (messages.length) {
            return messages.join(", ");
        }
    }

    return "";
}


/**
 * Custom API error class.
 */
export class ApiError extends Error {
    constructor(message, status = 0, data = null) {
        const readableMessage =
            extractErrorMessage(message) ||
            "An unexpected error occurred. Please try again.";

        super(readableMessage);

        this.name = "ApiError";
        this.status = status;
        this.data = data;
    }
}


/**
 * Main request handler.
 */
async function request(path, options = {}) {
    const {
        params = {},
        headers = {},
        ...requestOptions
    } = options;

    const url = buildUrl(path, params);

    const isFormData =
        requestOptions.body instanceof FormData;

    const requestHeaders = {
        Accept: "application/json",
        ...headers
    };

    if (
        !isFormData &&
        requestOptions.body !== undefined
    ) {
        requestHeaders["Content-Type"] = "application/json";
    }

    // Attach access token when available.
    if (accessToken) {
        requestHeaders.Authorization =
            `Bearer ${accessToken}`;
    }

    let response;

    try {
        response = await fetch(url, {
            ...requestOptions,
            headers: requestHeaders,
            credentials: "same-origin"
        });

    } catch (error) {
        throw new ApiError(
            "Unable to connect to the server. Please check your connection and try again."
        );
    }

    // Handle empty responses.
    if (response.status === 204) {
        return null;
    }

    // Read response safely.
    const contentType =
        response.headers.get("content-type") || "";

    let responseData = null;

    if (contentType.includes("application/json")) {
        responseData = await response.json().catch(() => null);

    } else {
        responseData = await response.text().catch(() => null);
    }

    // Handle unsuccessful responses.
    if (!response.ok) {
        const message =
            extractErrorMessage(responseData) ||
            `Request failed with status ${response.status}.`;

        throw new ApiError(
            message,
            response.status,
            responseData
        );
    }

    return responseData;
}


/**
 * HTTP GET
 */
export function get(path, params = {}, options = {}) {
    return request(path, {
        ...options,
        method: "GET",
        params
    });
}


/**
 * HTTP POST
 */
export function post(path, body = {}, options = {}) {
    return request(path, {
        ...options,
        method: "POST",
        body: body instanceof FormData
            ? body
            : JSON.stringify(body)
    });
}


/**
 * HTTP PUT
 */
export function put(path, body = {}, options = {}) {
    return request(path, {
        ...options,
        method: "PUT",
        body: body instanceof FormData
            ? body
            : JSON.stringify(body)
    });
}


/**
 * HTTP PATCH
 */
export function patch(path, body = {}, options = {}) {
    return request(path, {
        ...options,
        method: "PATCH",
        body: body instanceof FormData
            ? body
            : JSON.stringify(body)
    });
}


/**
 * HTTP DELETE
 */
export function remove(path, options = {}) {
    return request(path, {
        ...options,
        method: "DELETE"
    });
}


/**
 * Default API object.
 */
const api = {
    get,
    post,
    put,
    patch,
    delete: remove,
    buildUrl,
    setAccessToken,
    getAccessToken,
    clearAccessToken
};

export default api;
