
/**
 * =========================================================
 * EVENTHUB
 * Booking Confirmation Page
 * =========================================================
 */

import api from "../api.js";

import {
    requireAuthentication
} from "../session.js";

import {
    formatCurrency,
    formatDate,
    formatTime,
    formatDateTime
} from "../utilities.js";


/**
 * DOM ELEMENTS
 */

const elements = {
    loading: document.getElementById("bookingConfirmationLoading"),
    error: document.getElementById("bookingConfirmationError"),
    errorMessage: document.getElementById("bookingConfirmationErrorMessage"),
    content: document.getElementById("bookingConfirmationContent"),

    bookingStatus: document.getElementById("bookingStatus"),
    bookingReference: document.getElementById("bookingReference"),

    eventTitle: document.getElementById("confirmationEventTitle"),
    eventDate: document.getElementById("confirmationEventDate"),
    eventTime: document.getElementById("confirmationEventTime"),
    eventLocation: document.getElementById("confirmationEventLocation"),

    ticketName: document.getElementById("confirmationTicketName"),
    quantity: document.getElementById("confirmationQuantity"),

    paymentStatus: document.getElementById("confirmationPaymentStatus"),
    total: document.getElementById("confirmationTotal"),
    createdAt: document.getElementById("confirmationCreatedAt"),

    notice: document.getElementById("confirmationNotice")
};


/**
 * GET BOOKING REFERENCE FROM URL
 */

const urlParams = new URLSearchParams(window.location.search);

const bookingReference = urlParams.get("reference");


/**
 * RESPONSE HELPERS
 */

function extractBooking(response) {
    return (
        response?.booking ||
        response?.data?.booking ||
        response?.data ||
        response
    );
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
    return event?.ticketTiers || event?.tiers || [];
}


function getEventStartDate(event) {
    return (
        event?.startDate ||
        event?.startAt ||
        event?.startsAt ||
        event?.start_date ||
        null
    );
}


function getEventLocation(event) {
    const venue =
        event?.venue ||
        event?.location ||
        event?.venueName ||
        "";

    const city = event?.city || "";

    if (venue && city && venue !== city) {
        return `${venue}, ${city}`;
    }

    return venue || city || "Location to be announced";
}


function formatStatus(status) {
    if (!status) {
        return "Unknown";
    }

    return status
        .replace(/[_-]/g, " ")
        .replace(/\b\w/g, character => character.toUpperCase());
}


/**
 * SHOW PAGE STATES
 */

function showLoading() {
    elements.loading.hidden = false;
    elements.error.hidden = true;
    elements.content.hidden = true;
}


function showError(message) {
    elements.loading.hidden = true;
    elements.content.hidden = true;
    elements.error.hidden = false;

    elements.errorMessage.textContent = message;
}


/**
 * FIND SELECTED TICKET
 */

function findTicketTier(event, tierId) {
    const tiers = getTicketTiers(event);

    return tiers.find(tier =>
        String(tier.id || tier.tierId) === String(tierId)
    );
}


/**
 * RENDER BOOKING DETAILS
 */

function renderBooking(booking, event, ticketTier) {
    const status = String(booking.status || "unknown").toLowerCase();

    const eventStartDate = getEventStartDate(event);

    const eventDate = eventStartDate
        ? formatDate(eventStartDate)
        : "Date to be announced";

    const eventTime = eventStartDate
        ? formatTime(eventStartDate)
        : "Time to be announced";

    const ticketName =
        ticketTier?.name ||
        ticketTier?.title ||
        ticketTier?.label ||
        "Event Ticket";

    const bookingDate = booking.createdAt
        ? formatDateTime(booking.createdAt)
        : "Not available";

    const totalAmount = booking.amountCents ?? 0;

    const isPaid = status === "paid";

    // Booking status
    elements.bookingStatus.textContent = isPaid
        ? "Booking Confirmed"
        : formatStatus(status);

    elements.bookingStatus.className =
        `confirmation-status ${isPaid ? "status-paid" : "status-pending"}`;

    // Booking reference
    elements.bookingReference.textContent =
        booking.reference || bookingReference;

    // Event information
    elements.eventTitle.textContent =
        event?.title || "Event Details Unavailable";

    elements.eventDate.textContent = eventDate;
    elements.eventTime.textContent = eventTime;
    elements.eventLocation.textContent = getEventLocation(event);

    // Ticket information
    elements.ticketName.textContent = ticketName;
    elements.quantity.textContent = booking.quantity ?? 0;

    // Payment information
    elements.paymentStatus.textContent = formatStatus(status);

    elements.paymentStatus.className = isPaid
        ? "status-paid"
        : "status-pending";

    elements.total.textContent = formatCurrency(totalAmount);

    elements.createdAt.textContent = bookingDate;

    // Confirmation notice
    if (isPaid) {
        elements.notice.textContent =
            "Your payment was successful. Keep your booking reference safe. " +
            "You may need it when accessing your ticket.";
    } else {
        elements.notice.textContent =
            "Your booking has been created, but payment is not yet confirmed. " +
            "Please check your booking status before attending the event.";
    }

    elements.loading.hidden = true;
    elements.error.hidden = true;
    elements.content.hidden = false;
}


/**
 * LOAD BOOKING CONFIRMATION
 */

async function loadBookingConfirmation() {
    showLoading();

    try {
        if (!bookingReference) {
            throw new Error(
                "No booking reference was provided. Please check your booking link."
            );
        }

        // Retrieve booking using the authenticated session.
        const bookingResponse = await api.get(
            `/api/bookings/${encodeURIComponent(bookingReference)}`
        );

        const booking = extractBooking(bookingResponse);

        if (!booking?.eventId) {
            throw new Error(
                "The booking details could not be retrieved."
            );
        }

        // Retrieve associated event.
        const eventResponse = await api.get(
            `/api/events/${encodeURIComponent(booking.eventId)}`
        );

        const event = extractEvent(eventResponse);

        if (!event?.id && !event?.title) {
            throw new Error(
                "We found your booking, but could not retrieve its event details."
            );
        }

        // Find the selected ticket tier.
        const ticketTier = findTicketTier(event, booking.tierId);

        // Display confirmation.
        renderBooking(booking, event, ticketTier);

    } catch (error) {
        console.error("Booking confirmation error:", error);

        showError(
            error.message ||
            "Something went wrong while retrieving your booking."
        );
    }
}


/**
 * INITIALIZE PAGE
 */

document.addEventListener("DOMContentLoaded", () => {

    // Restore and verify the attendee session.
    // If unauthenticated, redirect to login and preserve
    // the current booking confirmation URL.
    if (!requireAuthentication()) {
        return;
    }

    loadBookingConfirmation();
});
