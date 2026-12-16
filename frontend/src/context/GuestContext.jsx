
import {
  createContext,
  useContext,
  useState
} from "react";

import API from "../services/api";

const GuestContext = createContext(null);

export function GuestProvider({ children }) {
  const [sessionId, setSessionId] = useState(
    () => sessionStorage.getItem("guestSessionId") || null
  );

  const [document, setDocument] = useState(null);
  const [questionsRemaining, setQuestionsRemaining] = useState(3);
  const [conversation, setConversation] = useState([]);
  const [loading, setLoading] = useState(false);

  // Shared login popup state
  const [showLoginPopup, setShowLoginPopup] = useState(false);

  const openLoginPopup = () => setShowLoginPopup(true);
  const closeLoginPopup = () => setShowLoginPopup(false);

  const startGuestSession = async () => {
    setLoading(true);

    try {
      const response = await API.post("/guest/session");
      const newSessionId = response.data.session_id;

      sessionStorage.setItem("guestSessionId", newSessionId);

      setSessionId(newSessionId);
      setQuestionsRemaining(3);
      setDocument(null);
      setConversation([]);

      return newSessionId;
    } finally {
      setLoading(false);
    }
  };

  const uploadGuestDocument = async (
    file,
    activeSessionId = sessionId
  ) => {
    if (!activeSessionId) {
      throw new Error("Please start a guest session first.");
    }

    const formData = new FormData();
    formData.append("file", file);

    const response = await API.post(
      `/guest/upload?session_id=${encodeURIComponent(activeSessionId)}`,
      formData
    );

    setDocument(response.data);
    return response.data;
  };

  const askGuestQuestion = async (question) => {
    const activeSessionId =
      sessionId || sessionStorage.getItem("guestSessionId");

    if (!activeSessionId) {
      throw new Error("Guest session not found.");
    }

    const response = await API.post("/guest/ask", {
      session_id: activeSessionId,
      question
    });

    const data = response.data;

    if (data.limit_reached) {
      setQuestionsRemaining(0);
      return data;
    }

    setQuestionsRemaining(data.questions_remaining);

    setConversation((previous) => [
      ...previous,
      {
        role: "user",
        content: question
      },
      {
        role: "assistant",
        content: data.answer,
        citations: data.citations || []
      }
    ]);

    return data;
  };

  const transferGuestData = async () => {
    const storedSessionId =
      sessionId || sessionStorage.getItem("guestSessionId");

    if (!storedSessionId) {
      return null;
    }

    const response = await API.post("/guest/transfer", {
      session_id: storedSessionId
    });

    sessionStorage.removeItem("guestSessionId");

    setSessionId(null);
    setDocument(null);
    setQuestionsRemaining(3);
    setConversation([]);
    setShowLoginPopup(false);

    return response.data;
  };

  const clearGuestSession = () => {
    sessionStorage.removeItem("guestSessionId");

    setSessionId(null);
    setDocument(null);
    setQuestionsRemaining(3);
    setConversation([]);
    setShowLoginPopup(false);
  };

  return (
    <GuestContext.Provider
      value={{
        sessionId,
        document,
        questionsRemaining,
        conversation,
        loading,
        showLoginPopup,
        openLoginPopup,
        closeLoginPopup,
        startGuestSession,
        uploadGuestDocument,
        askGuestQuestion,
        transferGuestData,
        clearGuestSession
      }}
    >
      {children}
    </GuestContext.Provider>
  );
}

export function useGuest() {
  return useContext(GuestContext);
}
