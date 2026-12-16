
import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../services/supabase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load saved theme
  const [theme, setTheme] = useState(
    () => localStorage.getItem("researchMateTheme") || "light"
  );

  // Apply theme globally
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("researchMateTheme", theme);
  }, [theme]);

  useEffect(() => {
    const getSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (error) {
        console.error("Session error:", error.message);
      }

      setUser(data?.session?.user ?? null);
      setLoading(false);
    };

    getSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Update user profile in Supabase
  const updateProfile = async (fullName) => {
    const { data, error } = await supabase.auth.updateUser({
      data: {
        full_name: fullName,
      },
    });

    if (error) {
      throw error;
    }

    setUser(data.user);
    return data.user;
  };

const logout = async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw error;
  }

  setUser(null);
};

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        logout,
        updateProfile,
        theme,
        setTheme,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
