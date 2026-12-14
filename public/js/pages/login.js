
/**
 * =========================================================
 * EVENTHUB
 * ATTENDEE LOGIN PAGE
 * =========================================================
 */

import {
    login,
    redirectIfAuthenticated
} from "../session.js";


/**
 * 1. DOM ELEMENTS
 */

const loginForm = document.getElementById("loginForm");

const emailInput = document.getElementById("loginEmail");
const passwordInput = document.getElementById("loginPassword");

const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError");

const loginMessage = document.getElementById("loginMessage");
const loginButton = document.getElementById("loginButton");


/**
 * 2. REDIRECT HANDLING
 *
 * Only allow redirects to paths on this website.
 * This prevents external redirect URLs.
 */

function getSafeRedirectUrl() {
    const params = new URLSearchParams(window.location.search);
    const redirectUrl = params.get("redirect");

    if (!redirectUrl) {
        return null;
    }

    if (
        !redirectUrl.startsWith("/") ||
        redirectUrl.startsWith("//") ||
        redirectUrl.includes("\\")
    ) {
        return null;
    }

    try {
        const parsedUrl = new URL(
            redirectUrl,
            window.location.origin
        );

        if (parsedUrl.origin !== window.location.origin) {
            return null;
        }

        return parsedUrl.pathname +
            parsedUrl.search +
            parsedUrl.hash;

    } catch (error) {
        return null;
    }
}

const redirectUrl = getSafeRedirectUrl();


/**
 * 3. MESSAGE HELPERS
 */

function showFieldError(element, message) {
    if (!element) return;

    element.textContent = message;
    element.hidden = !message;
}

function clearFieldErrors() {
    showFieldError(emailError, "");
    showFieldError(passwordError, "");
}

function showLoginMessage(message, type = "error") {
    if (!loginMessage) return;

    loginMessage.textContent = message;
    loginMessage.className = `auth-message ${type}`;
    loginMessage.hidden = false;
}

function clearLoginMessage() {
    if (!loginMessage) return;

    loginMessage.textContent = "";
    loginMessage.hidden = true;
}


/**
 * 4. FORM VALIDATION
 */

function validateLoginForm() {
    clearFieldErrors();
    clearLoginMessage();

    let isValid = true;

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email) {
        showFieldError(
            emailError,
            "Please enter your email address."
        );

        isValid = false;

    } else if (!emailPattern.test(email)) {
        showFieldError(
            emailError,
            "Please enter a valid email address."
        );

        isValid = false;
    }

    if (!password) {
        showFieldError(
            passwordError,
            "Please enter your password."
        );

        isValid = false;
    }

    return isValid;
}


/**
 * 5. PASSWORD VISIBILITY
 */

function initializePasswordToggle() {
    const toggleButtons = document.querySelectorAll(
        ".toggle-password"
    );

    toggleButtons.forEach(button => {
        button.addEventListener("click", () => {
            const targetId = button.dataset.passwordTarget;

            const passwordField = document.getElementById(
                targetId
            );

            if (!passwordField) return;

            const isPassword =
                passwordField.type === "password";

            passwordField.type = isPassword
                ? "text"
                : "password";

            button.textContent = isPassword
                ? "Hide"
                : "Show";

            button.setAttribute(
                "aria-label",
                isPassword ? "Hide password" : "Show password"
            );
        });
    });
}


/**
 * 6. LOGIN BUTTON STATE
 */

function setLoginLoading(isLoading) {
    if (!loginButton) return;

    loginButton.disabled = isLoading;

    loginButton.textContent = isLoading
        ? "Signing in..."
        : "Sign In";
}


/**
 * 7. LOGIN SUBMISSION
 */

async function handleLogin(event) {
    event.preventDefault();

    if (!validateLoginForm()) {
        return;
    }

    const credentials = {
        email: emailInput.value.trim(),
        password: passwordInput.value
    };

    setLoginLoading(true);

    try {
        const user = await login(credentials);

        showLoginMessage(
            "Login successful. Redirecting...",
            "success"
        );

        // Redirect based on the authenticated user's role.
        setTimeout(() => {
            if (redirectUrl) {
                window.location.replace(redirectUrl);
            } else {
                redirectIfAuthenticated();
            }
        }, 500);

    } catch (error) {
        console.error("Login error:", error);

        showLoginMessage(
            "Unable to sign in. Please check your details and try again.",
            "error"
        );

        setLoginLoading(false);
    }
}


/**
 * 8. INITIALIZE LOGIN PAGE
 */

function initializeLoginPage() {
    if (!loginForm || !emailInput || !passwordInput) {
        console.error(
            "Login form elements could not be found."
        );

        return;
    }

    // Redirect users who are already authenticated.
    if (redirectIfAuthenticated(redirectUrl)) {
        return;
    }

    initializePasswordToggle();

    loginForm.addEventListener(
        "submit",
        handleLogin
    );
}


/**
 * 9. START
 */

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeLoginPage
    );
} else {
    initializeLoginPage();
}
