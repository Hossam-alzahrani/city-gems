
const API_KEY = import.meta.env.VITE_OPENTRIPMAP_API_KEY;

const BASE_URL = "https://api.opentripmap.com/0.1/en/places";

// Reusable function for sending API requests
async function apiRequest(endpoint, params = {}) {
    if (!API_KEY) {
        throw new Error("OpenTripMap API key is missing.");
    }

    const url = new URL(`${BASE_URL}/${endpoint}`);

    url.searchParams.set("apikey", API_KEY);

    Object.entries(params).forEach(([key, value]) => {
        url.searchParams.set(key, value);
    });

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
    }

    return await response.json();
}

// 1. City name → Coordinates
export async function getCityCoordinates(cityName) {
    return await apiRequest("geoname", {
        name: cityName,
    });
}

// 2. Coordinates → List of places
export async function getPlacesByCoordinates(
    lat,
    lon,
    radius = 1000
) {
    return await apiRequest("radius", {
        radius,
        lat,
        lon,
        limit: 20,
        rate: 1,
        format: "json",
    });
}

// 3. Place ID → Place details
export async function getPlaceDetails(xid) {
    return await apiRequest(`xid/${encodeURIComponent(xid)}`);
}
export async function getWikipediaImage(wikipediaUrl) {
    if (!wikipediaUrl) return null;

    try {
        const articleTitle = decodeURIComponent(
            wikipediaUrl.split("/wiki/")[1]
        );

        const url = new URL("https://en.wikipedia.org/w/api.php");

        url.searchParams.set("action", "query");
        url.searchParams.set("titles", articleTitle);
        url.searchParams.set("prop", "pageimages");
        url.searchParams.set("format", "json");
        url.searchParams.set("pithumbsize", "800");
        url.searchParams.set("origin", "*");

        const response = await fetch(url);

        if (!response.ok) return null;

        const data = await response.json();
        const pages = Object.values(data.query.pages);

        return pages[0]?.thumbnail?.source || null;

    } catch (error) {
        console.error("Wikipedia image error:", error);
        return null;
    }
}