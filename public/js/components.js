
/**
 * =========================================================
 * EVENTHUB
 * Shared Frontend Components
 * =========================================================
 *
 * Loads reusable header and footer components and initializes
 * shared navigation, authentication and logout functionality.
 */

import {
    isAuthenticated,
    logout
} from "./session.js";


/**
 * 1. LOAD HTML COMPONENT
 *
 * Fetches and inserts a shared HTML component.
 */
async function loadComponent(selector, url) {

    const container = document.querySelector(selector);

    if (!container) {
        return false;
    }

    try {

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(
                `Unable to load component: ${url} (${response.status})`
            );
        }

        container.innerHTML = await response.text();

        return true;

    } catch (error) {

        console.error("EventHub component loading error:", error);

        return false;

    }

}


/**
 * 2. LOAD SHARED HEADER AND FOOTER
 *
 * These components are shared across public pages.
 */
async function loadSharedComponents() {

    const results = await Promise.all([

        loadComponent(
            "#siteHeader",
            "/components/header.html"
        ),

        loadComponent(
            "#siteFooter",
            "/components/footer.html"
        )

    ]);

    return results;

}


/**
 * 3. PUBLIC HEADER AUTHENTICATION
 *
 * Guests see:
 * - Log In
 * - Get Started
 *
 * Authenticated attendees see:
 * - My Dashboard
 * - Log Out
 */

/**
 * 3. PUBLIC HEADER AUTHENTICATION
 *
 * Controls guest links, attendee links and logout modal.
 */
export function initializePublicAuthentication() {

    const authenticated = isAuthenticated();

    const guestElements = [
        document.getElementById("desktopGuestLinks"),
        document.getElementById("mobileGuestLinks")
    ];

    const userElements = [
        document.getElementById("desktopUserLinks"),
        document.getElementById("mobileUserLinks")
    ];


    // Update element visibility.
    function setVisibility(element, visible) {

        if (!element) {
            return;
        }

        element.hidden = !visible;

        if (visible) {
            element.style.removeProperty("display");
        } else {
            element.style.display = "none";
        }

    }


    // Show or hide guest links.
    guestElements.forEach(element => {
        setVisibility(element, !authenticated);
    });


    // Show or hide attendee links.
    userElements.forEach(element => {
        setVisibility(element, authenticated);
    });


    // Logout modal elements.
    const logoutModal = document.getElementById("publicLogoutModal");

    const cancelLogoutButton = document.getElementById(
        "cancelPublicLogout"
    );

    const confirmLogoutButton = document.getElementById(
        "confirmPublicLogout"
    );

    const logoutButtons = document.querySelectorAll(
        ".publicLogoutButton"
    );


    if (!logoutModal || !authenticated) {
        return;
    }


    // Open logout modal.
    function openLogoutModal() {

        logoutModal.hidden = false;

        document.body.style.overflow = "hidden";

        cancelLogoutButton?.focus();

    }


    // Close logout modal.
    function closeLogoutModal() {

        logoutModal.hidden = true;

        document.body.style.overflow = "";

    }


    // Open modal from desktop or mobile logout button.
    logoutButtons.forEach(button => {

        button.addEventListener("click", openLogoutModal);

    });


    // Cancel logout.
    cancelLogoutButton?.addEventListener("click", closeLogoutModal);


    // Close modal when backdrop is clicked.
    logoutModal.querySelectorAll("[data-close-logout]").forEach(element => {

        element.addEventListener("click", closeLogoutModal);

    });


    // Close modal with Escape key.
    document.addEventListener("keydown", event => {

        if (event.key === "Escape" && !logoutModal.hidden) {
            closeLogoutModal();
        }

    });


    // Confirm logout.
    confirmLogoutButton?.addEventListener("click", () => {

        logout();

        window.location.replace("/");

    });

}



/**
 * 4. MOBILE NAVIGATION
 *
 * Controls the responsive navigation menu.
 */
export function initializeMobileNavigation() {

    const menuToggle = document.getElementById("mobileMenuToggle");

    const navigation = document.getElementById("mainNavigation");

    if (!menuToggle || !navigation) {
        return;
    }


    function openMenu() {

        navigation.classList.add("is-open");

        menuToggle.setAttribute("aria-expanded", "true");

        menuToggle.setAttribute(
            "aria-label",
            "Close navigation menu"
        );

    }


    function closeMenu() {

        navigation.classList.remove("is-open");

        menuToggle.setAttribute("aria-expanded", "false");

        menuToggle.setAttribute(
            "aria-label",
            "Open navigation menu"
        );

    }


    menuToggle.addEventListener("click", () => {

        const isOpen = navigation.classList.contains("is-open");

        if (isOpen) {
            closeMenu();
        } else {
            openMenu();
        }

    });


    navigation.querySelectorAll("a").forEach(link => {

        link.addEventListener("click", closeMenu);

    });


    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            closeMenu();
        }

    });


    window.addEventListener("resize", () => {

        if (window.innerWidth > 850) {
            closeMenu();
        }

    });

}


/**
 * 5. DYNAMIC COPYRIGHT YEAR
 */
export function initializeCopyrightYear() {

    const yearElement = document.getElementById("currentYear");

    if (!yearElement) {
        return;
    }

    yearElement.textContent = new Date().getFullYear();

}


/**
 * 6. ACTIVE NAVIGATION LINK
 */
export function initializeActiveNavigation() {

    const currentPath = window.location.pathname.replace(/\/$/, "") || "/";

    const navigationLinks = document.querySelectorAll(
        ".main-navigation a[href]"
    );

    navigationLinks.forEach(link => {

        const linkUrl = new URL(link.href, window.location.origin);

        const linkPath = linkUrl.pathname.replace(/\/$/, "") || "/";

        // Ignore links pointing to sections on the same page.
        const isActive = linkPath === currentPath &&
            !linkUrl.hash;

        link.classList.toggle("active", isActive);

        if (isActive) {

            link.setAttribute("aria-current", "page");

        } else {

            link.removeAttribute("aria-current");

        }

    });

}


/**
 * 7. INITIALIZE SHARED FUNCTIONALITY
 *
 * Called after the shared HTML has loaded.
 */
function initializeComponents() {

    initializePublicAuthentication();

    initializeMobileNavigation();

    initializeCopyrightYear();

    initializeActiveNavigation();

}


/**
 * 8. START EVENTHUB COMPONENTS
 */
async function startEventHubComponents() {

    await loadSharedComponents();

    initializeComponents();

}


// Run when the document is ready.
if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        startEventHubComponents,
        { once: true }
    );

} else {

    startEventHubComponents();

}
