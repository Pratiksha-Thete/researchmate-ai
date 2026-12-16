
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UploadCloud,
  FileText,
  CheckCircle,
  AlertCircle
} from "lucide-react";

import { useGuest } from "../context/GuestContext";

import "../styles/GuestUpload.css";

function GuestUpload() {
  const navigate = useNavigate();

  const {
    sessionId,
    startGuestSession,
    uploadGuestDocument
  } = useGuest();

  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleFileChange = (event) => {
    const selectedFile = event.target.files[0];

    setError("");
    setSuccess("");

    if (!selectedFile) return;

    if (!selectedFile.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a PDF file.");
      setFile(null);
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError("PDF size must be less than 10 MB.");
      setFile(null);
      return;
    }

    setFile(selectedFile);
  };

  const handleUpload = async () => {
    if (!file) {
      setError("Please select a PDF file first.");
      return;
    }

    setUploading(true);
    setError("");
    setSuccess("");

    try {
      let currentSessionId = sessionId;

      if (!currentSessionId) {
        currentSessionId = await startGuestSession();
      }

      await uploadGuestDocument(file, currentSessionId);

      setSuccess("PDF uploaded and processed successfully!");

      setTimeout(() => {
        navigate("/try/ask");
      }, 1000);

    } catch (error) {
      setError(
        error.response?.data?.detail ||
        error.message ||
        "Unable to upload PDF. Please try again."
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="guest-upload-page">
      <div className="guest-upload-heading">
        <h1>Upload Your Research PDF</h1>
        <p>
          Upload a PDF document and let ResearchMate AI
          help you understand its contents.
        </p>
      </div>

      <div className="guest-upload-card">
        <div className="guest-upload-icon">
          <UploadCloud size={38} />
        </div>

        <h2>Upload your PDF</h2>

        <p className="guest-upload-description">
          Select one PDF document to get started.
        </p>

        <label
          htmlFor="guest-pdf"
          className="guest-file-label"
        >
          <UploadCloud size={20} />
          Choose PDF
        </label>

        <input
          id="guest-pdf"
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFileChange}
          hidden
        />

        {file && (
          <div className="guest-selected-file">
            <FileText size={22} />

            <div>
              <strong>{file.name}</strong>
              <span>
                {(file.size / (1024 * 1024)).toFixed(2)} MB
              </span>
            </div>
          </div>
        )}

        <div className="guest-upload-info">
          <span>PDF format only</span>
          <span>Maximum size: 10 MB</span>
          <span>One document per guest session</span>
        </div>

        {error && (
          <div className="guest-upload-message error">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {success && (
          <div className="guest-upload-message success">
            <CheckCircle size={18} />
            {success}
          </div>
        )}

        <button
          className="guest-upload-submit"
          onClick={handleUpload}
          disabled={!file || uploading}
        >
          {uploading ? "Uploading and Processing..." : "Upload PDF"}
        </button>
      </div>
    </div>
  );
}

export default GuestUpload;
