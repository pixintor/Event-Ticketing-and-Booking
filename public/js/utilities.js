
/**
 * EVENTHUB FRONTEND UTILITIES
 *
 * Shared helper functions used throughout the application.
 */

// --------------------------------------------------
// 1. CURRENCY FORMATTING
// --------------------------------------------------

/**
 * Format an amount in Nigerian Naira.
 *
 * Backend prices are stored in kobo/cents.
 * Example: 500000 becomes ₦5,000.
 */
export function formatCurrency(amount, options = {}) {
    const {
        fromKobo = true,
        maximumFractionDigits = 0
    } = options;

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount)) {
        return "₦0";
    }

    const nairaAmount = fromKobo
        ? numericAmount / 100
        : numericAmount;

    return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        minimumFractionDigits: 0,
        maximumFractionDigits
    }).format(nairaAmount);
}


// --------------------------------------------------
// 2. DATE AND TIME FORMATTING
// --------------------------------------------------

/**
 * Format a date into a readable format.
 */
export function formatDate(date, options = {}) {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "Invalid date";
    }

    return new Intl.DateTimeFormat("en-NG", {
        day: "numeric",
        month: "short",
        year: "numeric",
        ...options
    }).format(parsedDate);
}

/**
 * Format date and time together.
 */
export function formatDateTime(date) {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "Invalid date";
    }

    return new Intl.DateTimeFormat("en-NG", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true
    }).format(parsedDate);
}

/**
 * Format time only.
 */
export function formatTime(date) {
    if (!date) return "Time unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "Invalid time";
    }

    return new Intl.DateTimeFormat("en-NG", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true
    }).format(parsedDate);
}

/**
 * Check whether an event has already started.
 */
export function hasEventStarted(startDate) {
    if (!startDate) return false;

    const date = new Date(startDate);

    return !Number.isNaN(date.getTime()) &&
        date.getTime() <= Date.now();
}

/**
 * Check whether an event has ended.
 */
export function hasEventEnded(endDate) {
    if (!endDate) return false;

    const date = new Date(endDate);

    return !Number.isNaN(date.getTime()) &&
        date.getTime() < Date.now();
}

/**
 * Calculate the number of days remaining until an event.
 */
export function getDaysUntilEvent(startDate) {
    if (!startDate) return null;

    const eventDate = new Date(startDate);

    if (Number.isNaN(eventDate.getTime())) {
        return null;
    }

    const difference = eventDate.getTime() - Date.now();

    return Math.ceil(
        difference / (1000 * 60 * 60 * 24)
    );
}


// --------------------------------------------------
// 3. TEXT HELPERS
// --------------------------------------------------

/**
 * Truncate long text.
 */
export function truncateText(text, maxLength = 120) {
    if (!text) return "";

    const value = String(text);

    if (value.length <= maxLength) {
        return value;
    }

    return `${value.slice(0, maxLength).trim()}...`;
}

/**
 * Capitalize the first letter of each word.
 */
export function titleCase(text) {
    if (!text) return "";

    return String(text)
        .toLowerCase()
        .replace(/\b\w/g, character =>
            character.toUpperCase()
        );
}

/**
 * Convert a value into a URL-friendly slug.
 */
export function slugify(text) {
    if (!text) return "";

    return String(text)
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

/**
 * Escape HTML characters before inserting untrusted text
 * into HTML templates.
 */
export function escapeHTML(value) {
    return String(value ?? "").replace(
        /[&<>"']/g,
        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]
    );
}


// --------------------------------------------------
// 4. EVENT STATUS HELPERS
// --------------------------------------------------

/**
 * Return a readable event status.
 */
export function formatEventStatus(status) {
    if (!status) return "Unknown";

    return titleCase(
        String(status).replace(/[_-]/g, " ")
    );
}

/**
 * Return a Bootstrap badge class for an event status.
 */
export function getEventStatusClass(status) {
    const normalizedStatus = String(status || "")
        .toLowerCase()
        .replace(/[_\s]/g, "-");

    const statusClasses = {
        published: "success",
        active: "success",
        completed: "secondary",
        cancelled: "danger",
        draft: "warning",
        pending: "warning",
        sold_out: "danger",
        "sold-out": "danger"
    };

    return statusClasses[normalizedStatus] || "secondary";
}


// --------------------------------------------------
// 5. IMAGE HELPERS
// --------------------------------------------------

/**
 * Default image used when an event has no cover image.
 *
 * We will create this local asset later:
 * /assets/images/event-placeholder.jpg
 */
export const DEFAULT_EVENT_IMAGE =
    "/assets/images/event-placeholder.jpg";

/**
 * Return an event image URL or the default image.
 */
export function getEventImage(imageUrl) {
    if (
        typeof imageUrl !== "string" ||
        !imageUrl.trim()
    ) {
        return DEFAULT_EVENT_IMAGE;
    }

    return imageUrl.trim();
}

/**
 * Attach fallback handling to an image element.
 *
 * Example:
 * handleImageFallback(document.querySelectorAll(".event-image"));
 */
export function handleImageFallback(images) {
    const imageElements = images instanceof NodeList ||
        images instanceof HTMLCollection
        ? Array.from(images)
        : [images];

    imageElements.forEach(image => {
        if (!(image instanceof HTMLImageElement)) {
            return;
        }

        image.addEventListener("error", () => {
            if (image.src.endsWith(DEFAULT_EVENT_IMAGE)) {
                return;
            }

            image.src = DEFAULT_EVENT_IMAGE;
        }, { once: true });
    });
}


// --------------------------------------------------
// 6. FORM HELPERS
// --------------------------------------------------

/**
 * Get form values as an object.
 */
export function getFormData(form) {
    if (!(form instanceof HTMLFormElement)) {
        throw new Error("A valid HTML form is required.");
    }

    return Object.fromEntries(
        new FormData(form).entries()
    );
}

/**
 * Check whether an email address looks valid.
 */
export function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        String(email || "").trim()
    );
}

/**
 * Check whether a password meets the minimum length.
 */
export function isValidPassword(
    password,
    minimumLength = 8
) {
    return String(password || "").length >= minimumLength;
}

/**
 * Display a validation message beside a form field.
 */
export function showFieldError(field, message) {
    if (!field) return;

    field.classList.add("is-invalid");

    let feedback = field.parentElement.querySelector(
        ".invalid-feedback"
    );

    if (!feedback) {
        feedback = document.createElement("div");
        feedback.className = "invalid-feedback";
        field.insertAdjacentElement("afterend", feedback);
    }

    feedback.textContent = message;
}

/**
 * Clear validation errors from a form.
 */
export function clearFormErrors(form) {
    if (!form) return;

    form.querySelectorAll(".is-invalid").forEach(field => {
        field.classList.remove("is-invalid");
    });

    form.querySelectorAll(".invalid-feedback").forEach(
        feedback => feedback.remove()
    );
}


// --------------------------------------------------
// 7. NOTIFICATION HELPERS
// --------------------------------------------------

/**
 * Display a notification.
 *
 * Requires an element with id="notificationContainer".
 * The shared page component will provide this container.
 */
export function showNotification(
    message,
    type = "info",
    duration = 5000
) {
    let container = document.getElementById(
        "notificationContainer"
    );

    if (!container) {
        container = document.createElement("div");
        container.id = "notificationContainer";
        container.className = "notification-container";
        container.setAttribute("aria-live", "polite");
        container.setAttribute("aria-atomic", "false");

        document.body.appendChild(container);
    }

    const notification = document.createElement("div");

    const allowedTypes = [
        "success",
        "error",
        "warning",
        "info"
    ];

    const safeType = allowedTypes.includes(type)
        ? type
        : "info";

    notification.className =
        `notification notification-${safeType}`;

    const messageElement = document.createElement("span");
    messageElement.textContent = message;

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "notification-close";
    closeButton.setAttribute("aria-label", "Dismiss notification");
    closeButton.textContent = "×";

    notification.append(messageElement, closeButton);
    container.appendChild(notification);

    let timeout;

    const removeNotification = () => {
        clearTimeout(timeout);
        notification.remove();
    };

    closeButton.addEventListener(
        "click",
        removeNotification
    );

    if (duration > 0) {
        timeout = setTimeout(
            removeNotification,
            duration
        );
    }

    return notification;
}


// --------------------------------------------------
// 8. LOADING HELPERS
// --------------------------------------------------

/**
 * Display a loading state inside an element.
 */
export function showLoading(
    element,
    message = "Loading..."
) {
    if (!element) return;

    element.innerHTML = `
        <div class="loading-state" role="status">
            <span class="loading-spinner" aria-hidden="true"></span>
            <span>${escapeHTML(message)}</span>
        </div>
    `;
}

/**
 * Clear an element's loading state.
 */
export function hideLoading(element) {
    if (!element) return;

    const loadingElement = element.querySelector(
        ".loading-state"
    );

    if (loadingElement) {
        loadingElement.remove();
    }
}


// --------------------------------------------------
// 9. URL HELPERS
// --------------------------------------------------

/**
 * Get a query parameter from the current URL.
 */
export function getQueryParam(name) {
    return new URLSearchParams(
        window.location.search
    ).get(name);
}

/**
 * Update query parameters without reloading the page.
 */
export function updateQueryParams(params = {}) {
    const url = new URL(window.location.href);

    Object.entries(params).forEach(([key, value]) => {
        if (
            value === null ||
            value === undefined ||
            value === ""
        ) {
            url.searchParams.delete(key);
        } else {
            url.searchParams.set(key, String(value));
        }
    });

    window.history.replaceState({}, "", url);
}


// --------------------------------------------------
// 10. GENERAL HELPERS
// --------------------------------------------------

/**
 * Debounce a function.
 * Useful for event search inputs.
 */
export function debounce(callback, delay = 400) {
    let timeout;

    return (...args) => {
        clearTimeout(timeout);

        timeout = setTimeout(() => {
            callback(...args);
        }, delay);
    };
}

/**
 * Convert a value into a safe number.
 */
export function toNumber(value, fallback = 0) {
    const number = Number(value);

    return Number.isFinite(number)
        ? number
        : fallback;
}

/**
 * Generate a random identifier for frontend-only use.
 */
export function generateId() {
    if (window.crypto?.randomUUID) {
        return window.crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random()
        .toString(16)
        .slice(2)}`;
}
