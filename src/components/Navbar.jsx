// Navbar.jsx - the menu bar at the top of every page
import { Link, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";
import { useAuth } from "../context/AuthContext";

function Navbar() {
  const { user } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await signOut(auth);  // log out from Firebase
    navigate("/login");   // go to the Login page
  }

  return (
    <nav className="navbar">
      <Link to="/">City Gems</Link>
      <Link to="/search">Search</Link>

      {user ? (
        <>
          <Link to="/saved">Saved Places</Link>
          <Link to="/profile">Profile</Link>
          <button onClick={handleLogout}>Logout</button>
        </>
      ) : (
        <>
          <Link to="/login">Login</Link>
          <Link to="/register">Register</Link>
        </>
      )}
    </nav>
  );
}

export default Navbar;