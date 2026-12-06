
import { useEffect, useState } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import { getPlaceDetails, getWikipediaImage } from "../api";
import "./PlaceDetails.css";

function PlaceDetails() {
    const { id } = useParams();
    const location = useLocation();

    const [place, setPlace] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function fetchDetails() {
            try {
                setLoading(true);
                setError("");

                const data = await getPlaceDetails(id);

                // Prioritize Wikipedia images over OpenTripMap images
                if (data.wikipedia) {
                    const wikipediaImage = await getWikipediaImage(data.wikipedia);

                    if (wikipediaImage) {
                        data.preview = {
                            source: wikipediaImage
                        };
                    }
                }

                setPlace(data);
                console.log("OpenTripMap place details:", data);

            } catch (err) {
                setError(err.message || "Failed to load place details.");
            } finally {
                setLoading(false);
            }
        }

        fetchDetails();
    }, [id]);

    if (loading) {
        return (
            <main className="details-page">
                <p>Loading place details...</p>
            </main>
        );
    }

    if (error || !place) {
        return (
            <main className="details-page">
                <p className="details-error">
                    {error || "Place not found."}
                </p>

                <Link to="/search" state={location.state}>
                    Back to Search
                </Link>
            </main>
        );
    }

    const imageUrl = place.preview?.source || place.image;

    const description =
        place.wikipedia_extracts?.text ||
        place.info?.descr ||
        "No description is available for this place.";

    const address = place.address
        ? Object.values(place.address).filter(Boolean).join(", ")
        : "Address not available";

    const categories = place.kinds
        ? place.kinds.split(",").slice(0, 5).join(" • ")
        : "Uncategorized";

    return (
        <main className="details-page">
            <Link
                to="/search"
                state={location.state}
                className="back-link"
            >
                ← Back to Search
            </Link>

            <article className="details-card">
                {imageUrl && (
                    <img
                        src={imageUrl}
                        alt={place.name || "Place"}
                        className="details-image"
                    />
                )}

                <div className="details-content">
                    <h1>{place.name || "Unnamed place"}</h1>

                    <p className="details-categories">
                        {categories.replaceAll("_", " ")}
                    </p>

                    <section>
                        <h2>Description</h2>
                        <p>{description}</p>
                    </section>

                    <section>
                        <h2>Address</h2>
                        <p>{address}</p>
                    </section>

                    {place.point && (
                        <section>
                            <h2>Location</h2>
                            <p>
                                Latitude: {place.point.lat}
                                <br />
                                Longitude: {place.point.lon}
                            </p>
                        </section>
                    )}

                    {place.wikipedia && (
                        <a
                            href={place.wikipedia}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="wiki-link"
                        >
                            Read more on Wikipedia →
                        </a>
                    )}
                </div>
            </article>
        </main>
    );
}

export default PlaceDetails;
