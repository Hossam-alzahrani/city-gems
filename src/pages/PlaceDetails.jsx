import { useEffect, useState } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import { getPlaceDetails, getEnhancedPlaceDetails } from "../api";
import "./PlaceDetails.css";

function PlaceDetails() {
    const { id } = useParams();
    const location = useLocation();
    const [place, setPlace] = useState(null);
    const [enhanced, setEnhanced] = useState(null);
    const [loading, setLoading] = useState(true);
    const [enriching, setEnriching] = useState(false);
    const [error, setError] = useState("");
    const [imageIndex, setImageIndex] = useState(0);
    const [failedImages, setFailedImages] = useState([]);

    useEffect(() => {
        let cancelled = false;
        async function fetchDetails() {
            setLoading(true);
            setEnriching(false);
            setError("");
            setPlace(null);
            setEnhanced(null);
            setImageIndex(0);
            setFailedImages([]);
            let data;
            try {
                data = await getPlaceDetails(id);
                if (!data || !data.xid) throw new Error("Place not found.");
                if (cancelled) return;
                setPlace(data);
                setLoading(false);
                setEnriching(true);
                console.log("OpenTripMap place details:", data);
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || "Failed to load place details.");
                    setLoading(false);
                }
                return;
            }
            try {
                const additionalData = await getEnhancedPlaceDetails(data);
                if (cancelled) return;
                setEnhanced(additionalData);
                console.log("Enhanced place details:", additionalData);
            } catch (err) {
                console.warn("Additional information unavailable:", err);
            } finally {
                if (!cancelled) setEnriching(false);
            }
        }
        fetchDetails();
        return () => { cancelled = true; };
    }, [id]);

    const images = (enhanced?.images || []).filter(
        image => !failedImages.includes(image.url)
    );
    const currentIndex = Math.min(imageIndex, Math.max(0, images.length - 1));
    const currentImage = images[currentIndex];

    function handleImageError() {
        if (!currentImage) return;
        console.warn("Failed to load image:", currentImage.url);
        setFailedImages(previous => [...previous, currentImage.url]);
        setImageIndex(currentIndex);
    }
    function nextImage() {
        if (images.length > 1) setImageIndex((currentIndex + 1) % images.length);
    }
    function previousImage() {
        if (images.length > 1) setImageIndex((currentIndex - 1 + images.length) % images.length);
    }
    if (loading) return <main className="details-page"><p>Loading place details...</p></main>;
    if (error || !place) return (
        <main className="details-page">
            <p className="details-error">{error || "Place not found."}</p>
            <Link to="/search" state={location.state} className="back-link">Back to Search</Link>
        </main>
    );

    const description = enhanced?.description || place.wikipedia_extracts?.text || place.info?.descr || "";
    const descriptionSource = enhanced?.descriptionSource || (
        place.wikipedia_extracts?.text ? { name: "Wikipedia via OpenTripMap", url: place.wikipedia } :
            place.info?.descr ? { name: "OpenTripMap", url: "https://opentripmap.com/" } : null
    );
    const address = place.address ? Object.values(place.address).filter(Boolean).join(", ") || "Address not available" : "Address not available";
    const categories = place.kinds ? place.kinds.split(",")
        .filter(kind => kind !== "interesting_places").slice(0, 5)
        .map(kind => kind.replaceAll("_", " ").replace(/\b\w/g, letter => letter.toUpperCase())).join(" • ") : "Uncategorized";
    const wikipediaUrl = enhanced?.wikipediaUrl || place.wikipedia;
    const wikidataUrl = enhanced?.wikidataUrl || (/^Q\d+$/.test(place.wikidata || "") ? `https://www.wikidata.org/wiki/${place.wikidata}` : null);

    return (
        <main className="details-page">
            <Link to="/search" state={location.state} className="back-link">← Back to Search</Link>
            <article className="details-card">
                {currentImage ? (
                    <>
                        <div className="details-image-container">
                            <img key={currentImage.url} src={currentImage.url}
                                 alt={currentImage.nearby ? `Nearby photograph of the area around ${place.name || "the attraction"}` : currentImage.filename || place.name || "Attraction"}
                                 className="details-image" onError={handleImageError} />
                            {images.length > 1 && <>
                                <button type="button" className="gallery-button gallery-previous" onClick={previousImage} aria-label="Previous image">❮</button>
                                <button type="button" className="gallery-button gallery-next" onClick={nextImage} aria-label="Next image">❯</button>
                                <span className="gallery-counter">{currentIndex + 1} / {images.length}</span>
                            </>}
                        </div>
                        {currentImage.nearby && (
                            <div className="nearby-image-notice">
                                <strong>📍 Nearby photograph · {Math.round(currentImage.distance)} m away</strong>
                                <p>This photograph shows the surrounding area and may not depict the attraction itself. Distance is based on the recorded photo coordinates.</p>
                            </div>
                        )}
                        <div className="image-attribution">
                            <span>Photo: {currentImage.author}</span>
                            {currentImage.licenseUrl ? <a href={currentImage.licenseUrl} target="_blank" rel="noopener noreferrer">{currentImage.license}</a> : <span>{currentImage.license}</span>}
                            {currentImage.sourceUrl && <a href={currentImage.sourceUrl} target="_blank" rel="noopener noreferrer">Image source ↗</a>}
                            {currentImage.credit && <span>Credit: {currentImage.credit}</span>}
                        </div>
                    </>
                ) : (
                    <div className="details-image-container no-image">
                        <div className="image-placeholder">
                            <span className="placeholder-icon" aria-hidden="true">📷</span>
                            <p>{enriching ? "Looking for photographs..." : "No image available"}</p>
                        </div>
                    </div>
                )}
                <div className="details-content">
                    <h1>{place.name || "Unnamed place"}</h1>
                    {enhanced?.arabicName && enhanced.arabicName !== place.name && (
                        <p className="arabic-place-name" lang="ar" dir="rtl">{enhanced.arabicName}</p>
                    )}
                    <p className="details-categories">{categories || "Attraction"}</p>
                    <section>
                        <h2>Description</h2>
                        <p className="place-description">{description || (enriching ? "Looking for additional information..." : "No description is available for this place.")}</p>
                        {descriptionSource && <div className="description-source">
                            Source: {descriptionSource.url ? <a href={descriptionSource.url} target="_blank" rel="noopener noreferrer">{descriptionSource.name}</a> : descriptionSource.name}
                            {descriptionSource.name.startsWith("Wikipedia") && <span>{" · "}<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a></span>}
                        </div>}
                    </section>
                    <section><h2>Address</h2><p>{address}</p></section>
                    {place.point && <section><h2>Location</h2><p>Latitude: {place.point.lat}<br />Longitude: {place.point.lon}</p></section>}
                    <div className="details-source-links">
                        {wikipediaUrl && <a href={wikipediaUrl} target="_blank" rel="noopener noreferrer" className="wiki-link">Read more on Wikipedia ↗</a>}
                        {wikidataUrl && <a href={wikidataUrl} target="_blank" rel="noopener noreferrer" className="wiki-link">View on Wikidata ↗</a>}
                        {enhanced?.osmUrl && <a href={enhanced.osmUrl} target="_blank" rel="noopener noreferrer" className="wiki-link">View on OpenStreetMap ↗</a>}
                    </div>
                    {enriching && <p className="enrichment-status" role="status">Retrieving additional information...</p>}
                    <p className="place-data-credit">
                        Location data provided by <a href="https://opentripmap.com/" target="_blank" rel="noopener noreferrer">OpenTripMap</a>
                        {enhanced?.osmUrl && <> {" · © "}<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a></>}
                    </p>
                </div>
            </article>
        </main>
    );
}
export default PlaceDetails;
