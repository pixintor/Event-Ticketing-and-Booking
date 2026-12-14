
import api from "../api.js";

import {
    formatCurrency,
    formatDate,
    formatTime,
    escapeHTML,
    getEventImage,
    handleImageFallback,
    showNotification
} from "../utilities.js";

const elements = {
    loading: document.getElementById("eventDetailsLoading"),
    error: document.getElementById("eventDetailsError"),
    errorMessage: document.getElementById("eventDetailsErrorMessage"),
    content: document.getElementById("eventDetailsContent"),

    banner: document.getElementById("eventBanner"),
    status: document.getElementById("eventStatus"),
    title: document.getElementById("eventTitle"),
    shortDescription: document.getElementById("eventShortDescription"),

    date: document.getElementById("eventDate"),
    time: document.getElementById("eventTime"),
    location: document.getElementById("eventLocation"),
    type: document.getElementById("eventType"),

    description: document.getElementById("eventDescription"),
    additionalInformation: document.getElementById("eventAdditionalInformation"),

    ticketTiers: document.getElementById("ticketTiers"),
    selectionMessage: document.getElementById("ticketSelectionMessage"),
    continueButton: document.getElementById("continueToBooking")
};

let currentEvent = null;
let selectedTierId = null;

function getEventIdFromUrl() {
    const params = new URLSearchParams(window.location.search);
    return params.get("id");
}

function getEventStartDate(event) {
    return event.startDate || event.startAt || event.startsAt || event.start_date || null;
}

function getEventEndDate(event) {
    return event.endDate || event.endAt || event.endsAt || event.end_date || null;
}

function getEventBanner(event) {
    return (
        event.bannerUrl ||
        event.bannerImageUrl ||
        event.bannerImage ||
        event.coverImageUrl ||
        event.coverImage ||
        event.imageUrl ||
        event.image ||
        ""
    );
}

function getEventLocation(event) {
    const venue = event.venue || event.location || "";
    const city = event.city || "";

    if (venue && city && !venue.toLowerCase().includes(city.toLowerCase())) {
        return `${venue}, ${city}`;
    }

    return venue || city || "Location to be announced";
}

function getEventType(event) {
    const type = event.eventType || event.type || "physical";

    return {
        physical: "In-person Event",
        virtual: "Virtual Event",
        hybrid: "Hybrid Event"
    }[String(type).toLowerCase()] || "Event";
}

function getTicketTiers(event) {
    return event.ticketTiers || event.tiers || [];
}

function getTierId(tier) {
    return tier.id || tier.tierId || "";
}

function getTierPrice(tier) {
    const price = tier.priceCents ?? tier.price ?? 0;
    return Number(price);
}

function getTierAvailability(tier) {
    if (tier.seatsLeft !== undefined) {
        return Number(tier.seatsLeft);
    }

    if (tier.availableQuantity !== undefined) {
        return Number(tier.availableQuantity);
    }

    if (tier.capacity !== undefined) {
        return Math.max(
            0,
            Number(tier.capacity) - Number(tier.sold || 0)
        );
    }

    return null;
}

function showError(message) {
    elements.loading.hidden = true;
    elements.content.hidden = true;
    elements.error.hidden = false;

    elements.errorMessage.textContent = message;
}

function renderEvent(event) {
    currentEvent = event;

    const startDate = getEventStartDate(event);
    const endDate = getEventEndDate(event);

    elements.title.textContent = event.title || "Untitled Event";

    elements.shortDescription.textContent =
        event.shortDescription || "";

    elements.date.textContent = startDate
        ? formatDate(startDate)
        : "Date to be announced";

    elements.time.textContent = startDate
        ? formatTime(startDate)
        : "Time to be announced";

    if (endDate) {
        elements.time.textContent += ` – ${formatTime(endDate)}`;
    }

    elements.location.textContent = getEventLocation(event);
    elements.type.textContent = getEventType(event);

    elements.description.textContent =
        event.description || "More information about this event will be available soon.";

    const status = String(event.status || "published").toLowerCase();

    elements.status.textContent =
        status.charAt(0).toUpperCase() + status.slice(1);

    elements.status.className = `event-status status-${status}`;

    const banner = getEventBanner(event);

    elements.banner.src = banner || getEventImage(event);
    elements.banner.alt = `${event.title || "Event"} banner`;
    elements.banner.onerror = () => handleImageFallback(elements.banner);

    renderTicketTiers(getTicketTiers(event));

    document.title = `${event.title || "Event Details"} | EventHub`;

    elements.loading.hidden = true;
    elements.error.hidden = true;
    elements.content.hidden = false;
}

function renderTicketTiers(tiers) {
    selectedTierId = null;
    elements.continueButton.disabled = true;
    elements.selectionMessage.textContent = "";

    if (!tiers.length) {
        elements.ticketTiers.innerHTML = `
            <div class="ticket-empty-state">
                <p>Ticket options are not available yet.</p>
            </div>
        `;
        return;
    }

    elements.ticketTiers.innerHTML = tiers.map((tier, index) => {
        const tierId = getTierId(tier);
        const price = getTierPrice(tier);
        const availability = getTierAvailability(tier);
        const soldOut = availability !== null && availability <= 0;

        return `
            <label class="ticket-tier-option ${soldOut ? "sold-out" : ""}">
                <input
                    type="radio"
                    name="ticketTier"
                    value="${escapeHTML(tierId)}"
                    ${soldOut || !tierId ? "disabled" : ""}
                >

                <span class="ticket-tier-details">
                    <strong>${escapeHTML(tier.name || tier.title || `Ticket ${index + 1}`)}</strong>

                    <span class="ticket-tier-description">
                        ${escapeHTML(tier.description || "")}
                    </span>

                    <span class="ticket-tier-availability">
                        ${
                            soldOut
                                ? "Sold out"
                                : availability !== null
                                    ? `${availability} available`
                                    : "Availability subject to confirmation"
                        }
                    </span>
                </span>

                <strong class="ticket-tier-price">
                    ${price <= 0 ? "Free" : formatCurrency(price)}
                </strong>
            </label>
        `;
    }).join("");

    elements.ticketTiers
        .querySelectorAll('input[name="ticketTier"]')
        .forEach(input => {
            input.addEventListener("change", () => {
                selectedTierId = input.value;
                elements.continueButton.disabled = false;
                elements.selectionMessage.textContent =
                    "Ticket selected. Continue to booking.";
            });
        });
}

function handleContinueToBooking() {
    if (!selectedTierId || !currentEvent) {
        showNotification("Please select a ticket first.", "warning");
        return;
    }

    const params = new URLSearchParams({
        eventId: currentEvent.id || currentEvent.eventId,
        tierId: selectedTierId
    });

    window.location.href = `/booking.html?${params.toString()}`;
}

async function loadEventDetails() {
    const eventId = getEventIdFromUrl();

    if (!eventId) {
        showError("No event was selected. Please return to Explore Events and choose an event.");
        return;
    }

    try {
        const response = await api.get(
            `/api/events/${encodeURIComponent(eventId)}`
        );

        const event = response.event || response.data?.event || response.data || response;

        if (!event || !(event.id || event.eventId)) {
            throw new Error("The event could not be found.");
        }

        renderEvent(event);

    } catch (error) {
        console.error("Event details error:", error);

        showError(
            error.message || "We could not load this event. Please try again."
        );
    }
}

elements.continueButton.addEventListener(
    "click",
    handleContinueToBooking
);

loadEventDetails();
