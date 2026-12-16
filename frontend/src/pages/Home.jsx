
import { Link, useNavigate } from "react-router-dom";
import {
  Brain,
  FileText,
  MessageSquare,
  Sparkles,
  GitCompareArrows,
  Upload,
  Search,
  Lightbulb,
  ArrowRight,
  CheckCircle2,
  Menu,
  X,
  Lock,
  ArrowLeft,
} from "lucide-react";

import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../services/supabase";

import "../styles/Home.css";
import "../styles/GuestAskAI.css";

function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  const [showLoginPopup, setShowLoginPopup] = useState(false);
  const [popupMode, setPopupMode] = useState("choice");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");

  const features = [
    {
      icon: FileText,
      title: "PDF Summarization",
      description:
        "Turn lengthy research documents into clear, concise summaries in seconds.",
    },
    {
      icon: MessageSquare,
      title: "Ask AI Questions",
      description:
        "Ask questions about your documents and receive relevant, contextual answers.",
    },
    {
      icon: GitCompareArrows,
      title: "Document Comparison",
      description:
        "Compare multiple documents and understand their similarities and differences.",
    },
    {
      icon: Search,
      title: "Smart Research",
      description:
        "Find important information from your documents using intelligent semantic search.",
    },
  ];

  const steps = [
    {
      number: "01",
      icon: Upload,
      title: "Upload Your PDF",
      description: "Upload your research papers, notes, or other PDF documents.",
    },
    {
      number: "02",
      icon: MessageSquare,
      title: "Ask Your Questions",
      description: "Ask questions in natural language and let AI find the answers.",
    },
    {
      number: "03",
      icon: Lightbulb,
      title: "Understand Better",
      description: "Get meaningful answers, summaries, and useful insights.",
    },
  ];

  const openPopup = (mode = "choice") => {
    setPopupMode(mode);
    setAuthError("");
    setAuthSuccess("");
    setShowLoginPopup(true);
    setMenuOpen(false);
  };

  const closePopup = () => {
    if (authLoading) return;

    setShowLoginPopup(false);
    setPopupMode("choice");
    setAuthError("");
    setAuthSuccess("");
    setPassword("");
  };

  const switchMode = (mode) => {
    setPopupMode(mode);
    setAuthError("");
    setAuthSuccess("");
    setPassword("");
  };

  const handleLogin = async (event) => {
    event.preventDefault();

    if (authLoading) return;

    try {
      setAuthLoading(true);
      setAuthError("");
      setAuthSuccess("");

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) throw error;

      if (!data.session) {
        throw new Error("No active login session was found.");
      }

      setShowLoginPopup(false);
      setPopupMode("choice");
      setPassword("");

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setAuthError(err.message || "Login failed.");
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
            full_name: name.trim(),
          },
        },
      });

      if (error) throw error;

      if (!data.session) {
        setAuthSuccess(
          "Account created successfully! Please check your email and verify your account before logging in."
        );
        return;
      }

      await supabase.auth.signOut();

      setPopupMode("login");
      setPassword("");

      setAuthSuccess(
        "Registration successful! Please log in with your new account."
      );
    } catch (err) {
      setAuthError(err.message || "Registration failed.");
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
          redirectTo: `${window.location.origin}/reset-password`,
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

  return (
    <div className="home-page">
      {/* Navbar */}
      <header className="home-navbar">
        <Link to="/" className="home-brand">
          <div className="home-brand-icon">
            <Brain size={25} />
          </div>
          <div>
            <h2>ResearchMate AI</h2>
            <span>Your AI Research Assistant</span>
          </div>
        </Link>

        <button
          className="home-mobile-menu"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>

        <nav className={`home-nav-links ${menuOpen ? "show" : ""}`}>
          <Link to="/" onClick={() => setMenuOpen(false)}>
            Home
          </Link>

          <a href="#features" onClick={() => setMenuOpen(false)}>
            Features
          </a>

          <a href="#how-it-works" onClick={() => setMenuOpen(false)}>
            How It Works
          </a>

          {!loading && user ? (
            <Link
              to="/dashboard"
              className="home-nav-button"
              onClick={() => setMenuOpen(false)}
            >
              Dashboard
            </Link>
          ) : (
            <>
              <button
                type="button"
                className="home-login-popup-button"
                onClick={() => openPopup("choice")}
              >
                Login
              </button>

              <button
                type="button"
                className="home-nav-button"
                onClick={() => openPopup("register")}
              >
                Get Started
              </button>
            </>
          )}
        </nav>
      </header>

      {/* Hero */}
      <section className="home-hero">
        <div className="hero-content">
          <div className="hero-badge">
            <Sparkles size={15} />
            AI-Powered Research Assistant
          </div>

          <h1>
            Your Research.
            <br />
            <span>Smarter with AI.</span>
          </h1>

          <p>
            Stop spending hours searching through lengthy documents.
            Upload your PDFs, ask questions, generate summaries, and
            discover insights with ResearchMate AI.
          </p>

          <div className="hero-actions">
            {user ? (
              <Link to="/dashboard" className="hero-primary-button">
                Go to Dashboard <ArrowRight size={19} />
              </Link>
            ) : (
              <Link to="/try/upload" className="hero-primary-button">
                Try for Free <ArrowRight size={19} />
              </Link>
            )}

            {!user && (
              <button
                type="button"
                className="hero-secondary-button"
                onClick={() => openPopup("register")}
              >
                Create Account
              </button>
            )}
          </div>

          <div className="hero-benefits">
            <span>
              <CheckCircle2 size={16} /> Easy to use
            </span>
            <span>
              <CheckCircle2 size={16} /> AI-powered insights
            </span>
            <span>
              <CheckCircle2 size={16} /> PDF support
            </span>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-glow"></div>

          <div className="preview-window">
            <div className="preview-header">
              <div className="preview-brand">
                <Brain size={19} />
                <span>ResearchMate AI</span>
              </div>
              <span className="preview-status">AI Assistant</span>
            </div>

            <div className="preview-document">
              <div className="preview-document-icon">
                <FileText size={25} />
              </div>
              <div>
                <strong>Research_Paper.pdf</strong>
                <span>PDF Document · Ready to analyze</span>
              </div>
              <CheckCircle2 size={19} className="preview-check" />
            </div>

            <div className="preview-question">
              <span className="preview-label">YOUR QUESTION</span>
              <p>What are the main findings of this research?</p>
            </div>

            <div className="preview-answer">
              <div className="preview-ai-heading">
                <Sparkles size={17} />
                <strong>AI Response</strong>
              </div>
              <p>
                Based on the uploaded document, here are the key findings
                and important insights from the research.
              </p>
              <div className="preview-answer-line"></div>
              <div className="preview-answer-line short"></div>
              <span className="preview-source">Source: Research_Paper.pdf</span>
            </div>

            <div className="preview-input">
              <span>Ask another question...</span>
              <div>
                <ArrowRight size={17} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="home-features" id="features">
        <div className="home-section-heading">
          <span className="home-eyebrow">WHAT YOU CAN DO</span>
          <h2>Everything you need for smarter research</h2>
          <p>
            Powerful AI tools that make reading, understanding, and
            managing documents easier.
          </p>
        </div>

        <div className="features-grid">
          {features.map((feature, index) => {
            const Icon = feature.icon;

            return (
              <div className="feature-card" key={feature.title}>
                <div className={`feature-icon feature-icon-${index + 1}`}>
                  <Icon size={24} />
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="home-how" id="how-it-works">
        <div className="home-section-heading">
          <span className="home-eyebrow">SIMPLE PROCESS</span>
          <h2>Research made simple in three steps</h2>
          <p>
            From uploading a document to discovering valuable insights,
            everything happens in one place.
          </p>
        </div>

        <div className="steps-grid">
          {steps.map((step) => {
            const Icon = step.icon;

            return (
              <div className="step-card" key={step.number}>
                <span className="step-number">{step.number}</span>
                <div className="step-icon">
                  <Icon size={25} />
                </div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="home-cta">
        <div className="cta-content">
          <div className="cta-icon">
            <Brain size={30} />
          </div>
          <h2>Ready to make your research smarter?</h2>
          <p>
            Start exploring your documents with the power of AI.
            Your next research breakthrough could be one question away.
          </p>

          <div className="cta-actions">
            {user ? (
              <Link to="/dashboard" className="cta-primary-button">
                Open Dashboard <ArrowRight size={18} />
              </Link>
            ) : (
              <Link to="/try/upload" className="cta-primary-button">
                Try ResearchMate AI <ArrowRight size={18} />
              </Link>
            )}

            {!user && (
              <button
                type="button"
                className="cta-secondary-button"
                onClick={() => openPopup("register")}
              >
                Create Free Account
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="home-footer">
        <div className="footer-main">
          <div className="footer-about">
            <Link to="/" className="home-brand footer-brand">
              <div className="home-brand-icon">
                <Brain size={24} />
              </div>
              <div>
                <h2>ResearchMate AI</h2>
                <span>Your AI Research Assistant</span>
              </div>
            </Link>

            <p>
              Making research easier, faster, and smarter through
              AI-powered document understanding.
            </p>
          </div>

          <div className="footer-links">
            <h3>Explore</h3>
            <a href="#features">Features</a>
            <a href="#how-it-works">How It Works</a>
            {!user && <Link to="/try/upload">Try for Free</Link>}
          </div>

          <div className="footer-links">
            <h3>Account</h3>
            {!loading && user ? (
              <Link to="/dashboard">Dashboard</Link>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openPopup("login")}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => openPopup("register")}
                >
                  Sign Up
                </button>
              </>
            )}
          </div>

          <div className="footer-links">
            <h3>Product</h3>
            <span>PDF Summarization</span>
            <span>AI Question Answering</span>
            <span>Document Comparison</span>
          </div>
        </div>

        <div className="footer-bottom">
          <p>
            © {new Date().getFullYear()} ResearchMate AI. All rights reserved.
          </p>
          <span>Built to make research simpler with AI.</span>
        </div>
      </footer>

      {/* Login / Register / Forgot Password Popup */}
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
                <h2>Welcome to ResearchMate AI</h2>
                <p>Login or create an account to manage your research.</p>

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

                {authError && <div className="auth-error">{authError}</div>}
                {authSuccess && <div className="auth-success">{authSuccess}</div>}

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
                    {authLoading ? "Logging in..." : "Login"}
                  </button>
                </form>

                <p className="guest-popup-switch">
                  Don't have an account?{" "}
                  <button type="button" onClick={() => switchMode("register")}>
                    Register
                  </button>
                </p>
              </>
            )}

            {popupMode === "forgot" && (
              <>
                <h2>Forgot Password?</h2>
                <p>
                  Enter your registered email address. We'll send you a
                  password reset link.
                </p>

                {authError && <div className="auth-error">{authError}</div>}
                {authSuccess && <div className="auth-success">{authSuccess}</div>}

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
                  <button type="button" onClick={() => switchMode("login")}>
                    Back to Login
                  </button>
                </p>
              </>
            )}

            {popupMode === "register" && (
              <>
                <h2>Create Account</h2>
                <p>Join ResearchMate AI</p>

                {authError && <div className="auth-error">{authError}</div>}
                {authSuccess && <div className="auth-success">{authSuccess}</div>}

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
                  <button type="button" onClick={() => switchMode("login")}>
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

export default Home;
