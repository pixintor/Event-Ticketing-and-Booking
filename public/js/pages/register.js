
/**
 * =========================================================
 * EVENTHUB
 * ATTENDEE REGISTRATION PAGE
 * =========================================================
 */

import {
    registerAttendee,
    redirectIfAuthenticated
} from "../session.js";


/**
 * 1. DOM ELEMENTS
 */

const registerForm = document.getElementById("registerForm");

const nameInput = document.getElementById("registerName");
const emailInput = document.getElementById("registerEmail");
const passwordInput = document.getElementById("registerPassword");
const confirmPasswordInput = document.getElementById("confirmPassword");

const acceptTerms = document.getElementById("acceptTerms");

const nameError = document.getElementById("nameError");
const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError");
const confirmPasswordError = document.getElementById("confirmPasswordError");
const termsError = document.getElementById("termsError");

const registerMessage = document.getElementById("registerMessage");
const registerButton = document.getElementById("registerButton");


/**
 * 2. MESSAGE HELPERS
 */

function showFieldError(element, message) {
    if (!element) return;

    element.textContent = message;
    element.hidden = !message;
}

function clearFieldErrors() {
    showFieldError(nameError, "");
    showFieldError(emailError, "");
    showFieldError(passwordError, "");
    showFieldError(confirmPasswordError, "");
    showFieldError(termsError, "");
}

function showRegisterMessage(message, type = "error") {
    if (!registerMessage) return;

    registerMessage.textContent = message;
    registerMessage.className = `auth-message ${type}`;
    registerMessage.hidden = false;
}

function clearRegisterMessage() {
    if (!registerMessage) return;

    registerMessage.textContent = "";
    registerMessage.hidden = true;
}


/**
 * 3. FORM VALIDATION
 */

function validateRegistrationForm() {
    clearFieldErrors();
    clearRegisterMessage();

    let isValid = true;

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // Full name validation
    if (!name) {
        showFieldError(
            nameError,
            "Please enter your full name."
        );

        isValid = false;

    } else if (name.length < 2) {
        showFieldError(
            nameError,
            "Your name must contain at least 2 characters."
        );

        isValid = false;
    }

    // Email validation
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

    // Password validation
    if (!password) {
        showFieldError(
            passwordError,
            "Please create a password."
        );

        isValid = false;

    } else if (password.length < 8) {
        showFieldError(
            passwordError,
            "Password must contain at least 8 characters."
        );

        isValid = false;
    }

    // Confirm password validation
    if (!confirmPassword) {
        showFieldError(
            confirmPasswordError,
            "Please confirm your password."
        );

        isValid = false;

    } else if (password !== confirmPassword) {
        showFieldError(
            confirmPasswordError,
            "Passwords do not match."
        );

        isValid = false;
    }

    // Terms validation
    if (!acceptTerms.checked) {
        showFieldError(
            termsError,
            "You must accept the Terms and Conditions."
        );

        isValid = false;
    }

    return isValid;
}


/**
 * 4. PASSWORD VISIBILITY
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
 * 5. REGISTRATION BUTTON STATE
 */

function setRegisterLoading(isLoading) {
    if (!registerButton) return;

    registerButton.disabled = isLoading;

    registerButton.textContent = isLoading
        ? "Creating Account..."
        : "Create Account";
}


/**
 * 6. REGISTRATION SUBMISSION
 */

async function handleRegistration(event) {
    event.preventDefault();

    if (!validateRegistrationForm()) {
        return;
    }

    const userData = {
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        password: passwordInput.value
    };

    setRegisterLoading(true);

    try {
        await registerAttendee(userData);

        showRegisterMessage(
            "Your account has been created successfully. Redirecting to login...",
            "success"
        );

        registerForm.reset();

        setTimeout(() => {
            window.location.replace("/login.html");
        }, 1200);

    } catch (error) {
        console.error("Registration error:", error);

        showRegisterMessage(
            error.message ||
            "Unable to create your account. Please try again.",
            "error"
        );

        setRegisterLoading(false);
    }
}


/**
 * 7. INITIALIZE REGISTRATION PAGE
 */

function initializeRegistrationPage() {
    if (
        !registerForm ||
        !nameInput ||
        !emailInput ||
        !passwordInput ||
        !confirmPasswordInput ||
        !acceptTerms
    ) {
        console.error(
            "Registration form elements could not be found."
        );

        return;
    }

    // Redirect users who are already authenticated.
    if (redirectIfAuthenticated()) {
        return;
    }

    initializePasswordToggle();

    registerForm.addEventListener(
        "submit",
        handleRegistration
    );
}


/**
 * 8. START
 */

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeRegistrationPage
    );
} else {
    initializeRegistrationPage();
}
