
/**
 * EVENTHUB — BOOKING PAGE
 *
 * Provides:
 * - Event and ticket retrieval
 * - Selected ticket summary
 * - Ticket quantity controls
 * - Booking total calculation
 * - Attendee authentication check
 * - Booking creation through the backend API
 */

import api from "../api.js";

import {
    formatCurrency,
    formatDate,
    formatTime,
    escapeHTML,
    showNotification
} from "../utilities.js";

import {
    getCurrentUser,
    isAuthenticated
} from "../session.js";


// --------------------------------------------------
// 1. PAGE STATE
// --------------------------------------------------

let currentEvent = null;
let selectedTier = null;
let ticketQuantity = 1;
let maximumQuantity = 10;
let isSubmitting = false;


// --------------------------------------------------
// 2. DOM ELEMENTS
// --------------------------------------------------

const elements = {
    loading: document.getElementById("bookingLoading"),
    error: document.getElementById("bookingError"),
    errorMessage: document.getElementById("bookingErrorMessage"),
    content: document.getElementById("bookingContent"),

    selectedTicket: document.getElementById("selectedTicket"),

    quantityInput: document.getElementById("ticketQuantity"),
    decreaseButton: document.getElementById("decreaseQuantity"),
    increaseButton: document.getElementById("increaseQuantity"),
    quantityAvailability: document.getElementById("quantityAvailability"),

    attendeeInformation: document.getElementById("attendeeInformation"),

    eventSummary: document.getElementById("bookingEventSummary"),
    ticketPrice: document.getElementById("summaryTicketPrice"),
    summaryQuantity: document.getElementById("summaryQuantity"),
    total: document.getElementById("bookingTotal"),

    notice: document.getElementById("bookingNotice"),
    confirmButton: document.getElementById("confirmBooking")
};


// --------------------------------------------------
// 3. URL PARAMETERS
// --------------------------------------------------

function getBookingParameters() {
    const params = new URLSearchParams(window.location.search);

    return {
        eventId: params.get("eventId"),
        tierId: params.get("tierId")
    };
}


// --------------------------------------------------
// 4. EVENT AND TICKET HELPERS
// --------------------------------------------------

function getEventStartDate(event) {
    return (
        event.startDate ||
        event.startAt ||
        event.startsAt ||
        event.start_date ||
        null
    );
}


function getTierId(tier) {
    return tier.id || tier.tierId || "";
}


function getTierPrice(tier) {
    return Number(
        tier.priceCents ??
        tier.price ??
        0
    );
}


function getTierAvailability(tier) {
    if (tier.seatsLeft !== undefined) {
        return Number(tier.seatsLeft);
    }

    if (tier.availableQuantity !== undefined) {
        return Number(tier.availableQuantity);
    }

    if (
        tier.capacity !== undefined &&
        tier.sold !== undefined
    ) {
        return Math.max(
            0,
            Number(tier.capacity) - Number(tier.sold)
        );
    }

    return null;
}


function getTierName(tier) {
    return tier.name || tier.title || "Selected Ticket";
}


function extractEvent(response) {
    return (
        response?.event ||
        response?.data?.event ||
        response?.data ||
        response
    );
}


function getTicketTiers(event) {
    return event.ticketTiers || event.tiers || [];
}


// --------------------------------------------------
// 5. ERROR HANDLING
// --------------------------------------------------

function showBookingError(message) {
    elements.loading.hidden = true;
    elements.content.hidden = true;
    elements.error.hidden = false;

    elements.errorMessage.textContent = message;
}


// --------------------------------------------------
// 6. LOAD EVENT AND SELECTED TICKET
// --------------------------------------------------

async function loadBookingDetails() {
    const { eventId, tierId } = getBookingParameters();

    if (!eventId || !tierId) {
        showBookingError(
            "Your event or ticket selection is missing. Please select a ticket again."
        );
        return;
    }

    try {
        const response = await api.get(
            `/api/events/${encodeURIComponent(eventId)}`
        );

        currentEvent = extractEvent(response);

        if (!currentEvent || !(currentEvent.id || currentEvent.eventId)) {
            throw new Error("The selected event could not be found.");
        }

        const tiers = getTicketTiers(currentEvent);

        selectedTier = tiers.find(
            tier => String(getTierId(tier)) === String(tierId)
        );

        if (!selectedTier) {
            throw new Error(
                "The selected ticket is no longer available. Please return to the event page and select another ticket."
            );
        }

        const availability = getTierAvailability(selectedTier);

        if (availability !== null && availability <= 0) {
            throw new Error(
                "Sorry, this ticket has sold out."
            );
        }

        if (availability !== null) {
            maximumQuantity = Math.min(10, availability);
        }

        if (maximumQuantity < 1) {
            throw new Error("No tickets are currently available.");
        }

        ticketQuantity = 1;

        renderBookingDetails();

        elements.loading.hidden = true;
        elements.error.hidden = true;
        elements.content.hidden = false;

    } catch (error) {
        console.error("Booking preparation error:", error);

        showBookingError(
            error.message || "Unable to prepare your booking."
        );
    }
}


// --------------------------------------------------
// 7. RENDER SELECTED TICKET
// --------------------------------------------------

function renderSelectedTicket() {
    const price = getTierPrice(selectedTier);
    const tierName = getTierName(selectedTier);

    elements.selectedTicket.innerHTML = `
        <div class="selected-ticket-details">

            <div>
                <span class="selected-ticket-label">
                    Selected Ticket
                </span>

                <h3>${escapeHTML(tierName)}</h3>

                <p>
                    ${escapeHTML(selectedTier.description || "Event admission ticket")}
                </p>
            </div>

            <strong class="selected-ticket-price">
                ${price <= 0 ? "Free" : formatCurrency(price)}
            </strong>

        </div>
    `;
}


// --------------------------------------------------
// 8. RENDER EVENT SUMMARY
// --------------------------------------------------

function renderEventSummary() {
    const startDate = getEventStartDate(currentEvent);

    const venue =
        currentEvent.venue ||
        currentEvent.location ||
        currentEvent.city ||
        "Location to be announced";

    elements.eventSummary.innerHTML = `
        <div class="booking-event-summary">

            <h3>${escapeHTML(currentEvent.title || "Event")}</h3>

            <p>
                <strong>Date:</strong>
                ${startDate ? escapeHTML(formatDate(startDate)) : "To be announced"}
            </p>

            <p>
                <strong>Time:</strong>
                ${startDate ? escapeHTML(formatTime(startDate)) : "To be announced"}
            </p>

            <p>
                <strong>Venue:</strong>
                ${escapeHTML(venue)}
            </p>

            ${currentEvent.city && currentEvent.venue
                ? `<p><strong>City:</strong> ${escapeHTML(currentEvent.city)}</p>`
                : ""
            }

        </div>
    `;
}


// --------------------------------------------------
// 9. ATTENDEE INFORMATION
// --------------------------------------------------

function renderAttendeeInformation() {
    if (!isAuthenticated()) {
        elements.attendeeInformation.innerHTML = `
            <div class="attendee-login-notice">
                <p>
                    Please sign in to continue with your booking.
                </p>

                <a
                    href="/login.html?redirect=${encodeURIComponent(
                        window.location.pathname + window.location.search
                    )}"
                    class="btn btn-outline"
                >
                    Sign In
                </a>
            </div>
        `;

        return;
    }

    const user = getCurrentUser() || {};

    const attendeeName =
        user.fullName ||
        user.name ||
        [user.firstName, user.lastName].filter(Boolean).join(" ") ||
        "Registered Attendee";

    const attendeeEmail = user.email || "";

    elements.attendeeInformation.innerHTML = `
        <div class="attendee-confirmation">

            <span class="attendee-confirmation-label">
                Booking Account
            </span>

            <h3>${escapeHTML(attendeeName)}</h3>

            <p>${escapeHTML(attendeeEmail)}</p>

        </div>
    `;
}


// --------------------------------------------------
// 10. UPDATE BOOKING TOTAL
// --------------------------------------------------

function updateBookingTotal() {
    if (!selectedTier) return;

    const price = getTierPrice(selectedTier);
    const total = price * ticketQuantity;

    elements.ticketPrice.textContent =
        price <= 0 ? "Free" : formatCurrency(price);

    elements.summaryQuantity.textContent = ticketQuantity;

    elements.total.textContent =
        total <= 0 ? "Free" : formatCurrency(total);

    elements.quantityInput.value = ticketQuantity;

    elements.decreaseButton.disabled = ticketQuantity <= 1;
    elements.increaseButton.disabled =
        ticketQuantity >= maximumQuantity;

    elements.quantityInput.max = maximumQuantity;

    elements.quantityAvailability.textContent =
        `You can book up to ${maximumQuantity} ticket(s) for this selection.`;

    updateConfirmButton();
}


// --------------------------------------------------
// 11. QUANTITY CONTROLS
// --------------------------------------------------

function initializeQuantityControls() {
    elements.decreaseButton.addEventListener("click", () => {
        if (ticketQuantity > 1) {
            ticketQuantity--;
            updateBookingTotal();
        }
    });

    elements.increaseButton.addEventListener("click", () => {
        if (ticketQuantity < maximumQuantity) {
            ticketQuantity++;
            updateBookingTotal();
        }
    });
}


// --------------------------------------------------
// 12. CONFIRM BUTTON STATE
// --------------------------------------------------

function updateConfirmButton() {
    const authenticated = isAuthenticated();

    elements.confirmButton.disabled =
        !authenticated ||
        !selectedTier ||
        isSubmitting;

    elements.confirmButton.textContent = isSubmitting
        ? "Processing Booking..."
        : "Continue to Confirmation";
}


// --------------------------------------------------
// 13. RENDER BOOKING PAGE
// --------------------------------------------------

function renderBookingDetails() {
    renderSelectedTicket();
    renderEventSummary();
    renderAttendeeInformation();
    updateBookingTotal();

    document.title =
        `Book ${currentEvent.title || "Event"} | EventHub`;
}


// --------------------------------------------------
// 14. CREATE BOOKING
// --------------------------------------------------

async function createBooking() {
    if (isSubmitting) return;

    if (!isAuthenticated()) {
        const redirectUrl =
            window.location.pathname + window.location.search;

        window.location.href =
            `/login.html?redirect=${encodeURIComponent(redirectUrl)}`;

        return;
    }

    if (!selectedTier) {
        showNotification(
            "Please select a ticket before continuing.",
            "warning"
        );
        return;
    }

    isSubmitting = true;

    elements.notice.textContent = "";
    updateConfirmButton();

    try {
        const response = await api.post("/api/bookings", {
            tierId: getTierId(selectedTier),
            quantity: ticketQuantity
        });

        const booking =
            response?.booking ||
            response?.data?.booking ||
            response?.data ||
            response;

        const reference =
            booking.reference ||
            booking.bookingReference ||
            booking.referenceCode;

        if (!reference) {
            console.error("Booking response:", response);

            throw new Error(
                "Your booking was created, but we could not retrieve its reference. Please contact support before trying again."
            );
        }

        window.location.href =
            `/booking-confirmation.html?reference=${encodeURIComponent(reference)}`;

    } catch (error) {
        console.error("Booking creation error:", error);

        elements.notice.textContent =
            error.message || "Unable to create your booking.";

        showNotification(
            error.message || "Booking failed. Please try again.",
            "error"
        );

    } finally {
        isSubmitting = false;
        updateConfirmButton();
    }
}


// --------------------------------------------------
// 15. INITIALIZE BOOKING PAGE
// --------------------------------------------------

function initializeBookingPage() {
    if (!elements.content) return;

    initializeQuantityControls();

    elements.confirmButton.addEventListener(
        "click",
        createBooking
    );

    loadBookingDetails();
}


if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeBookingPage,
        { once: true }
    );
} else {
    initializeBookingPage();
}
