
import { useEffect, useState, useRef } from "react";
import {
  Send,
  Bot,
  User,
  FileText,
  Plus,
  LoaderCircle,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Copy,
  Check,
  RefreshCw,
  Download,
} from "lucide-react";
import jsPDF from "jspdf";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useAuth } from "../context/AuthContext";
import API from "../services/api";
import "../styles/AskAI.css";
import ChatHistory from "../components/layout/ChatHistory";

function AskAI() {
  const { user, loading: authLoading } = useAuth();
  const USER_ID = user?.id;

  const [documents, setDocuments] = useState([]);
  const [selectedDocument, setSelectedDocument] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [error, setError] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [speakingMessage, setSpeakingMessage] = useState(null);

  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Load uploaded documents after authentication
  useEffect(() => {
    if (authLoading || !USER_ID) return;

    const fetchDocuments = async () => {
      try {
        const response = await API.get("/documents/", {
          params: { user_id: USER_ID },
        });

        setDocuments(response.data.documents || []);
      } catch (err) {
        console.error("Documents error:", err);
        setError("Unable to load your documents.");
      }
    };

    fetchDocuments();
  }, [USER_ID, authLoading]);

  // Scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  // Clean up microphone and speech
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }

      window.speechSynthesis?.cancel();
    };
  }, []);

  const handleStartListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError(
        "Speech recognition is not supported in this browser. Please use Google Chrome."
      );
      return;
    }

    setError("");

    const recognition = new SpeechRecognition();

    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setQuestion((prev) =>
        prev ? `${prev} ${transcript}` : transcript
      );
    };

    recognition.onerror = (event) => {
      setError(`Microphone error: ${event.error}`);
    };

    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleStopListening = () => {
    recognitionRef.current?.stop();
  };

  const handleSpeak = (text, index) => {
    if (!("speechSynthesis" in window)) {
      setError("Text-to-speech is not supported in this browser.");
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    utterance.lang = "en-IN";
    utterance.rate = 1;
    utterance.pitch = 1;

    utterance.onstart = () => setSpeakingMessage(index);
    utterance.onend = () => setSpeakingMessage(null);
    utterance.onerror = () => setSpeakingMessage(null);

    window.speechSynthesis.speak(utterance);
  };

  const handleStopSpeaking = () => {
    window.speechSynthesis.cancel();
    setSpeakingMessage(null);
  };

  const handleCopyAnswer = async (text, index) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMessage(index);

      setTimeout(() => setCopiedMessage(null), 2000);
    } catch (error) {
      console.error("Copy error:", error);
      setError("Unable to copy answer.");
    }
  };

  // Create new conversation
  const handleNewChat = async () => {
    if (!USER_ID) return;

    try {
      setLoading(true);
      setError("");

      const response = await API.post("/conversations/", null, {
        params: { user_id: USER_ID },
      });

      setConversationId(response.data.conversation.id);
      setMessages([]);
      setRefreshTrigger((previous) => previous + 1);
    } catch (err) {
      console.error("New conversation error:", err);
      setError("Unable to create a new conversation.");
    } finally {
      setLoading(false);
    }
  };

  // Load existing conversation
  const handleSelectConversation = async (selectedId) => {
    window.speechSynthesis?.cancel();
    setSpeakingMessage(null);

    try {
      setLoading(true);
      setError("");

      const response = await API.get(
        `/conversations/${selectedId}/messages`,
        {
          params: { user_id: USER_ID },
        }
      );

      setConversationId(selectedId);
      setMessages(response.data.messages || []);
    } catch (err) {
      console.error("Load conversation error:", err);
      setError("Unable to load conversation messages.");
    } finally {
      setLoading(false);
    }
  };

  // Send question to AI
  const handleSend = async (event) => {
    event.preventDefault();

    if (!question.trim()) return;

    if (!selectedDocument) {
      setError("Please select a document first.");
      return;
    }

    if (!USER_ID) {
      setError("Please log in again.");
      return;
    }

    const currentQuestion = question.trim();

    setQuestion("");
    setError("");

    setMessages((previous) => [
      ...previous,
      { role: "user", content: currentQuestion },
    ]);

    try {
      setLoading(true);

      let activeConversationId = conversationId;

      if (!activeConversationId) {
        const conversationResponse = await API.post(
          "/conversations/",
          null,
          { params: { user_id: USER_ID } }
        );

        activeConversationId =
          conversationResponse.data.conversation.id;

        setConversationId(activeConversationId);
      }

      const response = await API.get("/qa/ask", {
        params: {
          question: currentQuestion,
          user_id: USER_ID,
          document_id: selectedDocument,
          conversation_id: activeConversationId,
        },
      });

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: response.data.answer,
          citations: response.data.citations || [],
        },
      ]);

      setRefreshTrigger((previous) => previous + 1);
    } catch (err) {
      console.error("Ask AI error:", err);
      setError(
        err.response?.data?.detail || "Unable to get an AI response."
      );
    } finally {
      setLoading(false);
    }
  };

  // Regenerate answer
  const handleRegenerate = async (questionToRegenerate, messageIndex) => {
    if (!selectedDocument || !conversationId) {
      setError("Please select a document and conversation.");
      return;
    }

    try {
      setRegenerating(true);
      setError("");

      const response = await API.get("/qa/ask", {
        params: {
          question: questionToRegenerate,
          user_id: USER_ID,
          document_id: selectedDocument,
          conversation_id: conversationId,
        },
      });

      setMessages((previous) => {
        const updatedMessages = [...previous];

        updatedMessages[messageIndex] = {
          role: "assistant",
          content: response.data.answer,
          citations: response.data.citations || [],
        };

        return updatedMessages;
      });

      setRefreshTrigger((previous) => previous + 1);
    } catch (err) {
      console.error("Regenerate error:", err);
      setError(
        err.response?.data?.detail || "Unable to regenerate the answer."
      );
    } finally {
      setRegenerating(false);
    }
  };

  // Export conversation as PDF
  const handleExportPDF = () => {
    if (messages.length === 0) {
      setError("There are no messages to export.");
      return;
    }

    const doc = new jsPDF();

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    const margin = 15;
    const maxWidth = pageWidth - margin * 2;
    let y = 20;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("ResearchMate AI", margin, y);

    y += 10;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("Research Conversation", margin, y);

    y += 15;

    messages.forEach((message) => {
      const role =
        message.role === "user" ? "You" : "ResearchMate AI";

      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);

      if (y > pageHeight - margin) {
        doc.addPage();
        y = 20;
      }

      doc.text(role, margin, y);
      y += 7;

      const plainText = (message.content || "")
        .normalize("NFKC")
        .replace(/[【】]/g, "")
        .replace(/[‐‑‒–—]/g, "-")
        .replace(/[\u00A0\u202F\u2000-\u200B]/g, " ")
        .replace(/[\u0000-\u001F\u007F-\u009F]/g, " ")
        .replace(/[ \t]+/g, " ")
        .trim();

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);

      const paragraphs = plainText.split("\n");

      paragraphs.forEach((paragraph) => {
        const lines = doc.splitTextToSize(paragraph, maxWidth);

        lines.forEach((line) => {
          if (y > pageHeight - margin) {
            doc.addPage();
            y = 20;
          }

          doc.text(line, margin, y);
          y += 6;
        });
      });

      if (message.citations?.length > 0) {
        y += 3;

        if (y > pageHeight - margin) {
          doc.addPage();
          y = 20;
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text("Sources:", margin, y);
        y += 6;

        doc.setFont("helvetica", "normal");

        message.citations.forEach((citation) => {
          const source = `${citation.file_name || "Document"} - Page ${citation.page_number}`;
          const sourceLines = doc.splitTextToSize(source, maxWidth);

          sourceLines.forEach((line) => {
            if (y > pageHeight - margin) {
              doc.addPage();
              y = 20;
            }

            doc.text(line, margin, y);
            y += 6;
          });
        });
      }

      y += 10;
    });

    doc.save("ResearchMate-AI-Conversation.pdf");
  };

  return (
    <div className="ask-ai-page">
      <ChatHistory
        onSelectConversation={handleSelectConversation}
        activeConversationId={conversationId}
        onNewChat={handleNewChat}
        refreshTrigger={refreshTrigger}
      />

      <div className="ask-ai-main">
        <div className="ask-ai-heading">
          <div>
            <p>Ask questions about your uploaded research documents.</p>
          </div>

          <div className="ask-ai-heading-actions">
            <button
              className="export-pdf-button"
              onClick={handleExportPDF}
              disabled={
                messages.length === 0 || loading || regenerating
              }
              title="Export conversation as PDF"
            >
              <Download size={18} />
              Export PDF
            </button>

            <button
              className="new-chat-button"
              onClick={handleNewChat}
              disabled={loading}
            >
              <Plus size={18} />
              New Chat
            </button>
          </div>
        </div>

        <div className="chat-document-selector">
          <FileText size={19} />

          <select
            value={selectedDocument}
            onChange={(event) =>
              setSelectedDocument(event.target.value)
            }
            disabled={loading}
          >
            <option value="">Select a document</option>

            {documents.map((document) => (
              <option key={document.id} value={document.id}>
                {document.file_name}
              </option>
            ))}
          </select>
        </div>

        <div className="chat-container">
          <div className="chat-messages">
            {messages.length === 0 && (
              <div className="chat-welcome">
                <div className="chat-welcome-icon">
                  <Bot size={35} />
                </div>

                <h2>What would you like to research?</h2>

                <p>
                  Select a PDF and ask anything about its content.
                  I'll find relevant information and provide answers
                  with page citations.
                </p>
              </div>
            )}

            {messages.map((message, index) => (
              <div
                className={`chat-message ${message.role}`}
                key={index}
              >
                <div className="chat-avatar">
                  {message.role === "assistant" ? (
                    <Bot size={19} />
                  ) : (
                    <User size={19} />
                  )}
                </div>

                <div className="chat-message-content">
                  <strong>
                    {message.role === "assistant"
                      ? "ResearchMate AI"
                      : "You"}
                  </strong>

                  <div className="ai-answer-text">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {message.content}
                    </ReactMarkdown>

                    {message.role === "assistant" && (
                      <>
                        <button
                          type="button"
                          className="speak-button"
                          onClick={() =>
                            speakingMessage === index
                              ? handleStopSpeaking()
                              : handleSpeak(message.content, index)
                          }
                          title={
                            speakingMessage === index
                              ? "Stop speaking"
                              : "Listen to answer"
                          }
                        >
                          {speakingMessage === index ? (
                            <VolumeX size={18} />
                          ) : (
                            <Volume2 size={18} />
                          )}
                          {speakingMessage === index ? "Stop" : "Listen"}
                        </button>

                        <button
                          type="button"
                          className="copy-button"
                          onClick={() =>
                            handleCopyAnswer(message.content, index)
                          }
                          title="Copy AI answer"
                        >
                          {copiedMessage === index ? (
                            <Check size={18} />
                          ) : (
                            <Copy size={18} />
                          )}
                          {copiedMessage === index ? "Copied!" : "Copy"}
                        </button>

                        <button
                          type="button"
                          className="regenerate-button"
                          onClick={() =>
                            handleRegenerate(
                              messages[index - 1]?.content,
                              index
                            )
                          }
                          disabled={regenerating || loading}
                          title="Regenerate AI answer"
                        >
                          <RefreshCw size={16} />
                          {regenerating
                            ? "Regenerating..."
                            : "Regenerate"}
                        </button>
                      </>
                    )}
                  </div>

                  {message.citations?.length > 0 && (
                    <div className="chat-citations">
                      <strong>Sources:</strong>

                      {message.citations.map(
                        (citation, citationIndex) => (
                          <span key={citationIndex}>
                            {citation.file_name || "Document"} — Page{" "}
                            {citation.page_number}
                          </span>
                        )
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="ai-thinking">
                <LoaderCircle
                  size={19}
                  className="upload-spinner"
                />
                ResearchMate is thinking...
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {error && <p className="chat-error">{error}</p>}

          <form className="chat-input-area" onSubmit={handleSend}>
            <input
              type="text"
              placeholder="Ask a question about your document..."
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              disabled={loading}
            />

            <button
              type="button"
              className={`mic-button ${
                isListening ? "listening" : ""
              }`}
              onClick={
                isListening
                  ? handleStopListening
                  : handleStartListening
              }
              disabled={loading}
              title={
                isListening ? "Stop listening" : "Start voice input"
              }
            >
              {isListening ? (
                <MicOff size={19} />
              ) : (
                <Mic size={19} />
              )}
            </button>

            <button
              type="submit"
              disabled={loading || !question.trim()}
              title="Send question"
            >
              <Send size={19} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default AskAI;
