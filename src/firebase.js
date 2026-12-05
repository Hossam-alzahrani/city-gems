    // firebase.js - connects our app to Firebase
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

// Our project's settings (copied from the Firebase website)
const firebaseConfig = {
  apiKey: "AIzaSyAkALRg1_SwuAoUT4If1dVJrvuQ25OpOQ8",
  authDomain: "city-gems-2028a.firebaseapp.com",
  projectId: "city-gems-2028a",
  storageBucket: "city-gems-2028a.firebasestorage.app",
  messagingSenderId: "735688743947",
  appId: "1:735688743947:web:5ea28b3425dcc92a393b0e"
};

// Start Firebase with our project's settings
const app = initializeApp(firebaseConfig);

// The login service, which other files will import
export const auth = getAuth(app);