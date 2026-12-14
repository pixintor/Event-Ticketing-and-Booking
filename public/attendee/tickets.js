
/**
 * =========================================================
 * EVENTHUB — ATTENDEE MY TICKETS
 * =========================================================
 *
 * Handles:
 * - Ticket statistics
 * - Ticket filtering
 * - Ticket card rendering
 * - Loading, empty and error states
 *
 * Backend integration will be added when the attendee
 * tickets endpoint and response structure are confirmed.
 */


/* =========================================================
   1. PAGE ELEMENTS
   ========================================================= */

const elements = {

    totalTickets: document.getElementById("totalTickets"),

    upcomingTickets: document.getElementById("upcomingTickets"),

    pastTickets: document.getElementById("pastTickets"),

    ticketStatusFilter: document.getElementById("ticketStatusFilter"),

    ticketsLoading: document.getElementById("ticketsLoading"),

    ticketsError: document.getElementById("ticketsError"),

    ticketsErrorMessage: document.getElementById("ticketsErrorMessage"),

    retryTickets: document.getElementById("retryTickets"),

    ticketsEmpty: document.getElementById("ticketsEmpty"),

    ticketsContainer: document.getElementById("ticketsContainer")

};


/* =========================================================
   2. TICKET DATA
   ========================================================= */

// Real ticket data will be loaded from the backend later.
let tickets = [];


/* =========================================================
   3. UPDATE TICKET STATISTICS
   ========================================================= */

function updateTicketStatistics(ticketList = []) {

    const total = ticketList.length;

    const upcoming = ticketList.filter(ticket => {
        return ticket.category === "upcoming";
    }).length;

    const past = ticketList.filter(ticket => {
        return ticket.category === "past";
    }).length;


    if (elements.totalTickets) {
        elements.totalTickets.textContent = total;
    }

    if (elements.upcomingTickets) {
        elements.upcomingTickets.textContent = upcoming;
    }

    if (elements.pastTickets) {
        elements.pastTickets.textContent = past;
    }

}


/* =========================================================
   4. SHOW PAGE STATES
   ========================================================= */

function showTicketLoading() {

    if (elements.ticketsLoading) {
        elements.ticketsLoading.hidden = false;
    }

    if (elements.ticketsError) {
        elements.ticketsError.hidden = true;
    }

    if (elements.ticketsEmpty) {
        elements.ticketsEmpty.hidden = true;
    }

    if (elements.ticketsContainer) {
        elements.ticketsContainer.hidden = true;
    }

}


function showTicketEmptyState() {

    if (elements.ticketsLoading) {
        elements.ticketsLoading.hidden = true;
    }

    if (elements.ticketsError) {
        elements.ticketsError.hidden = true;
    }

    if (elements.ticketsEmpty) {
        elements.ticketsEmpty.hidden = false;
    }

    if (elements.ticketsContainer) {
        elements.ticketsContainer.hidden = true;
    }

}


function showTicketError(message = "Unable to load your tickets.") {

    if (elements.ticketsLoading) {
        elements.ticketsLoading.hidden = true;
    }

    if (elements.ticketsEmpty) {
        elements.ticketsEmpty.hidden = true;
    }

    if (elements.ticketsContainer) {
        elements.ticketsContainer.hidden = true;
    }

    if (elements.ticketsErrorMessage) {
        elements.ticketsErrorMessage.textContent = message;
    }

    if (elements.ticketsError) {
        elements.ticketsError.hidden = false;
    }

}


/* =========================================================
   5. FILTER TICKETS
   ========================================================= */

function getFilteredTickets() {

    const selectedFilter = elements.ticketStatusFilter?.value || "all";

    if (selectedFilter === "all") {
        return tickets;
    }

    return tickets.filter(ticket => {
        return ticket.category === selectedFilter;
    });

}


/* =========================================================
   6. RENDER TICKETS
   ========================================================= */

function renderTickets() {

    const filteredTickets = getFilteredTickets();

    if (!filteredTickets.length) {
        showTicketEmptyState();
        return;
    }

    /*
     * Ticket card rendering will be implemented when
     * the confirmed backend ticket response is available.
     */

    showTicketEmptyState();

}


/* =========================================================
   7. LOAD TICKETS
   ========================================================= */

async function loadTickets() {

    showTicketLoading();

    try {

        /*
         * Waiting for the backend engineer to confirm:
         * - Attendee tickets endpoint
         * - Ticket response structure
         * - QR ticket data structure
         */

        tickets = [];

        updateTicketStatistics(tickets);

        renderTickets();

    } catch (error) {

        console.error("Ticket loading error:", error);

        showTicketError(
            "We couldn't load your tickets. Please try again."
        );

    }

}


/* =========================================================
   8. EVENT LISTENERS
   ========================================================= */

function initializeTicketEvents() {

    if (elements.ticketStatusFilter) {

        elements.ticketStatusFilter.addEventListener(
            "change",
            renderTickets
        );

    }


    if (elements.retryTickets) {

        elements.retryTickets.addEventListener(
            "click",
            loadTickets
        );

    }

}


/* =========================================================
   9. INITIALIZE PAGE
   ========================================================= */

function initializeTicketsPage() {

    initializeTicketEvents();

    loadTickets();

}


/* =========================================================
   10. WAIT FOR SHARED COMPONENTS
   ========================================================= */

document.addEventListener(
    "attendeeComponentsReady",
    initializeTicketsPage
);
