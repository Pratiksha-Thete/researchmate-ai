
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";

import { supabase } from "../services/supabase";
import { useGuest } from "../context/GuestContext";

import "../styles/Auth.css";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const { transferGuestData } = useGuest();

  const success = location.state?.message;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError("");

      // Authenticate user with Supabase
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        throw error;
      }

      if (!data.session) {
        throw new Error("Login successful, but no active session was found.");
      }

      // Transfer guest data if a guest session exists
      const guestSessionId = sessionStorage.getItem("guestSessionId");

      if (guestSessionId) {
        try {
          await transferGuestData();
        } catch (transferError) {
          console.error("Guest data transfer failed:", transferError);

          setError(
            "Login successful, but transferring your guest data failed. " +
            "Your guest session is preserved. Please try logging in again."
          );

          return;
        }
      }

      // Navigate to dashboard after login and transfer
      navigate("/dashboard", { replace: true });

    } catch (err) {
      setError(err.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Welcome Back</h1>
        <p>Login to your ResearchMate AI account</p>

        {success && <div className="auth-success">{success}</div>}
        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={handleLogin}>
          <label>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            required
          />

          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />

          <button type="submit" disabled={loading}>
            {loading
              ? "Logging in and transferring data..."
              : "Login"}
          </button>
        </form>

        <p>
          Don't have an account? <Link to="/register">Register</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
