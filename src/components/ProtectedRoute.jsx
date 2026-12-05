// ProtectedRoute.jsx - only lets logged-in users see a page
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ children }) {
  const { user } = useAuth();

  // Not logged in? Send them to the Login page
  if (!user) {
    return <Navigate to="/login" />;
  }

  // Logged in? Show the page
  return children;
}

export default ProtectedRoute;