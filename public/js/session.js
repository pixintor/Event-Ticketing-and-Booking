
/**
 * =========================================================
 * EVENTHUB SESSION MANAGER
 * =========================================================
 *
 * Handles:
 * - User registration
 * - User login
 * - User logout
 * - Session persistence
 * - Authentication checks
 * - Role-based page access
 * - Role-based dashboard redirects
 */

import api, {
    setAccessToken,
    clearAccessToken
} from "./api.js";

// SESSION STORAGE KEYS
const TOKEN_KEY = "eventhub_access_token";
const USER_KEY = "eventhub_user";

// API ENDPOINTS
const AUTH_ENDPOINTS = {
    register: "/api/auth/register",
    login: "/api/auth/login"
};


/**
 * 1. ROLE UTILITIES
 */

/**
 * Standardise role names.
 * Example: "Super Administrator" becomes "superadministrator".
 */
function normalizeRole(role) {
    return String(role || "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
}

/**
 * Get all roles assigned to a user.
 */
function getUserRoles(user) {
    if (!user) return [];

    const roles = [
        user.role,
        user.roleName,
        ...(Array.isArray(user.roles)
            ? user.roles.map(role =>
                typeof role === "string"
                    ? role
                    : role.name || role.roleName || role.role
            )
            : [])
    ];

    return roles
        .filter(Boolean)
        .map(normalizeRole);
}


/**
 * Determine the user's default dashboard.
 */
export function getDashboardUrl(user = getCurrentUser()) {
    if (!user) {
        return "/login.html";
    }

    const roles = getUserRoles(user);

    // Organizers access the Admin Dashboard.
    if (
        roles.includes("organizer") ||
        roles.includes("organiser")
    ) {
        return "/admin/dashboard.html";
    }

    // Check-in Staff access the Staff Dashboard.
    if (
        roles.includes("checkinstaff") ||
        roles.includes("checkinadmin") ||
        roles.includes("staff")
    ) {
        return "/staff/dashboard.html";
    }

    // Default: Attendee
    return "/attendee/dashboard.html";
}



/**
 * 2. SESSION MANAGEMENT
 */

/**
 * Save the authenticated user's session.
 */
function saveSession(token, user) {
    if (!token) {
        throw new Error(
            "The server did not return an access token."
        );
    }

    if (!user) {
        throw new Error(
            "The server did not return user information."
        );
    }

    sessionStorage.setItem(TOKEN_KEY, token);
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));

    setAccessToken(token);
}

/**
 * Restore a session when a page loads.
 */
export function restoreSession() {
    const token = sessionStorage.getItem(TOKEN_KEY);
    const storedUser = sessionStorage.getItem(USER_KEY);

    if (!token || !storedUser) {
        clearSession();
        return null;
    }

    try {
        const user = JSON.parse(storedUser);

        if (!user || typeof user !== "object") {
            clearSession();
            return null;
        }

        setAccessToken(token);

        return user;

    } catch (error) {
        clearSession();
        return null;
    }
}

/**
 * Clear the current session.
 */
export function clearSession() {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);

    clearAccessToken();
}

/**
 * Get the currently authenticated user.
 */
export function getCurrentUser() {
    const storedUser = sessionStorage.getItem(USER_KEY);

    if (!storedUser) {
        return null;
    }

    try {
        return JSON.parse(storedUser);

    } catch (error) {
        clearSession();
        return null;
    }
}

/**
 * Check whether a user is authenticated.
 */
export function isAuthenticated() {
    return Boolean(
        sessionStorage.getItem(TOKEN_KEY) &&
        getCurrentUser()
    );
}


/**
 * 3. REGISTRATION
 */

/**
 * Register a new attendee.
 */
export async function registerAttendee(userData) {
    const response = await api.post(
        AUTH_ENDPOINTS.register,
        userData
    );

    return response;
}


/**
 * 4. LOGIN
 */

/**
 * Log in a user.
 */
export async function login(credentials) {
    const response = await api.post(
        AUTH_ENDPOINTS.login,
        credentials
    );

    const token =
        response.accessToken ||
        response.token ||
        response.data?.accessToken ||
        response.data?.token;

    const user =
        response.user ||
        response.data?.user;

    saveSession(token, user);

    return user;
}


/**
 * 5. LOGOUT
 */

/**
 * Log out the current user.
 */
export async function logout() {
    try {
        clearSession();

        return true;

    } catch (error) {
        clearSession();
        throw error;
    }
}


/**
 * 6. ROLE CHECKING
 */

/**
 * Check whether the current user has one or more required roles.
 */
export function hasRole(requiredRoles) {
    const user = getCurrentUser();

    if (!user) {
        return false;
    }

    const required = Array.isArray(requiredRoles)
        ? requiredRoles
        : [requiredRoles];

    const userRoles = getUserRoles(user);

    return required.some(role =>
        userRoles.includes(normalizeRole(role))
    );
}


/**
 * 7. AUTHENTICATION PROTECTION
 */

/**
 * Protect pages that require authentication.
 */
export function requireAuthentication(
    redirectUrl = "/login.html"
) {
    if (!isAuthenticated()) {
        const currentPage =
            window.location.pathname +
            window.location.search;

        window.location.replace(
            `${redirectUrl}?redirect=${encodeURIComponent(currentPage)}`
        );

        return false;
    }

    return true;
}


/**
 * 8. ROLE-BASED PAGE PROTECTION
 */

/**
 * Protect pages based on user roles.
 */
export function requireRole(
    requiredRoles,
    redirectUrl = "/"
) {
    if (!requireAuthentication()) {
        return false;
    }

    if (!hasRole(requiredRoles)) {
        window.location.replace(redirectUrl);
        return false;
    }

    return true;
}


/**
 * 9. AUTHENTICATED USER REDIRECTION
 */

/**
 * Redirect authenticated users away from guest-only pages.
 *
 * If a valid internal redirect URL is provided, use it.
 * Otherwise, use the user's role-based dashboard.
 */
export function redirectIfAuthenticated(
    redirectUrl = null
) {
    if (!isAuthenticated()) {
        return false;
    }

    const destination =
        redirectUrl || getDashboardUrl();

    window.location.replace(destination);

    return true;
}


// RESTORE SESSION WHEN MODULE LOADS
restoreSession();
