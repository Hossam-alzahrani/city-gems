// Profile.jsx - shows the user's info and lets them change their name
import { useState } from "react";
import { updateProfile } from "firebase/auth";
import { useAuth } from "../context/AuthContext";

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
    <div>
      <h1>Profile</h1>
      <p>Email: {user.email}</p>
      <p>Name: {user.displayName || "No name yet"}</p>

      <form onSubmit={handleSave}>
        <input type="text" placeholder="Your name" value={name}
          onChange={(e) => setName(e.target.value)} />
        <button type="submit">Save name</button>
      </form>

      {message && <p>{message}</p>}
    </div>
  );
}

export default Profile;