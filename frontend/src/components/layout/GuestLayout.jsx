
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Brain, FileText, MessageSquare, Home, LogIn } from "lucide-react";

import { useGuest } from "../../context/GuestContext";

import "../../styles/GuestLayout.css";

function GuestLayout() {
  const navigate = useNavigate();

  const {
    questionsRemaining,
    document,
    openLoginPopup
  } = useGuest();

  const handleLogin = () => {
    openLoginPopup();
    navigate("/try/ask");
  };

  return (
    <div className="guest-layout">
      <header className="guest-header">
        <Link to="/" className="guest-brand">
          <span className="guest-brand-icon">
            <Brain size={25} />
          </span>

          <span>
            ResearchMate<span className="guest-brand-highlight">AI</span>
          </span>
        </Link>

        <nav className="guest-navigation">
          <NavLink to="/" className="guest-nav-link">
            <Home size={17} />
            Home
          </NavLink>

          <NavLink to="/try/upload" className="guest-nav-link">
            <FileText size={17} />
            Upload PDF
          </NavLink>

          <NavLink to="/try/ask" className="guest-nav-link">
            <MessageSquare size={17} />
            Ask AI
          </NavLink>
        </nav>

        <button
          type="button"
          className="guest-login-button"
          onClick={handleLogin}
        >
          <LogIn size={17} />
          Login / Register
        </button>
      </header>

      <main className="guest-main">
        <div className="guest-status">
          <span className="guest-status-label">
            Guest Mode
          </span>

          <span>
            {document ? "PDF uploaded" : "No PDF uploaded"}
          </span>

          <span>
            {questionsRemaining} questions remaining
          </span>
        </div>

        <Outlet />
      </main>

      <footer className="guest-footer">
        <p>
          ResearchMate AI · Explore your documents with AI
        </p>

        <p>
          Your guest session is temporary. Create an account
          to save your research permanently.
        </p>
      </footer>
    </div>
  );
}

export default GuestLayout;
