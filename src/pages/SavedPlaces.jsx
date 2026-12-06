import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getSavedPlaces } from "../utils/SavedPlaces";
import PlaceCard from "../components/PlaceCard";
import "./SavedPlaces.css";

function SavedPlaces() {
  const { user } = useAuth();
  const [savedPlaces, setSavedPlaces] = useState([]);

  useEffect(() => {
    setSavedPlaces(getSavedPlaces(user?.uid));
  }, [user?.uid]);

  function handleRemoveFromList(xid) {
    setSavedPlaces((prev) => prev.filter((place) => place.xid !== xid));
  }

  return (
    <main className="saved-page">
      <header className="saved-header">
        <h1>Saved Places</h1>
        <p className="saved-subtitle">
          Your personal collection of favorite attractions and hidden gems.
        </p>
      </header>

      {savedPlaces.length === 0 ? (
        <div className="saved-empty">
          <h2>No saved places yet</h2>
          <p>
            Explore cities and click <strong>Save</strong> on any attraction to
            build your travel list.
          </p>
          <Link to="/search" className="primary-cta">
            Explore Attractions →
          </Link>
        </div>
      ) : (
        <>
          <p className="saved-count">
            {savedPlaces.length} saved{" "}
            {savedPlaces.length === 1 ? "place" : "places"}
          </p>
          <div className="places-grid">
            {savedPlaces.map((place) => (
              <PlaceCard
                key={place.xid}
                place={place}
                cityName={place.cityName}
                city={place.city}
                onRemove={handleRemoveFromList}
              />
            ))}
          </div>
        </>
      )}
    </main>
  );
}

export default SavedPlaces;