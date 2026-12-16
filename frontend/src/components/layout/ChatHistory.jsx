
import { useEffect, useState } from "react";
import {
  MessageSquare,
  Plus,
  RefreshCw,
  Clock,
  Pencil,
  Trash2,
} from "lucide-react";

import API from "../../services/api";
import "../../styles/ChatHistory.css";
import { useAuth } from "../../context/AuthContext";

function ChatHistory({
  onSelectConversation,
  activeConversationId,
  onNewChat,
  refreshTrigger,
}) {
  const { user, loading: authLoading } = useAuth();
  const USER_ID = user?.id;

  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch conversation history
  const fetchConversations = async () => {
    if (!USER_ID) return;

    try {
      setLoading(true);
      setError("");

      const response = await API.get("/conversations/", {
        params: {
          user_id: USER_ID,
        },
      });

      setConversations(response.data.conversations || []);
    } catch (err) {
      console.error(
        "Conversation history error:",
        err.response?.data || err.message
      );

      setError("Unable to load chat history.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;

    if (!USER_ID) {
      setLoading(false);
      return;
    }

    fetchConversations();
  }, [refreshTrigger, USER_ID, authLoading]);

  // Rename conversation
  const handleRename = async (conversation) => {
    const newTitle = window.prompt(
      "Enter a new conversation title:",
      conversation.title
    );

    if (!newTitle || !newTitle.trim()) return;

    try {
      const response = await API.put(
        `/conversations/${conversation.id}`,
        {
          user_id: USER_ID,
          title: newTitle.trim(),
        }
      );

      setConversations((previous) =>
        previous.map((item) =>
          item.id === conversation.id
            ? response.data.conversation
            : item
        )
      );
    } catch (err) {
      console.error(
        "Rename error:",
        err.response?.data || err.message
      );

      alert("Unable to rename conversation.");
    }
  };

  // Delete conversation
  const handleDelete = async (conversation) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${conversation.title}"?`
    );

    if (!confirmed) return;

    try {
      await API.delete(
        `/conversations/${conversation.id}`,
        {
          params: {
            user_id: USER_ID,
          },
        }
      );

      setConversations((previous) =>
        previous.filter((item) => item.id !== conversation.id)
      );

      if (activeConversationId === conversation.id) {
        onNewChat();
      }

      alert("Conversation deleted successfully!");
    } catch (err) {
      console.error(
        "Delete conversation error:",
        err.response?.data || err.message
      );

      alert("Unable to delete conversation.");
    }
  };

  return (
    <div className="chat-history">
      <div className="chat-history-heading">
        <h3>Chat History</h3>

        <button
          onClick={fetchConversations}
          title="Refresh history"
          disabled={loading || !USER_ID}
        >
          <RefreshCw size={16} />
        </button>
      </div>

      <button
        className="history-new-chat"
        onClick={onNewChat}
        disabled={!USER_ID || authLoading}
      >
        <Plus size={17} />
        New Conversation
      </button>

      <div className="history-list">
        {authLoading || loading ? (
          <p className="history-message">
            Loading conversations...
          </p>
        ) : !USER_ID ? (
          <p className="history-message">
            Please log in to view conversations.
          </p>
        ) : error ? (
          <p className="history-error">{error}</p>
        ) : conversations.length === 0 ? (
          <p className="history-message">
            No previous conversations yet.
          </p>
        ) : (
          conversations.map((conversation) => (
            <div
              className="history-item-row"
              key={conversation.id}
            >
              <button
                className={`history-item ${
                  activeConversationId === conversation.id
                    ? "active"
                    : ""
                }`}
                onClick={() =>
                  onSelectConversation(conversation.id)
                }
              >
                <MessageSquare size={17} />

                <div className="history-item-content">
                  <span>{conversation.title}</span>

                  <small>
                    <Clock size={12} />
                    {new Date(
                      conversation.updated_at ||
                      conversation.created_at
                    ).toLocaleDateString()}
                  </small>
                </div>
              </button>

              <button
                className="history-action-button"
                onClick={() => handleRename(conversation)}
                title="Rename conversation"
              >
                <Pencil size={15} />
              </button>

              <button
                className="history-action-button delete-history-button"
                onClick={() => handleDelete(conversation)}
                title="Delete conversation"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default ChatHistory;
