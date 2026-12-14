/**
 * =========================================================
 * EVENTHUB — ATTENDEE DASHBOARD
 * =========================================================
 *
 * Handles:
 * - Dashboard statistics placeholders
 * - Recent bookings placeholder
 * - Upcoming events placeholder
 *
 * Shared components are handled by components.js.
 */


/* =========================================================
   1. DASHBOARD ELEMENTS
   ========================================================= */

const elements = {

    totalBookings: document.getElementById("totalBookings"),

    totalTickets: document.getElementById("totalTickets"),

    upcomingEvents: document.getElementById("upcomingEvents"),

    recentBookingsTable: document.getElementById("recentBookingsTable"),

    upcomingEventsContainer: document.getElementById("upcomingEventsContainer")

};


/* =========================================================
   2. DASHBOARD PLACEHOLDERS
   ========================================================= */

function initializeDashboardPlaceholders() {

    // Statistics
    if (elements.totalBookings) {
        elements.totalBookings.textContent = "—";
    }

    if (elements.totalTickets) {
        elements.totalTickets.textContent = "—";
    }

    if (elements.upcomingEvents) {
        elements.upcomingEvents.textContent = "—";
    }


    // Recent bookings
    if (elements.recentBookingsTable) {

        elements.recentBookingsTable.innerHTML = `
            <tr>
                <td colspan="6" class="table-loading">
                    Booking information will appear here.
                </td>
            </tr>
        `;

    }


    // Upcoming events
    if (elements.upcomingEventsContainer) {

        elements.upcomingEventsContainer.innerHTML = `
            <div class="upcoming-events-loading">
                Your upcoming events will appear here.
            </div>
        `;

    }

}


/* =========================================================
   3. INITIALIZE DASHBOARD
   ========================================================= */

function initializeDashboard() {

    initializeDashboardPlaceholders();

}


/* =========================================================
   4. WAIT FOR SHARED COMPONENTS
   ========================================================= */

document.addEventListener(
    "attendeeComponentsReady",
    initializeDashboard
);