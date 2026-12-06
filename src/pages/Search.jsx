
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
    getCityCoordinates,
    getPlacesByCoordinates,
} from "../api";
import "./Search.css";

function Search() {
    const location = useLocation();

    // Restore previous search information
    const [cityName, setCityName] = useState(
        location.state?.cityName || ""
    );

    const [city, setCity] = useState(
        location.state?.city || null
    );

    const [places, setPlaces] = useState(
        location.state?.places || []
    );

    // Search filters
    const [radius, setRadius] = useState(
        location.state?.radius ?? 5000
    );

    const [limit, setLimit] = useState(
        location.state?.limit ?? 20
    );

    const [category, setCategory] = useState(
        location.state?.category || ""
    );

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Convert API category names into readable text
    function formatCategories(kinds) {
        if (!kinds) return "Attraction";

        return kinds
            .split(",")
            .filter((kind) => kind !== "interesting_places")
            .slice(0, 3)
            .map((kind) =>
                kind
                    .replaceAll("_", " ")
                    .replace(/\b\w/g, (letter) =>
                        letter.toUpperCase()
                    )
            )
            .join(" • ") || "Attraction";
    }

    async function handleSearch(event) {
        event.preventDefault();

        if (!cityName.trim()) {
            setError("Please enter a city name.");
            return;
        }

        setLoading(true);
        setError("");
        setCity(null);
        setPlaces([]);

        try {
            // Step 1: Find the city's coordinates
            const cityData = await getCityCoordinates(
                cityName.trim()
            );

            if (
                !cityData ||
                !Number.isFinite(Number(cityData.lat)) ||
                !Number.isFinite(Number(cityData.lon)) ||
                cityData.lat == null ||
                cityData.lon == null
            ) {
                throw new Error(
                    "City not found. Try another city."
                );
            }

            setCity(cityData);

            // Step 2: Find attractions using selected filters
            const placesData = await getPlacesByCoordinates(
                cityData.lat,
                cityData.lon,
                radius,
                limit,
                category
            );

            // Step 3: Remove unnamed attractions
            const namedPlaces = Array.isArray(placesData)
                ? placesData.filter(
                    (place) =>
                        typeof place.name === "string" &&
                        place.name.trim() !== ""
                )
                : [];

            setPlaces(namedPlaces);

            if (namedPlaces.length === 0) {
                setError(
                    "No named attractions found. Try changing your search filters."
                );
            }

        } catch (err) {
            setError(
                err.message || "Something went wrong."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="search-page">
            <h1>Explore Cities</h1>

            <p className="search-description">
                Discover interesting places and attractions around the world.
            </p>

            <form
                className="search-form"
                onSubmit={handleSearch}
            >
                <div className="search-input-row">
                    <input
                        type="text"
                        value={cityName}
                        onChange={(event) =>
                            setCityName(event.target.value)
                        }
                        placeholder="Enter a city name..."
                        aria-label="City name"
                        disabled={loading}
                    />

                    <button
                        type="submit"
                        disabled={loading}
                    >
                        {loading ? "Searching..." : "Search"}
                    </button>
                </div>

                <div className="search-filters">

                    {/* Search radius */}
                    <div className="filter-group">
                        <label htmlFor="radius">
                            Search Radius
                        </label>

                        <select
                            id="radius"
                            value={radius}
                            onChange={(event) =>
                                setRadius(Number(event.target.value))
                            }
                            disabled={loading}
                        >
                            <option value={1000}>1 km</option>
                            <option value={5000}>5 km</option>
                            <option value={10000}>10 km</option>
                            <option value={20000}>20 km</option>
                            <option value={50000}>50 km</option>
                        </select>
                    </div>

                    {/* Maximum results */}
                    <div className="filter-group">
                        <label htmlFor="limit">
                            Maximum Results
                        </label>

                        <select
                            id="limit"
                            value={limit}
                            onChange={(event) =>
                                setLimit(Number(event.target.value))
                            }
                            disabled={loading}
                        >
                            <option value={10}>10 places</option>
                            <option value={20}>20 places</option>
                            <option value={50}>50 places</option>
                            <option value={100}>100 places</option>
                        </select>
                    </div>

                    {/* Attraction category */}
                    <div className="filter-group">
                        <label htmlFor="category">
                            Category
                        </label>

                        <select
                            id="category"
                            value={category}
                            onChange={(event) =>
                                setCategory(event.target.value)
                            }
                            disabled={loading}
                        >
                            <option value="">
                                All Categories
                            </option>

                            <option value="cultural">
                                Culture
                            </option>

                            <option value="historic">
                                Historical Places
                            </option>

                            <option value="architecture">
                                Architecture
                            </option>

                            <option value="religion">
                                Religious Places
                            </option>

                            <option value="mosques">
                                Mosques
                            </option>

                            <option value="museums">
                                Museums
                            </option>

                            <option value="natural">
                                Nature
                            </option>

                            <option value="gardens_and_parks">
                                Gardens and Parks
                            </option>

                            <option value="amusements">
                                Entertainment
                            </option>
                        </select>
                    </div>
                </div>

                <p className="filter-hint">
                    Choose your filters and press Search to apply them.
                </p>
            </form>

            {error && (
                <p className="search-error">
                    {error}
                </p>
            )}

            {loading && (
                <p className="search-loading">
                    Finding attractions...
                </p>
            )}

            {city && !loading && (
                <section className="results-section">
                    <h2>
                        Places in {city.name}, {city.country}
                    </h2>

                    <p className="results-count">
                        Found {places.length} named places
                    </p>

                    <div className="places-grid">
                        {places.map((place, index) => (
                            <article
                                className="place-card"
                                key={place.xid || index}
                            >
                                <h3>{place.name}</h3>

                                <p>
                                    {formatCategories(place.kinds)}
                                </p>

                                {Number.isFinite(
                                    Number(place.dist)
                                ) && place.dist != null && (
                                    <p className="place-distance">
                                        {(Number(place.dist) / 1000).toFixed(2)} km
                                        from city center
                                    </p>
                                )}

                                {place.xid && (
                                    <Link
                                        to={`/place/${encodeURIComponent(place.xid)}`}
                                        state={{
                                            cityName,
                                            city,
                                            places,
                                            radius,
                                            limit,
                                            category
                                        }}
                                        className="details-link"
                                    >
                                        View Details →
                                    </Link>
                                )}
                            </article>
                        ))}
                    </div>
                </section>
            )}
        </main>
    );
}

export default Search;
