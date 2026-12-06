// Login.jsx - log in to an existing account
import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { useNavigate, Link } from "react-router-dom";
import { auth } from "../firebase";
import "./AuthPages.css";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault(); // stop the page from reloading

    // Form validation
    if (email === "" || password === "") {
      setError("Please fill in all fields");
      return;
    }

    // Log in with Firebase
    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate("/"); // go to Home after logging in
    } catch (err) {
      setError("Wrong email or password");
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1>Login</h1>
        <p className="auth-subtitle">Welcome back! Sign in to view your saved gems.</p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <input type="email" placeholder="Email" value={email}
            onChange={(e) => setEmail(e.target.value)} />
          <input type="password" placeholder="Password" value={password}
            onChange={(e) => setPassword(e.target.value)} />

          {error && <p className="auth-error">{error}</p>}

          <button type="submit" className="auth-submit">Login</button>
        </form>

        <p className="auth-footer">
          Don't have an account? <Link to="/register">Register</Link>
        </p>
      </div>
    </main>
  );
}

export default Login;