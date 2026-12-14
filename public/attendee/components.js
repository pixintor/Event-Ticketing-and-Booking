
/**
 * =========================================================
 * EVENTHUB — ATTENDEE SHARED COMPONENTS
 * =========================================================
 *
 * Handles:
 * - Dynamic sidebar loading
 * - Dynamic topbar loading
 * - Dynamic footer loading
 * - Active navigation
 * - Attendee profile information
 * - Mobile sidebar navigation
 * - Logout functionality
 * - Dynamic page titles
 * - Current year
 */

import {
    getCurrentUser,
    requireAuthentication,
    logout
} from "../js/session.js";


/* =========================================================
   1. COMPONENT CONFIGURATION
   ========================================================= */

const COMPONENTS = {
    sidebar: "/attendee/components/sidebar.html",
    topbar: "/attendee/components/topbar.html",
    footer: "/attendee/components/footer.html"
};


/**
 * Page titles mapped to their respective URLs.
 */
const PAGE_TITLES = {
    "dashboard.html": "Dashboard",
    "bookings.html": "My Bookings",
    "tickets.html": "My Tickets"
};


/* =========================================================
   2. LOAD COMPONENT
   ========================================================= */

async function loadComponent(containerId, componentUrl) {

    const container = document.getElementById(containerId);

    if (!container) {
        console.warn(`Component container not found: ${containerId}`);
        return false;
    }

    try {

        const response = await fetch(componentUrl);

        if (!response.ok) {
            throw new Error(`Failed to load ${componentUrl}`);
        }

        const html = await response.text();

        container.innerHTML = html;

        return true;

    } catch (error) {

        console.error("Component loading error:", error);

        container.innerHTML = `
            <p class="component-error">
                Unable to load page component.
            </p>
        `;

        return false;
    }
}


/* =========================================================
   3. LOAD ALL SHARED COMPONENTS
   ========================================================= */

async function loadAttendeeComponents() {

    const results = await Promise.all([

        loadComponent("attendeeSidebarContainer", COMPONENTS.sidebar),

        loadComponent("attendeeTopbarContainer", COMPONENTS.topbar),

        loadComponent("attendeeFooterContainer", COMPONENTS.footer)

    ]);

    return results.every(Boolean);
}


/* =========================================================
   4. ATTENDEE PROFILE
   ========================================================= */

function getAttendeeName(user) {

    return (
        user?.name ||
        user?.fullName ||
        user?.full_name ||
        user?.username ||
        "Attendee"
    );

}


function getInitials(name) {

    if (!name || typeof name !== "string") {
        return "A";
    }

    const names = name.trim().split(/\s+/);

    if (names.length === 1) {
        return names[0].substring(0, 2).toUpperCase();
    }

    return (
        names[0].charAt(0) +
        names[names.length - 1].charAt(0)
    ).toUpperCase();

}


function loadAttendeeProfile() {

    const user = getCurrentUser();

    if (!user) {
        return;
    }

    const name = getAttendeeName(user);

    const avatar = getInitials(name);

    const attendeeName = document.getElementById("attendeeName");

    const attendeeAvatar = document.getElementById("attendeeAvatar");

    if (attendeeName) {
        attendeeName.textContent = name;
    }

    if (attendeeAvatar) {
        attendeeAvatar.textContent = avatar;
    }

}


/* =========================================================
   5. DYNAMIC PAGE TITLE
   ========================================================= */

function initializePageTitle() {

    const pageTitleElement = document.getElementById("pageTitle");

    if (!pageTitleElement) {
        return;
    }

    const currentPage = window.location.pathname
        .split("/")
        .pop()
        .toLowerCase();

    const pageTitle = PAGE_TITLES[currentPage] || "Dashboard";

    pageTitleElement.textContent = pageTitle;

    document.title = `${pageTitle} | EVENTHUB`;

}


/* =========================================================
   6. ACTIVE NAVIGATION
   ========================================================= */

function initializeActiveNavigation() {

    const currentPage = window.location.pathname
        .split("/")
        .pop()
        .replace(".html", "")
        .toLowerCase();

    document.querySelectorAll(".attendee-nav-link[data-page]")
        .forEach(link => {

            const linkPage = link.dataset.page;

            const isActive = linkPage === currentPage;

            link.classList.toggle("active", isActive);

            if (isActive) {
                link.setAttribute("aria-current", "page");
            } else {
                link.removeAttribute("aria-current");
            }

        });

}


/* =========================================================
   7. MOBILE SIDEBAR
   ========================================================= */

function initializeSidebar() {

    const sidebar = document.getElementById("attendeeSidebar");

    const toggleButton = document.getElementById("sidebarToggle");

    const closeButton = document.getElementById("sidebarClose");

    const overlay = document.getElementById("sidebarOverlay");


    function openSidebar() {

        sidebar?.classList.add("open");

        overlay?.classList.add("active");

        toggleButton?.setAttribute("aria-expanded", "true");

        document.body.style.overflow = "hidden";

    }


    function closeSidebar() {

        sidebar?.classList.remove("open");

        overlay?.classList.remove("active");

        toggleButton?.setAttribute("aria-expanded", "false");

        document.body.style.overflow = "";

    }


    toggleButton?.addEventListener("click", openSidebar);

    closeButton?.addEventListener("click", closeSidebar);

    overlay?.addEventListener("click", closeSidebar);


    sidebar?.querySelectorAll(".attendee-nav-link")
        .forEach(link => {

            link.addEventListener("click", closeSidebar);

        });


    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            closeSidebar();
        }

    });


    window.addEventListener("resize", () => {

        if (window.innerWidth > 800) {
            closeSidebar();
        }

    });

}


/* =========================================================
   8. LOGOUT
   ========================================================= */

function initializeLogout() {

    const logoutButton = document.getElementById("logoutButton");

    if (!logoutButton) {
        return;
    }

    logoutButton.addEventListener("click", async () => {

        const confirmed = window.confirm(
            "Are you sure you want to log out of your EVENTHUB account?"
        );

        if (!confirmed) {
            return;
        }

        logoutButton.disabled = true;

        const logoutText = logoutButton.querySelector("span:last-child");

        if (logoutText) {
            logoutText.textContent = "Logging out...";
        }

        try {

            await logout();

            window.location.replace("/login.html");

        } catch (error) {

            console.error("Logout error:", error);

            window.location.replace("/login.html");

        }

    });

}


/* =========================================================
   9. FOOTER YEAR
   ========================================================= */

function initializeFooter() {

    const currentYear = document.getElementById("currentYear");

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }

}


/* =========================================================
   10. INITIALIZE ATTENDEE COMPONENTS
   ========================================================= */

async function initializeAttendeeComponents() {

    // Protect attendee pages.
    if (!requireAuthentication()) {
        return;
    }

    // Load shared HTML components.
    const loaded = await loadAttendeeComponents();

    if (!loaded) {
        console.error("Some attendee components could not be loaded.");
        return;
    }

    // Initialize shared functionality.
    loadAttendeeProfile();

    initializePageTitle();

    initializeActiveNavigation();

    initializeSidebar();

    initializeLogout();

    initializeFooter();

    // Notify individual pages that shared components are ready.
    document.dispatchEvent(
        new Event("attendeeComponentsReady")
    );

}

/* =========================================================
   11. START APPLICATION
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {

    initializeAttendeeComponents();

});


