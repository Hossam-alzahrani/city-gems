import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  isPlaceSaved,
  savePlace,
  removeSavedPlace,
} from "../utils/SavedPlaces";
import "./PlaceCard.css";

function PlaceCard({
  place,
  cityName,
  city,
  places,
  radius,
  limit,
  category,
  onRemove,
}) {
  const { user } = useAuth();
  const [saved, setSaved] = useState(() =>
    isPlaceSaved(user?.uid, place.xid)
  );

  useEffect(() => {
    setSaved(isPlaceSaved(user?.uid, place.xid));
  }, [user?.uid, place.xid]);

  function formatCategories(kinds) {
    if (!kinds) return "Attraction";

    return (
      kinds
        .split(",")
        .filter((kind) => kind !== "interesting_places")
        .slice(0, 3)
        .map((kind) =>
          kind
            .replaceAll("_", " ")
            .replace(/\b\w/g, (letter) => letter.toUpperCase())
        )
        .join(" • ") || "Attraction"
    );
  }

  function handleSave() {
    if (!user) return;

    if (saved) {
      removeSavedPlace(user.uid, place.xid);
      setSaved(false);
      if (onRemove) {
        onRemove(place.xid);
      }
    } else {
      const placeToSave = {
        ...place,
        cityName: cityName || place.cityName || "",
        city: city || place.city || null,
      };
      savePlace(user.uid, placeToSave);
      setSaved(true);
    }
  }

  const displayCity = city?.name || place.city?.name || cityName || place.cityName;

  return (
    <article className="place-card">
      <div className="place-card-body">
        <h3>{place.name}</h3>
        <p className="place-categories">{formatCategories(place.kinds)}</p>

        {displayCity && (
          <p className="place-city">📍 {displayCity}</p>
        )}

        {place.dist != null && Number.isFinite(Number(place.dist)) && (
          <p className="place-distance">
            {(Number(place.dist) / 1000).toFixed(2)} km from city center
          </p>
        )}
      </div>

      <div className="place-card-actions">
        {place.xid && (
          <Link
            to={`/place/${encodeURIComponent(place.xid)}`}
            state={{
              cityName: displayCity,
              city: city || place.city,
              places,
              radius,
              limit,
              category,
            }}
            className="details-link"
          >
            View Details →
          </Link>
        )}

        <button
          type="button"
          onClick={handleSave}
          disabled={!user}
          className={`save-button ${saved ? "is-saved" : ""}`}
          title={!user ? "Log in to save places" : saved ? "Remove from saved" : "Save place"}
        >
          {saved ? "♥ Saved" : "♡ Save"}
        </button>
      </div>
    </article>
  );
}

export default PlaceCard;