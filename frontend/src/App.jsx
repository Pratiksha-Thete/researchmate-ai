
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import MainLayout from "./components/layout/MainLayout";
import GuestLayout from "./components/layout/GuestLayout";

import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import UploadDocument from "./pages/UploadDocument";
import MyDocuments from "./pages/MyDocuments";
import AskAI from "./pages/AskAI";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Settings from "./pages/Settings";
import ResetPassword from "./pages/ResetPassword";

import GuestUpload from "./pages/GuestUpload";
import GuestAskAI from "./pages/GuestAskAI";

import { useAuth } from "./context/AuthContext";
import { GuestProvider } from "./context/GuestContext";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  // Redirect logged-out users to the public homepage
  if (!user) {
    return <Navigate to="/" replace />;
  }

  return children;
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  return user ? <Navigate to="/dashboard" replace /> : children;
}

function App() {
  return (
    <BrowserRouter>
      <GuestProvider>
        <Routes>
          {/* Public Homepage */}
          <Route path="/" element={<Home />} />

          {/* Authentication */}
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />

          <Route
            path="/register"
            element={
              <PublicRoute>
                <Register />
              </PublicRoute>
            }
          />

          {/* Password Recovery */}
          <Route
            path="/reset-password"
            element={<ResetPassword />}
          />

          {/* Guest Pages */}
          <Route path="/try" element={<GuestLayout />}>
            <Route
              index
              element={<Navigate to="/try/upload" replace />}
            />
            <Route path="upload" element={<GuestUpload />} />
            <Route path="ask" element={<GuestAskAI />} />
          </Route>

          {/* Registered User Dashboard */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="upload" element={<UploadDocument />} />
            <Route path="documents" element={<MyDocuments />} />
            <Route path="ask" element={<AskAI />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          {/* Unknown Routes */}
          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>
      </GuestProvider>
    </BrowserRouter>
  );
}

export default App;
