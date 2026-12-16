
import axios from "axios";
import { supabase } from "./supabase";

const API = axios.create({
  baseURL: "https://researchmate-ai-backend.vercel.app/api",
});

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
