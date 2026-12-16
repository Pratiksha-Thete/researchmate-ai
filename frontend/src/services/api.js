
import axios from "axios";
import { supabase } from "./supabase";

const API = axios.create({
  baseURL: "http://127.0.0.1:8000/api",
});

// Automatically attach Supabase access token
API.interceptors.request.use(
  async (config) => {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error) {
      throw error;
    }

    if (session?.access_token) {
      config.headers.Authorization = `Bearer ${session.access_token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default API;
