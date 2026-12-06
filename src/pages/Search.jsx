
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
    getCityCoordinates,
    getPlacesByCoordinates,
} from "../api";
import "./Search.css";

function Search() {
    const location = useLocation();

    const [cityName, setCityName] = useState(location.state?.cityName || "");
    const [city, setCity] = useState(location.state?.city || null);
    const [places, setPlaces] = useState(location.state?.places || []);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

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
            const cityData = await getCityCoordinates(cityName.trim());

            if (!cityData || !cityData.lat || !cityData.lon) {
                throw new Error("City not found. Try another city.");
            }

            setCity(cityData);

            // Step 2: Find nearby attractions
            const placesData = await getPlacesByCoordinates(
                cityData.lat,
                cityData.lon,
                5000
            );

            setPlaces(placesData || []);

            if (!placesData || placesData.length === 0) {
                setError("No places found in this city.");
            }
        } catch (err) {
            setError(err.message || "Something went wrong.");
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

            <form className="search-form" onSubmit={handleSearch}>
                <input
                    type="text"
                    value={cityName}
                    onChange={(event) => setCityName(event.target.value)}
                    placeholder="Enter a city name..."
                />

                <button type="submit" disabled={loading}>
                    {loading ? "Searching..." : "Search"}
                </button>
            </form>

            {error && <p className="search-error">{error}</p>}

            {loading && (
                <p className="search-loading">
                    Finding attractions...
                </p>
            )}

            {city && (
                <section className="results-section">
                    <h2>
                        Places in {city.name}, {city.country}
                    </h2>

                    <p className="results-count">
                        Found {places.length} places
                    </p>

                    <div className="places-grid">
                        {places.map((place, index) => (
                            <article className="place-card" key={place.xid || index}>
                                <h3>{place.name || "Unnamed place"}</h3>

                                <p>
                                    {place.kinds
                                        ? place.kinds.split(",").slice(0, 3).join(" • ")
                                        : "Attraction"}
                                </p>

                                {place.xid && (
                                    <Link
                                        to={`/place/${encodeURIComponent(place.xid)}`}
                                        state={{ cityName, city, places }}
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
