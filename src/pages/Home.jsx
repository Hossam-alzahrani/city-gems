import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Home.css";

const FEATURED_CITIES = ["Jeddah", "Riyadh", "Tokyo", "Paris", "Cairo", "Rome"];

function Home() {
  const { user } = useAuth();

  return (
    <main className="home-page">
      <section className="hero-section">
        <span className="hero-badge">Discover the World Around You</span>
        <h1>Uncover Unforgettable City Gems</h1>
        <p className="hero-subtitle">
          Search thousands of cultural landmarks, historic sites, beaches,
          museums, and local restaurants across the globe—complete with rich
          history and photography.
        </p>

        <div className="hero-actions">
          <Link to="/search" className="primary-cta">
            Explore Attractions →
          </Link>
          {user ? (
            <Link to="/saved" className="secondary-cta">
              View Saved Places
            </Link>
          ) : (
            <Link to="/register" className="secondary-cta">
              Create Free Account
            </Link>
          )}
        </div>

        <div className="quick-cities">
          <span>Popular searches:</span>
          <div className="city-chips">
            {FEATURED_CITIES.map((city) => (
              <Link
                key={city}
                to="/search"
                state={{ cityName: city }}
                className="city-chip"
              >
                {city}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="features-section">
        <div className="feature-card">
          <div className="feature-icon">🧭</div>
          <h3>Smart City Search</h3>
          <p>
            Filter attractions by category, search radius, and result limit to
            find exactly what fits your trip.
          </p>
        </div>

        <div className="feature-card">
          <div className="feature-icon">🏛️</div>
          <h3>Rich Cultural Context</h3>
          <p>
            Read detailed descriptions, coordinates, and verified photography
            powered by OpenTripMap and Wikimedia.
          </p>
        </div>

        <div className="feature-card">
          <div className="feature-icon">♥</div>
          <h3>Personal Saved Lists</h3>
          <p>
            Sign in to bookmark must-visit spots and manage your personal
            itinerary anytime.
          </p>
        </div>
      </section>
    </main>
  );
}

export default Home;