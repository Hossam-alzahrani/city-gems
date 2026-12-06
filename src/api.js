
import {
    enrichPlace,
    getWikipediaInfo
} from "./wikimedia";

export { normalizeImageUrl } from "./wikimedia";

const API_KEY = import.meta.env.VITE_OPENTRIPMAP_API_KEY;

const BASE_URL =
    "https://api.opentripmap.com/0.1/en/places";

// Reusable OpenTripMap API request
async function apiRequest(endpoint, params = {}) {
    if (!API_KEY) {
        throw new Error(
            "OpenTripMap API key is missing."
        );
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
        name: cityName
    });
}

// 2. Coordinates → List of attractions
export async function getPlacesByCoordinates(
    lat,
    lon,
    radius = 5000,
    limit = 20,
    category = ""
) {
    const params = {
        radius,
        lat,
        lon,
        limit,
        rate: 1,
        format: "json"
    };

    if (category) {
        params.kinds = category;
    }

    return await apiRequest("radius", params);
}

// 3. Place ID → Original place details
export async function getPlaceDetails(xid) {
    return await apiRequest(
        `xid/${encodeURIComponent(xid)}`
    );
}

// Preserve compatibility with our previous image function
export async function getWikipediaImage(wikipediaUrl) {
    const info = await getWikipediaInfo(wikipediaUrl);

    return info?.imageUrl || null;
}

// 4. Enhance existing place details
export async function getEnhancedPlaceDetails(place) {
    return await enrichPlace(place);
}
