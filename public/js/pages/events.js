
/**
 * EVENTHUB — EXPLORE EVENTS PAGE
 *
 * Loads published events from the backend and provides:
 * - Keyword search
 * - City filtering
 * - Event type filtering
 * - Quick event type filters
 * - Sorting by date and title
 * - Event cover images
 * - Loading, empty and error states
 */

import api from "../api.js";

import {
    formatCurrency,
    formatDate,
    truncateText,
    escapeHTML,
    getEventImage,
    handleImageFallback,
    showLoading,
    showNotification
} from "../utilities.js";


// --------------------------------------------------
// 1. PAGE STATE
// --------------------------------------------------

let allEvents = [];

let currentSearch = "";
let currentCity = "";
let currentType = "all";
let currentSort = "date-asc";

let searchTimeout = null;


// --------------------------------------------------
// 2. DOM ELEMENTS
// --------------------------------------------------

const eventsGrid = document.getElementById("eventsGrid");
const eventsLoading = document.getElementById("eventsLoading");
const eventsEmpty = document.getElementById("eventsEmpty");

const searchForm = document.getElementById("eventSearchForm");
const searchInput = document.getElementById("eventSearch");
const cityInput = document.getElementById("eventCity");

const typeSelect = document.getElementById("eventType");
const sortSelect = document.getElementById("eventSort");

const clearFiltersButton = document.getElementById(
    "clearEventFilters"
);

const emptyClearButton = document.getElementById(
    "emptyClearFilters"
);

const filterButtons = document.querySelectorAll(
    "[data-filter]"
);

const eventsError = document.getElementById("eventsError");
const retryButton = document.getElementById("retryEvents");

const eventsCount = document.getElementById("eventsCount");


// --------------------------------------------------
// 3. NORMALIZE API RESPONSE
// --------------------------------------------------

function extractEvents(response) {
    if (Array.isArray(response)) {
        return response;
    }

    if (Array.isArray(response?.events)) {
        return response.events;
    }

    if (Array.isArray(response?.data?.events)) {
        return response.data.events;
    }

    if (Array.isArray(response?.data)) {
        return response.data;
    }

    return [];
}


// --------------------------------------------------
// 4. EVENT DATA HELPERS
// --------------------------------------------------

function getEventId(event) {
    return event.id || event.eventId || "";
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


function getEventStartDate(event) {
    return (
        event.startDate ||
        event.startAt ||
        event.startsAt ||
        event.start_date ||
        null
    );
}


function getEventPrice(event) {
    const directPrice =
        event.minPriceCents ??
        event.startingPriceCents ??
        event.priceCents ??
        event.price;

    if (directPrice !== undefined && directPrice !== null) {
        return Number(directPrice) || 0;
    }

    const tiers = event.ticketTiers || event.tiers || [];

    if (tiers.length > 0) {
        const prices = tiers
            .map(tier => Number(tier.priceCents ?? tier.price ?? 0))
            .filter(Number.isFinite);

        if (prices.length > 0) {
            return Math.min(...prices);
        }
    }

    return 0;
}


function getAvailableQuantity(event) {
    if (event.seatsLeft !== undefined) {
        return Number(event.seatsLeft);
    }

    if (event.availableQuantity !== undefined) {
        return Number(event.availableQuantity);
    }

    if (
        event.capacity !== undefined &&
        event.sold !== undefined
    ) {
        return Number(event.capacity) - Number(event.sold);
    }

    return null;
}


function isEventAvailable(event) {
    if (String(event.status || "").toLowerCase() === "sold_out") {
        return false;
    }

    const available = getAvailableQuantity(event);

    if (available !== null && Number.isFinite(available)) {
        return available > 0;
    }

    return true;
}


function getEventLocation(event) {
    const venue = event.venue || event.location || "";
    const city = event.city || "";

    if (venue && city) {
        return `${venue}, ${city}`;
    }

    return venue || city || "Location to be announced";
}


function isFreeEvent(event) {
    return Boolean(event.isFree) || getEventPrice(event) === 0;
}


function getEventType(event) {
    return String(event.eventType || "other").toLowerCase();
}


// --------------------------------------------------
// 5. EVENT CARD TEMPLATE
// --------------------------------------------------

function createEventCard(event) {
    const eventId = getEventId(event);

    const title = escapeHTML(
        event.title || "Untitled Event"
    );

    const description = escapeHTML(
        truncateText(
            event.shortDescription ||
            event.description ||
            "More information about this event will be available soon.",
            110
        )
    );

    const image = escapeHTML(
        getEventImage(getEventBanner(event))
    );

    const startDate = getEventStartDate(event);

    const formattedDate = startDate
        ? escapeHTML(formatDate(startDate))
        : "Date to be announced";

    const location = escapeHTML(
        getEventLocation(event)
    );

    const price = isFreeEvent(event)
        ? "Free"
        : `From ${formatCurrency(getEventPrice(event))}`;

    const available = isEventAvailable(event);

    const availabilityLabel = available
        ? "Tickets available"
        : "Sold out";

    const availabilityClass = available
        ? "available"
        : "sold-out";

    const eventUrl = eventId
        ? `/event-details.html?id=${encodeURIComponent(eventId)}`
        : "#";

    return `
        <article class="event-card">

            <a
                href="${eventUrl}"
                class="event-card-image-link"
                aria-label="View ${title}"
            >
                <img
                    src="${image}"
                    alt="${title} event cover"
                    class="event-card-image"
                    loading="lazy"
                >

                <span class="event-image-label">
                    ${escapeHTML(event.eventType || "Event")}
                </span>
            </a>

            <div class="event-card-content">

                <div class="event-card-date">
                    ${formattedDate}
                </div>

                <h3 class="event-card-title">
                    <a href="${eventUrl}">
                        ${title}
                    </a>
                </h3>

                <p class="event-card-description">
                    ${description}
                </p>

                <div class="event-card-location">
                    <span aria-hidden="true">📍</span>
                    <span>${location}</span>
                </div>

                <div class="event-card-footer">

                    <div class="event-card-price">
                        ${escapeHTML(price)}
                    </div>

                    <span class="event-availability ${availabilityClass}">
                        ${availabilityLabel}
                    </span>

                </div>

                <a
                    href="${eventUrl}"
                    class="btn btn-primary event-card-button"
                >
                    View Event
                </a>

            </div>

        </article>
    `;
}


// --------------------------------------------------
// 6. UPDATE EVENT COUNT
// --------------------------------------------------

function updateEventCount(count) {
    if (!eventsCount) return;

    eventsCount.textContent =
        `${count} ${count === 1 ? "event" : "events"} found`;
}


// --------------------------------------------------
// 7. RENDER EVENTS
// --------------------------------------------------

function renderEvents(events) {
    if (!eventsGrid) return;

    if (eventsLoading) {
        eventsLoading.hidden = true;
    }

    if (eventsError) {
        eventsError.hidden = true;
    }

    updateEventCount(events.length);

    if (events.length === 0) {
        eventsGrid.innerHTML = "";

        if (eventsEmpty) {
            eventsEmpty.hidden = false;
        }

        return;
    }

    if (eventsEmpty) {
        eventsEmpty.hidden = true;
    }

    eventsGrid.innerHTML = events
        .map(createEventCard)
        .join("");

    handleImageFallback(
        eventsGrid.querySelectorAll(".event-card-image")
    );
}


// --------------------------------------------------
// 8. SEARCH, FILTER AND SORT
// --------------------------------------------------

function getFilteredEvents() {
    let filteredEvents = [...allEvents];

    // Keyword search.
    if (currentSearch) {
        const keyword = currentSearch.toLowerCase();

        filteredEvents = filteredEvents.filter(event => {
            const searchableText = [
                event.title,
                event.description,
                event.shortDescription,
                event.city,
                event.venue,
                event.category
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            return searchableText.includes(keyword);
        });
    }

    // City filtering.
    if (currentCity) {
        const city = currentCity.toLowerCase();

        filteredEvents = filteredEvents.filter(event =>
            String(event.city || "")
                .toLowerCase()
                .includes(city)
        );
    }

    // Event type filtering.
    if (currentType !== "all") {
        filteredEvents = filteredEvents.filter(event =>
            getEventType(event) === currentType
        );
    }

    // Sorting.
    switch (currentSort) {
        case "date-desc":
            filteredEvents.sort((a, b) =>
                new Date(getEventStartDate(b) || 0) -
                new Date(getEventStartDate(a) || 0)
            );
            break;

        case "title-asc":
            filteredEvents.sort((a, b) =>
                String(a.title || "").localeCompare(
                    String(b.title || "")
                )
            );
            break;

        case "title-desc":
            filteredEvents.sort((a, b) =>
                String(b.title || "").localeCompare(
                    String(a.title || "")
                )
            );
            break;

        case "date-asc":
        default:
            filteredEvents.sort((a, b) =>
                new Date(getEventStartDate(a) || 0) -
                new Date(getEventStartDate(b) || 0)
            );
            break;
    }

    return filteredEvents;
}


function applyFilters() {
    const filteredEvents = getFilteredEvents();

    renderEvents(filteredEvents);
}


// --------------------------------------------------
// 9. LOAD EVENTS FROM BACKEND
// --------------------------------------------------

async function loadEvents() {
    if (!eventsGrid) return;

    if (eventsLoading) {
        eventsLoading.hidden = false;
        showLoading(eventsLoading, "Discovering events...");
    }

    if (eventsEmpty) {
        eventsEmpty.hidden = true;
    }

    if (eventsError) {
        eventsError.hidden = true;
    }

    eventsGrid.innerHTML = "";

    try {
        const response = await api.get("/api/events");

        allEvents = extractEvents(response);

        // Only show published events on the public page.
        allEvents = allEvents.filter(event =>
            !event.status ||
            String(event.status).toLowerCase() === "published"
        );

        applyFilters();

    } catch (error) {
        console.error("Unable to load events:", error);

        if (eventsLoading) {
            eventsLoading.hidden = true;
        }

        if (eventsEmpty) {
            eventsEmpty.hidden = true;
        }

        updateEventCount(0);

        if (eventsError) {
            eventsError.hidden = false;
        } else {
            eventsGrid.innerHTML = `
                <div class="event-load-error">
                    <h3>Unable to load events</h3>
                    <p>
                        We couldn't retrieve events at the moment.
                        Please check your connection and try again.
                    </p>
                    <button
                        type="button"
                        class="btn btn-primary"
                        id="retryLoadEvents"
                    >
                        Try Again
                    </button>
                </div>
            `;

            document
                .getElementById("retryLoadEvents")
                ?.addEventListener("click", loadEvents);
        }

        showNotification(
            error.message || "Unable to load events.",
            "error"
        );
    }
}


// --------------------------------------------------
// 10. SEARCH FORM
// --------------------------------------------------

function initializeSearch() {
    if (!searchForm) return;

    searchForm.addEventListener("submit", event => {
        event.preventDefault();

        currentSearch = searchInput?.value.trim() || "";
        currentCity = cityInput?.value.trim() || "";

        applyFilters();
    });

    // Debounced keyword search.
    searchInput?.addEventListener("input", () => {
        clearTimeout(searchTimeout);

        searchTimeout = setTimeout(() => {
            currentSearch = searchInput.value.trim();
            applyFilters();
        }, 400);
    });

    // Debounced city search.
    cityInput?.addEventListener("input", () => {
        clearTimeout(searchTimeout);

        searchTimeout = setTimeout(() => {
            currentCity = cityInput.value.trim();
            applyFilters();
        }, 400);
    });
}


// --------------------------------------------------
// 11. EVENT TYPE FILTER
// --------------------------------------------------

function initializeTypeFilter() {
    typeSelect?.addEventListener("change", () => {
        currentType = typeSelect.value || "all";

        updateQuickFilterButtons();

        applyFilters();
    });
}


function updateQuickFilterButtons() {
    filterButtons.forEach(button => {
        const isActive =
            button.dataset.filter === currentType;

        button.classList.toggle("active", isActive);

        button.setAttribute(
            "aria-pressed",
            String(isActive)
        );
    });
}


function initializeQuickFilters() {
    filterButtons.forEach(button => {
        button.addEventListener("click", () => {
            currentType = button.dataset.filter || "all";

            if (typeSelect) {
                typeSelect.value = currentType;
            }

            updateQuickFilterButtons();

            applyFilters();
        });
    });
}


// --------------------------------------------------
// 12. SORTING
// --------------------------------------------------

function initializeSorting() {
    sortSelect?.addEventListener("change", () => {
        currentSort = sortSelect.value || "date-asc";

        applyFilters();
    });
}


// --------------------------------------------------
// 13. CLEAR FILTERS
// --------------------------------------------------

function clearFilters() {
    currentSearch = "";
    currentCity = "";
    currentType = "all";
    currentSort = "date-asc";

    if (searchInput) {
        searchInput.value = "";
    }

    if (cityInput) {
        cityInput.value = "";
    }

    if (typeSelect) {
        typeSelect.value = "all";
    }

    if (sortSelect) {
        sortSelect.value = "date-asc";
    }

    updateQuickFilterButtons();

    applyFilters();
}


function initializeClearFilters() {
    clearFiltersButton?.addEventListener("click", clearFilters);

    emptyClearButton?.addEventListener("click", clearFilters);
}


// --------------------------------------------------
// 14. RETRY BUTTON
// --------------------------------------------------

function initializeRetryButton() {
    retryButton?.addEventListener("click", loadEvents);
}


// --------------------------------------------------
// 15. INITIALIZE EXPLORE EVENTS PAGE
// --------------------------------------------------

function initializeEventsPage() {
    if (!eventsGrid) return;

    initializeSearch();
    initializeTypeFilter();
    initializeQuickFilters();
    initializeSorting();
    initializeClearFilters();
    initializeRetryButton();

    loadEvents();
}


if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeEventsPage,
        { once: true }
    );
} else {
    initializeEventsPage();
}
