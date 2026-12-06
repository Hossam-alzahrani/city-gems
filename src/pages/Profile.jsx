// Profile.jsx - shows the user's info and lets them change their name
import { useState } from "react";
import { updateProfile } from "firebase/auth";
import { useAuth } from "../context/AuthContext";
import "./AuthPages.css";

function Profile() {
  const { user } = useAuth();
  const [name, setName] = useState(user.displayName || "");
  const [message, setMessage] = useState("");

  async function handleSave(e) {
    e.preventDefault(); // stop the page from reloading

    // Form validation
    if (name === "") {
      setMessage("Name cannot be empty");
      return;
    }

    // Save the new name in Firebase
    try {
      await updateProfile(user, { displayName: name });
      setMessage("Name saved!");
    } catch (err) {
      setMessage("Something went wrong, please try again");
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1>Profile</h1>
        <p className="auth-subtitle">Manage your account details.</p>

        <div className="profile-info">
          <p><strong>Email:</strong> {user.email}</p>
          <p><strong>Name:</strong> {user.displayName || "No name yet"}</p>
        </div>

        <form className="auth-form" onSubmit={handleSave}>
          <input type="text" placeholder="Your name" value={name}
            onChange={(e) => setName(e.target.value)} />
          <button type="submit" className="auth-submit">Save name</button>
        </form>

        {message && (
          <p className={message === "Name saved!" ? "auth-success" : "auth-error"}>
            {message}
          </p>
        )}
      </div>
    </main>
  );
}

export default Profile;