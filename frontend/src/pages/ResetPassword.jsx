
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { supabase } from "../services/supabase";

import "../styles/ResetPassword.css";

function ResetPassword() {
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [validSession, setValidSession] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error || !data.session) {
        setValidSession(false);
      } else {
        setValidSession(true);
      }

      setChecking(false);
    };

    checkSession();

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (event === "PASSWORD_RECOVERY" && session) {
        setValidSession(true);
        setChecking(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleResetPassword = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const { error } = await supabase.auth.updateUser({
        password
      });

      if (error) throw error;

      setSuccess("Password updated successfully!");

      await supabase.auth.signOut();

      setTimeout(() => {
        navigate("/login", {
          replace: true,
          state: {
            message: "Password updated successfully. Please log in."
          }
        });
      }, 1500);

    } catch (err) {
      setError(err.message || "Unable to update password.");
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="reset-password-page">
        <div className="reset-password-card">
          <p>Verifying your reset link...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="reset-password-page">
      <div className="reset-password-card">

        <h1>Reset Password</h1>

        {validSession ? (
          <>
            <p>Create a new password for your account.</p>

            {error && (
              <div className="reset-error">{error}</div>
            )}

            {success && (
              <div className="reset-success">{success}</div>
            )}

            <form onSubmit={handleResetPassword}>
              <label>New Password</label>

              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter new password"
                minLength={6}
                required
              />

              <label>Confirm New Password</label>

              <input
                type="password"
                value={confirmPassword}
                onChange={(event) =>
                  setConfirmPassword(event.target.value)
                }
                placeholder="Confirm new password"
                minLength={6}
                required
              />

              <button type="submit" disabled={loading}>
                {loading ? "Updating..." : "Update Password"}
              </button>
            </form>
          </>
        ) : (
          <>
            <p>
              This password reset link is invalid or has expired.
              Please request a new reset link.
            </p>

            <Link to="/try/ask" className="reset-back-link">
              Return to ResearchMate AI
            </Link>
          </>
        )}

      </div>
    </div>
  );
}

export default ResetPassword;
