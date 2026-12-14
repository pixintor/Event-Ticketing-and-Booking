
/**
 * EVENTHUB HOMEPAGE
 *
 * Loads published events from the backend and provides:
 * - Event listing
 * - Keyword search
 * - City filtering
 * - Availability filtering
 * - Sorting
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
// 1. HOMEPAGE STATE
// --------------------------------------------------

let allEvents = [];
let currentFilter = "all";
let currentSearch = "";
let currentCity = "";
let currentSort = "date";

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

const sortSelect = document.getElementById("eventSort");
const clearFiltersButton = document.getElementById(
    "clearEventFilters"
);

const filterButtons = document.querySelectorAll(
    "[data-filter]"
);


// --------------------------------------------------
// 3. NORMALIZE API RESPONSE
// --------------------------------------------------

/**
 * Supports common API response structures:
 *
 * { events: [...] }
 * { data: { events: [...] } }
 * { data: [...] }
 * [...]
 */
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

/**
 * Get the event's unique identifier.
 */
function getEventId(event) {
    return event.id || event.eventId || "";
}

/**
 * Get the event's cover image.
 *
 * The backend may expose the image under different
 * property names depending on its implementation.
 */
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

/**
 * Get the event start date.
 */
function getEventStartDate(event) {
    return (
        event.startDate ||
        event.startAt ||
        event.startsAt ||
        event.start_date ||
        null
    );
}

/**
 * Get the event price in kobo.
 */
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

/**
 * Get available ticket quantity.
 */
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

/**
 * Determine whether tickets are available.
 */
function isEventAvailable(event) {
    if (event.status === "sold_out") {
        return false;
    }

    const available = getAvailableQuantity(event);

    if (available !== null && Number.isFinite(available)) {
        return available > 0;
    }

    // If the API does not provide inventory information,
    // do not incorrectly mark the event as sold out.
    return true;
}

/**
 * Get a readable event location.
 */
function getEventLocation(event) {
    const venue = event.venue || event.location || "";
    const city = event.city || "";

    if (venue && city) {
        return `${venue}, ${city}`;
    }

    return venue || city || "Location to be announced";
}

/**
 * Determine whether an event is free.
 */
function isFreeEvent(event) {
    return Boolean(event.isFree) || getEventPrice(event) === 0;
}


// --------------------------------------------------
// 5. EVENT CARD TEMPLATE
// --------------------------------------------------

/**
 * Generate the HTML for an event card.
 */
function createEventCard(event) {
    const eventId = getEventId(event);

    const title = escapeHTML(
        event.title || "Untitled Event"
    );

    const description = escapeHTML(
        truncateText(
            event.shortDescription ||
            event.description,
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
// 6. RENDER EVENTS
// --------------------------------------------------

function renderEvents(events) {
    if (!eventsGrid) return;

    if (eventsLoading) {
        eventsLoading.hidden = true;
    }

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

    // Attach fallback handling to every event image.
    handleImageFallback(
        eventsGrid.querySelectorAll(".event-card-image")
    );
}


// --------------------------------------------------
// 7. SEARCH, FILTER AND SORT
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

    // Availability filtering.
    if (currentFilter === "available") {
        filteredEvents = filteredEvents.filter(
            isEventAvailable
        );
    }

    // Sorting.
    if (currentSort === "date") {
        filteredEvents.sort((a, b) => {
            const dateA = new Date(
                getEventStartDate(a) || 0
            ).getTime();

            const dateB = new Date(
                getEventStartDate(b) || 0
            ).getTime();

            return dateA - dateB;
        });
    }

    if (currentSort === "price") {
        filteredEvents.sort((a, b) =>
            getEventPrice(a) - getEventPrice(b)
        );
    }

    if (currentSort === "availability") {
        filteredEvents.sort((a, b) =>
            (getAvailableQuantity(b) ?? 0) -
            (getAvailableQuantity(a) ?? 0)
        );
    }

    return filteredEvents;
}

/**
 * Apply the current search, filter and sorting settings.
 */
function applyFilters() {
    const filteredEvents = getFilteredEvents();

    renderEvents(filteredEvents);
}


// --------------------------------------------------
// 8. LOAD EVENTS FROM BACKEND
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

    eventsGrid.innerHTML = "";

    try {
        const response = await api.get("/api/events");

        allEvents = extractEvents(response);

        // Only show published events on the public homepage.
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

        showNotification(
            error.message || "Unable to load events.",
            "error"
        );
    }
}


// --------------------------------------------------
// 9. SEARCH FORM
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
            currentCity = cityInput?.value.trim() || "";

            applyFilters();
        }, 400);
    });

    cityInput?.addEventListener("input", () => {
        clearTimeout(searchTimeout);

        searchTimeout = setTimeout(() => {
            currentSearch = searchInput?.value.trim() || "";
            currentCity = cityInput.value.trim();

            applyFilters();
        }, 400);
    });
}


// --------------------------------------------------
// 10. AVAILABILITY FILTER BUTTONS
// --------------------------------------------------

function initializeFilterButtons() {
    filterButtons.forEach(button => {
        button.addEventListener("click", () => {
            currentFilter = button.dataset.filter || "all";

            filterButtons.forEach(filterButton => {
                const isActive =
                    filterButton === button;

                filterButton.classList.toggle(
                    "active",
                    isActive
                );

                filterButton.setAttribute(
                    "aria-pressed",
                    String(isActive)
                );
            });

            applyFilters();
        });
    });
}


// --------------------------------------------------
// 11. SORTING
// --------------------------------------------------

function initializeSorting() {
    if (!sortSelect) return;

    sortSelect.addEventListener("change", () => {
        currentSort = sortSelect.value || "date";

        applyFilters();
    });
}


// --------------------------------------------------
// 12. CLEAR FILTERS
// --------------------------------------------------

function initializeClearFilters() {
    if (!clearFiltersButton) return;

    clearFiltersButton.addEventListener("click", () => {
        currentSearch = "";
        currentCity = "";
        currentFilter = "all";
        currentSort = "date";

        if (searchInput) {
            searchInput.value = "";
        }

        if (cityInput) {
            cityInput.value = "";
        }

        if (sortSelect) {
            sortSelect.value = "date";
        }

        filterButtons.forEach(button => {
            const isActive =
                button.dataset.filter === "all";

            button.classList.toggle("active", isActive);

            button.setAttribute(
                "aria-pressed",
                String(isActive)
            );
        });

        applyFilters();
    });
}


// --------------------------------------------------
// 13. INITIALIZE HOMEPAGE
// --------------------------------------------------

function initializeHomepage() {
    if (!eventsGrid) return;

    initializeSearch();
    initializeFilterButtons();
    initializeSorting();
    initializeClearFilters();

    loadEvents();
}

// Initialize after the page has loaded.
if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeHomepage,
        { once: true }
    );
} else {
    initializeHomepage();
}
