
/**
 * =========================================================
 * EVENTHUB ADMIN DASHBOARD
 * Main JavaScript
 * =========================================================
 *
 * Handles:
 * - Sidebar navigation
 * - Dashboard initialization
 * - Admin profile
 * - Dashboard statistics
 * - Recent events
 * - Recent activity
 * - Check-in staff overview
 *
 * Temporary sample data will be replaced with API data.
 */


/* =========================================================
   1. DASHBOARD ELEMENTS
   ========================================================= */

   import {
    requireRole,
    getDashboardUrl
} from "../js/session.js";

/**
 * =========================================================
 * ADMIN ACCESS PROTECTION
 * =========================================================
 */

// Only authenticated Organizers can access this dashboard.
const hasAdminAccess = requireRole(
    ["organizer", "organiser"],
    getDashboardUrl()
);

const elements = {

    sidebar: document.getElementById("adminSidebar"),

    sidebarToggle: document.getElementById("sidebarToggle"),

    sidebarClose: document.getElementById("sidebarClose"),

    sidebarOverlay: document.getElementById("sidebarOverlay"),

    adminName: document.getElementById("adminName"),

    adminRole: document.getElementById("adminRole"),

    adminAvatar: document.getElementById("adminAvatar"),

    currentDate: document.getElementById("currentDate"),

    currentYear: document.getElementById("adminCurrentYear"),

    totalEvents: document.getElementById("totalEvents"),

    totalAttendees: document.getElementById("totalAttendees"),

    totalTicketsSold: document.getElementById("totalTicketsSold"),

    totalRevenue: document.getElementById("totalRevenue"),

    revenueSummary: document.getElementById("revenueSummary"),

    revenueGrowth: document.getElementById("revenueGrowth"),

    revenuePeriod: document.getElementById("revenuePeriod"),

    revenueChart: document.getElementById("revenueChart"),

    recentEventsTable: document.getElementById("recentEventsTable"),

    recentActivity: document.getElementById("recentActivity"),

    staffOverview: document.getElementById("staffOverview"),

    adminLogout: document.getElementById("adminLogout")

};


/* =========================================================
   2. TEMPORARY DASHBOARD DATA
   ========================================================= */

const dashboardData = {

    statistics: {

        totalEvents: 12,

        totalAttendees: 1845,

        totalTicketsSold: 2360,

        totalRevenue: 11850000

    },


    events: [

        {
            id: 1,
            name: "Abuja Tech Conference 2027",
            date: "15 Jan 2027",
            attendees: 450,
            status: "Published"
        },

        {
            id: 2,
            name: "Business Growth Summit",
            date: "22 Jan 2027",
            attendees: 280,
            status: "Published"
        },

        {
            id: 3,
            name: "Creative Entrepreneurs Meetup",
            date: "05 Feb 2027",
            attendees: 120,
            status: "Draft"
        }

    ],


    activities: [

        {
            title: "New ticket purchased",
            description: "A ticket was purchased for Abuja Tech Conference.",
            time: "Recently",
            type: "ticket"
        },

        {
            title: "New attendee registered",
            description: "A new attendee joined EVENTHUB.",
            time: "Recently",
            type: "attendee"
        },

        {
            title: "Event published",
            description: "Business Growth Summit was published.",
            time: "Recently",
            type: "event"
        }

    ],


    staff: [

        {
            name: "John Samuel",
            email: "john@example.com",
            event: "Abuja Tech Conference 2027",
            status: "Active",
            checkedIn: 45
        },

        {
            name: "Mary James",
            email: "mary@example.com",
            event: "Business Growth Summit",
            status: "Active",
            checkedIn: 32
        },

        {
            name: "David Peter",
            email: "david@example.com",
            event: "Abuja Tech Conference 2027",
            status: "Active",
            checkedIn: 28
        }

    ]

};


/* =========================================================
   3. UTILITY FUNCTIONS
   ========================================================= */

/**
 * Format Nigerian Naira.
 */
function formatCurrency(amount) {

    return new Intl.NumberFormat("en-NG", {

        style: "currency",

        currency: "NGN",

        maximumFractionDigits: 0

    }).format(amount);

}


/**
 * Format numbers.
 */
function formatNumber(number) {

    return new Intl.NumberFormat("en-NG").format(number);

}


/**
 * Escape HTML before inserting dynamic text.
 */
function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const entities = {

            "&": "&amp;",

            "<": "&lt;",

            ">": "&gt;",

            '"': "&quot;",

            "'": "&#039;"

        };

        return entities[character];

    });

}


/* =========================================================
   4. SIDEBAR NAVIGATION
   ========================================================= */

function initializeSidebar() {

    const sidebar = elements.sidebar;

    const toggle = elements.sidebarToggle;

    const close = elements.sidebarClose;

    const overlay = elements.sidebarOverlay;


    if (!sidebar || !toggle || !overlay) {
        return;
    }


    function openSidebar() {

        sidebar.classList.add("open");

        overlay.classList.add("active");

        toggle.setAttribute("aria-expanded", "true");

        document.body.style.overflow = "hidden";

    }


    function closeSidebar() {

        sidebar.classList.remove("open");

        overlay.classList.remove("active");

        toggle.setAttribute("aria-expanded", "false");

        document.body.style.overflow = "";

    }


    toggle.addEventListener("click", () => {

        if (sidebar.classList.contains("open")) {

            closeSidebar();

        } else {

            openSidebar();

        }

    });


    close?.addEventListener("click", closeSidebar);

    overlay.addEventListener("click", closeSidebar);


    // Close sidebar when a navigation link is selected.
    sidebar.querySelectorAll(".admin-nav-link").forEach(link => {

        link.addEventListener("click", closeSidebar);

    });


    // Close sidebar using Escape.
    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {

            closeSidebar();

        }

    });


    // Close mobile sidebar when returning to desktop.
    window.addEventListener("resize", () => {

        if (window.innerWidth > 850) {

            closeSidebar();

        }

    });

}


/* =========================================================
   5. ACTIVE NAVIGATION
   ========================================================= */

function initializeActiveNavigation() {

    const currentPath = window.location.pathname
        .replace(/\/$/, "") || "/";

    const navigationLinks = document.querySelectorAll(
        ".admin-nav-link[data-page]"
    );


    navigationLinks.forEach(link => {

        const linkUrl = new URL(link.href, window.location.origin);

        const linkPath = linkUrl.pathname.replace(/\/$/, "") || "/";

        const isActive = linkPath === currentPath;

        link.classList.toggle("active", isActive);


        if (isActive) {

            link.setAttribute("aria-current", "page");

        } else {

            link.removeAttribute("aria-current");

        }

    });

}


/* =========================================================
   6. DATE AND COPYRIGHT
   ========================================================= */

function initializeDate() {

    if (elements.currentDate) {

        elements.currentDate.textContent =
            new Intl.DateTimeFormat("en-NG", {

                weekday: "short",

                day: "numeric",

                month: "short",

                year: "numeric"

            }).format(new Date());

    }


    if (elements.currentYear) {

        elements.currentYear.textContent =
            new Date().getFullYear();

    }

}


/* =========================================================
   7. ADMIN PROFILE
   ========================================================= */

function initializeAdminProfile() {

    // Temporary profile information.
    // This will be populated from the authenticated admin session.

    const admin = {

        name: "Administrator",

        role: "Super Administrator"

    };


    if (elements.adminName) {

        elements.adminName.textContent = admin.name;

    }


    if (elements.adminRole) {

        elements.adminRole.textContent = admin.role;

    }


    if (elements.adminAvatar) {

        elements.adminAvatar.textContent =
            admin.name.charAt(0).toUpperCase();

    }

}


/* =========================================================
   8. DASHBOARD STATISTICS
   ========================================================= */

function renderDashboardStatistics() {

    const statistics = dashboardData.statistics;


    if (elements.totalEvents) {

        elements.totalEvents.textContent =
            formatNumber(statistics.totalEvents);

    }


    if (elements.totalAttendees) {

        elements.totalAttendees.textContent =
            formatNumber(statistics.totalAttendees);

    }


    if (elements.totalTicketsSold) {

        elements.totalTicketsSold.textContent =
            formatNumber(statistics.totalTicketsSold);

    }


    if (elements.totalRevenue) {

        elements.totalRevenue.textContent =
            formatCurrency(statistics.totalRevenue);

    }


    if (elements.revenueSummary) {

        elements.revenueSummary.textContent =
            formatCurrency(statistics.totalRevenue);

    }


    if (elements.revenueGrowth) {

        elements.revenueGrowth.textContent = "Sample data";

    }

}


/* =========================================================
   9. RECENT EVENTS
   ========================================================= */

function renderRecentEvents() {

    if (!elements.recentEventsTable) {
        return;
    }


    if (dashboardData.events.length === 0) {

        elements.recentEventsTable.innerHTML = `

            <tr>

                <td colspan="5" class="table-empty">

                    No events available yet.

                </td>

            </tr>

        `;

        return;

    }


    elements.recentEventsTable.innerHTML =
        dashboardData.events.map(event => {

            const statusClass = event.status.toLowerCase() === "published"
                ? "published"
                : "draft";


            return `

                <tr>

                    <td>
                        <strong>${escapeHTML(event.name)}</strong>
                    </td>

                    <td>${escapeHTML(event.date)}</td>

                    <td>${formatNumber(event.attendees)}</td>

                    <td>
                        <span class="event-status ${statusClass}">
                            ${escapeHTML(event.status)}
                        </span>
                    </td>

                    <td>
                        <a
                            href="/admin/pages/events.html"
                            class="table-action"
                        >
                            View
                        </a>
                    </td>

                </tr>

            `;

        }).join("");

}


/* =========================================================
   10. RECENT ACTIVITY
   ========================================================= */

function renderRecentActivity() {

    if (!elements.recentActivity) {
        return;
    }


    if (dashboardData.activities.length === 0) {

        elements.recentActivity.innerHTML = `

            <div class="activity-empty">

                <span>◷</span>

                <p>No recent activities available.</p>

            </div>

        `;

        return;

    }


    const activityIcons = {

        ticket: "▤",

        attendee: "♙",

        event: "▣"

    };


    elements.recentActivity.innerHTML =
        dashboardData.activities.map(activity => {

            return `

                <div class="activity-item">

                    <div class="activity-icon activity-${escapeHTML(activity.type)}">

                        ${activityIcons[activity.type] || "•"}

                    </div>

                    <div class="activity-details">

                        <strong>
                            ${escapeHTML(activity.title)}
                        </strong>

                        <p>
                            ${escapeHTML(activity.description)}
                        </p>

                        <span>
                            ${escapeHTML(activity.time)}
                        </span>

                    </div>

                </div>

            `;

        }).join("");

}


/* =========================================================
   11. CHECK-IN STAFF OVERVIEW
   ========================================================= */

function renderStaffOverview() {

    if (!elements.staffOverview) {
        return;
    }


    if (dashboardData.staff.length === 0) {

        elements.staffOverview.innerHTML = `

            <div class="staff-empty">

                <div class="staff-empty-icon">♙</div>

                <p>No check-in staff have been added yet.</p>

                <a
                    href="/admin/pages/checkin-staff.html"
                    class="admin-secondary-button"
                >
                    Add Check-in Staff
                </a>

            </div>

        `;

        return;

    }


    const totalCheckedIn = dashboardData.staff.reduce(
        (total, staff) => total + staff.checkedIn,
        0
    );


    elements.staffOverview.innerHTML = `

        <div class="staff-summary">

            <div>

                <span>Total Staff</span>

                <strong>${dashboardData.staff.length}</strong>

            </div>

            <div>

                <span>Attendees Checked In</span>

                <strong>${formatNumber(totalCheckedIn)}</strong>

            </div>

        </div>


        <div class="staff-list">

            ${dashboardData.staff.map(staff => `

                <div class="staff-item">

                    <div class="staff-avatar">

                        ${escapeHTML(staff.name.charAt(0).toUpperCase())}

                    </div>

                    <div class="staff-details">

                        <strong>${escapeHTML(staff.name)}</strong>

                        <span>${escapeHTML(staff.event)}</span>

                    </div>

                    <div class="staff-checkins">

                        <strong>${formatNumber(staff.checkedIn)}</strong>

                        <span>Checked in</span>

                    </div>

                </div>

            `).join("")}

        </div>

    `;

}


/* =========================================================
   12. REVENUE PERIOD SELECTOR
   ========================================================= */

function initializeRevenuePeriod() {

    if (!elements.revenuePeriod) {
        return;
    }


    elements.revenuePeriod.addEventListener("change", () => {

        /*
         * Revenue chart filtering will be connected
         * when the backend analytics endpoint is ready.
         */

    });

}


/* =========================================================
   13. ADMIN LOGOUT
   ========================================================= */

function initializeAdminLogout() {

    if (!elements.adminLogout) {
        return;
    }


    elements.adminLogout.addEventListener("click", () => {

        /*
         * Backend logout will be connected when the
         * authentication endpoint is confirmed.
         */

        const confirmed = window.confirm(
            "Are you sure you want to log out of EVENTHUB Admin?"
        );


        if (!confirmed) {
            return;
        }


        // Temporary redirect until backend logout is connected.
        window.location.replace("/");

    });

}


/* =========================================================
   14. INITIALIZE ADMIN DASHBOARD
   ========================================================= */

function initializeAdminDashboard() {

    initializeSidebar();

    initializeActiveNavigation();

    initializeDate();

    initializeAdminProfile();

    renderDashboardStatistics();

    renderRecentEvents();

    renderRecentActivity();

    renderStaffOverview();

    initializeRevenuePeriod();

    initializeAdminLogout();

}


/* =========================================================
   15. START DASHBOARD
   ========================================================= */

if (hasAdminAccess) {

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            initializeAdminDashboard,
            { once: true }
        );

    } else {

        initializeAdminDashboard();

    }

}