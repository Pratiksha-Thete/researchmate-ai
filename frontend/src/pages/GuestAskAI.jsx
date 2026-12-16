
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Send,
  Bot,
  User,
  FileText,
  Lock,
  AlertCircle,
  X,
  ArrowLeft
} from "lucide-react";

import { supabase } from "../services/supabase";
import { useGuest } from "../context/GuestContext";

import "../styles/GuestAskAI.css";

function GuestAskAI() {
  const navigate = useNavigate();

  const {
    sessionId,
    document,
    questionsRemaining,
    conversation,
    askGuestQuestion,
    transferGuestData,
    showLoginPopup,
    openLoginPopup,
    closeLoginPopup
  } = useGuest();

  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [popupMode, setPopupMode] = useState("choice");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [conversation]);

  const openPopup = () => {
    setPopupMode("choice");
    setAuthError("");
    setAuthSuccess("");
    openLoginPopup();
  };

  const closePopup = () => {
    if (authLoading) return;

    closeLoginPopup();
    setPopupMode("choice");
    setAuthError("");
    setAuthSuccess("");
  };

  const handleAskQuestion = async (event) => {
    event.preventDefault();

    if (!question.trim() || loading) return;

    if (!sessionId || !document) {
      setError("Please upload a PDF before asking questions.");
      return;
    }

    if (questionsRemaining <= 0) {
      openPopup();
      return;
    }

    const currentQuestion = question.trim();

    setQuestion("");
    setError("");
    setLoading(true);

    try {
      const response = await askGuestQuestion(currentQuestion);

      if (
        response.limit_reached ||
        response.questions_remaining <= 0
      ) {
        openPopup();
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.message ||
        "Unable to generate an answer."
      );

      setQuestion(currentQuestion);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (event) => {
    event.preventDefault();

    if (authLoading) return;

    try {
      setAuthLoading(true);
      setAuthError("");
      setAuthSuccess("");

      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

      if (error) throw error;

      if (!data.session) {
        throw new Error("No active login session was found.");
      }

      const guestSessionId =
        sessionStorage.getItem("guestSessionId");

      if (guestSessionId) {
        try {
          await transferGuestData();
        } catch (transferError) {
          console.error("Guest transfer failed:", transferError);

          await supabase.auth.signOut();

          throw new Error(
            "Login succeeded, but transferring your guest data failed. " +
            "Your guest session is preserved. Please try again."
          );
        }
      }

      closeLoginPopup();
      navigate("/dashboard", { replace: true });

    } catch (err) {
      setAuthError(err.message || "Login failed.");
    } finally {
      setAuthLoading(false);
    }
  };

const handleForgotPassword = async (event) => {
  event.preventDefault();

  if (authLoading) return;

  try {
    setAuthLoading(true);
    setAuthError("");
    setAuthSuccess("");

    if (!email.trim()) {
      throw new Error("Please enter your registered email address.");
    }

    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: `${window.location.origin}/reset-password`
      }
    );

    if (error) throw error;

    setAuthSuccess(
      "If an account exists with this email, a password reset link will be sent. Please check your inbox."
    );

  } catch (err) {
    setAuthError(err.message || "Unable to send reset email.");
  } finally {
    setAuthLoading(false);
  }
};

  const handleRegister = async (event) => {
    event.preventDefault();

    if (authLoading) return;

    try {
      setAuthLoading(true);
      setAuthError("");
      setAuthSuccess("");

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: name.trim()
          }
        }
      });

      if (error) throw error;

      if (!data.session) {
        setAuthSuccess(
          "Account created successfully! Please verify your email. " +
          "Your guest document and conversation are preserved. " +
          "After verification, log in here to transfer them."
        );

        return;
      }

      await supabase.auth.signOut();

      setPopupMode("login");
      setPassword("");

      setAuthSuccess(
        "Registration successful! Please log in to transfer your guest document and conversation."
      );

    } catch (err) {
      setAuthError(err.message || "Registration failed.");
    } finally {
      setAuthLoading(false);
    }
  };

  const switchMode = (mode) => {
    setPopupMode(mode);
    setAuthError("");
    setAuthSuccess("");
    setPassword("");
  };

  return (
    <div className="guest-ask-page">

      <div className="guest-ask-heading">
        <div>
          <h1>Ask AI About Your PDF</h1>
          <p>
            Ask questions and get answers based on your document.
          </p>
        </div>

        <div className="guest-question-counter">
          {questionsRemaining} / 3 questions remaining
        </div>
      </div>

      <div className="guest-chat-container">

        <div className="guest-chat-header">
          <div className="guest-chat-title">
            <Bot size={22} />
            <div>
              <strong>ResearchMate AI</strong>
              <span>Guest research assistant</span>
            </div>
          </div>

          <div className="guest-chat-document">
            <FileText size={17} />
            <span>
              {document?.file_name || "No PDF uploaded"}
            </span>
          </div>
        </div>

        <div className="guest-chat-messages">

          {!document && (
            <div className="guest-chat-empty">
              <FileText size={35} />
              <h3>No PDF uploaded yet</h3>
              <p>
                Upload a PDF before starting your conversation.
              </p>

              <button onClick={() => navigate("/try/upload")}>
                Upload PDF
              </button>
            </div>
          )}

          {document && conversation.length === 0 && (
            <div className="guest-chat-empty">
              <Bot size={38} />
              <h3>Your AI assistant is ready!</h3>
              <p>
                Ask your first question about {document.file_name}.
              </p>
            </div>
          )}

          {conversation.map((message, index) => (
            <div
              key={index}
              className={`guest-message ${message.role}`}
            >
              <div className="guest-message-avatar">
                {message.role === "assistant"
                  ? <Bot size={19} />
                  : <User size={19} />
                }
              </div>

              <div className="guest-message-content">
                <strong>
                  {message.role === "assistant"
                    ? "ResearchMate AI"
                    : "You"
                  }
                </strong>

                <p>{message.content}</p>

                {message.citations?.length > 0 && (
                  <div className="guest-citations">
                    <strong>Sources:</strong>

                    {message.citations.map((citation, citationIndex) => (
                      <span key={citationIndex}>
                        Page {citation.page_number}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="guest-message assistant">
              <div className="guest-message-avatar">
                <Bot size={19} />
              </div>

              <div className="guest-message-content">
                <strong>ResearchMate AI</strong>
                <p>Analyzing your document...</p>
              </div>
            </div>
          )}

          {error && (
            <div className="guest-chat-error">
              <AlertCircle size={17} />
              {error}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <form
          className="guest-chat-input"
          onSubmit={handleAskQuestion}
        >
          <input
            type="text"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder={
              questionsRemaining > 0
                ? "Ask something about your PDF..."
                : "Login to continue asking questions"
            }
            disabled={
              !document ||
              loading ||
              questionsRemaining <= 0
            }
          />

          <button
            type="submit"
            disabled={
              !question.trim() ||
              !document ||
              loading ||
              questionsRemaining <= 0
            }
          >
            <Send size={19} />
          </button>
        </form>
      </div>

      {showLoginPopup && (
        <div
          className="guest-popup-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closePopup();
            }
          }}
        >
          <div
            className="guest-popup"
            onMouseDown={(event) => event.stopPropagation()}
          >

            <button
              type="button"
              className="guest-popup-x"
              onClick={closePopup}
              disabled={authLoading}
              aria-label="Close popup"
            >
              <X size={21} />
            </button>

            {popupMode !== "choice" && (
              <button
                type="button"
                className="guest-popup-back"
                onClick={() => switchMode("choice")}
                disabled={authLoading}
              >
                <ArrowLeft size={16} />
                Back
              </button>
            )}

            <div className="guest-popup-icon">
              <Lock size={28} />
            </div>

            {popupMode === "choice" && (
              <>
                <h2>Continue Your Research</h2>

                <p>
                  Create an account or log in to continue your research.
                </p>

                <div className="guest-popup-actions">
                  <button
                    type="button"
                    className="guest-popup-register"
                    onClick={() => switchMode("register")}
                  >
                    Create Account
                  </button>

                  <button
                    type="button"
                    className="guest-popup-login"
                    onClick={() => switchMode("login")}
                  >
                    Login
                  </button>
                </div>
              </>
            )}

            {popupMode === "login" && (
              <>
                <h2>Welcome Back</h2>
                <p>Login to continue your research.</p>

                {authError && (
                  <div className="auth-error">{authError}</div>
                )}

                {authSuccess && (
                  <div className="auth-success">{authSuccess}</div>
                )}

                <form className="guest-popup-form" onSubmit={handleLogin}>
                  <label>Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="Enter your email"
                    required
                  />

                  <label>Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    required
                  />
                  <button
  type="button"
  className="guest-forgot-password"
  onClick={() => switchMode("forgot")}
>
  Forgot Password?
</button>
                  <button type="submit" disabled={authLoading}>
                    {authLoading
                      ? "Logging in and transferring..."
                      : "Login"}
                  </button>
                </form>

                <p className="guest-popup-switch">
                  Don't have an account?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("register")}
                  >
                    Register
                  </button>
                </p>
              </>
            )}
{popupMode === "forgot" && (
  <>
    <h2>Forgot Password?</h2>

    <p>
      Enter your registered email address.
      We'll send you a password reset link.
    </p>

    {authError && (
      <div className="auth-error">{authError}</div>
    )}

    {authSuccess && (
      <div className="auth-success">{authSuccess}</div>
    )}

    <form
      className="guest-popup-form"
      onSubmit={handleForgotPassword}
    >
      <label>Email Address</label>

      <input
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="Enter your registered email"
        required
      />

      <button type="submit" disabled={authLoading}>
        {authLoading ? "Sending..." : "Send Reset Link"}
      </button>
    </form>

    <p className="guest-popup-switch">
      Remember your password?{" "}
      <button
        type="button"
        onClick={() => switchMode("login")}
      >
        Back to Login
      </button>
    </p>
  </>
)}
            {popupMode === "register" && (
              <>
                <h2>Create Account</h2>
                <p>Join ResearchMate AI</p>

                {authError && (
                  <div className="auth-error">{authError}</div>
                )}

                {authSuccess && (
                  <div className="auth-success">{authSuccess}</div>
                )}

                <form className="guest-popup-form" onSubmit={handleRegister}>
                  <label>Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Enter your full name"
                    required
                  />

                  <label>Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="Enter your email"
                    required
                  />

                  <label>Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Create a password"
                    minLength={6}
                    required
                  />

                  <button type="submit" disabled={authLoading}>
                    {authLoading ? "Creating account..." : "Register"}
                  </button>
                </form>

                <p className="guest-popup-switch">
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                  >
                    Login
                  </button>
                </p>
              </>
            )}

            {popupMode === "choice" && (
              <button
                type="button"
                className="guest-popup-close"
                onClick={closePopup}
              >
                Maybe later
              </button>
            )}

          </div>
        </div>
      )}

    </div>
  );
}

export default GuestAskAI;
