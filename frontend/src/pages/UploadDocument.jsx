
import { useState } from "react";
import {
  UploadCloud,
  FileText,
  X,
  CheckCircle,
  LoaderCircle,
} from "lucide-react";

import API from "../services/api";
import { supabase } from "../services/supabase";

import "../styles/UploadDocument.css";

function UploadDocument() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [uploadResult, setUploadResult] = useState(null);

  const handleFile = (file) => {
    setMessage("");
    setError("");
    setUploadResult(null);

    if (!file) return;

    if (
      file.type !== "application/pdf" ||
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setError("Please select a valid PDF file.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("File size must be less than 10 MB.");
      return;
    }

    setSelectedFile(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    handleFile(event.dataTransfer.files[0]);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError("Please select a PDF file first.");
      return;
    }

    setUploading(true);
    setError("");
    setMessage("");
    setUploadResult(null);

    try {
      // Get the currently logged-in user
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        throw new Error("Please log in before uploading a document.");
      }

      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await API.post(
        `/documents/upload?user_id=${encodeURIComponent(user.id)}`,
        formData
      );

      setUploadResult(response.data);
      setMessage("PDF uploaded and processed successfully!");
      setSelectedFile(null);

    } catch (err) {
      console.error("Upload error:", err.response?.data || err);

      const detail = err.response?.data?.detail;

      if (Array.isArray(detail)) {
        setError(
          detail
            .map((item) => `${item.loc?.join(" → ")}: ${item.msg}`)
            .join(" | ")
        );
      } else if (typeof detail === "string") {
        setError(detail);
      } else {
        setError(
          err.message || "Upload failed. Please check your backend connection."
        );
      }

    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="upload-page">
      <div className="upload-heading">
        <p>Upload PDF files to start researching with AI.</p>
      </div>

      <div
        className={`upload-dropzone ${dragging ? "dragging" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <input
          type="file"
          accept=".pdf,application/pdf"
          id="pdf-upload"
          hidden
          disabled={uploading}
          onChange={(event) => {
            handleFile(event.target.files[0]);
            event.target.value = "";
          }}
        />

        <label htmlFor="pdf-upload" className="upload-label">
          <div className="upload-cloud-icon">
            <UploadCloud size={40} />
          </div>

          <h2>Drag and drop your PDF here</h2>
          <p>or click below to browse files</p>

          <span className="browse-button">Browse Files</span>
        </label>

        <div className="upload-info">
          <span>PDF files only</span>
          <span>Maximum size: 10 MB</span>
        </div>
      </div>

      {selectedFile && (
        <div className="selected-file-card">
          <div className="selected-file-icon">
            <FileText size={25} />
          </div>

          <div className="selected-file-info">
            <h4>{selectedFile.name}</h4>
            <p>
              {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
            </p>
          </div>

          <CheckCircle size={21} color="#16a36a" />

          <button
            className="remove-file-button"
            onClick={() => setSelectedFile(null)}
            disabled={uploading}
            aria-label="Remove selected file"
          >
            <X size={19} />
          </button>
        </div>
      )}

      {selectedFile && (
        <button
          className="upload-submit-button"
          onClick={handleUpload}
          disabled={uploading}
        >
          {uploading ? (
            <>
              <LoaderCircle size={18} className="upload-spinner" />
              Processing PDF...
            </>
          ) : (
            <>
              <UploadCloud size={18} />
              Upload PDF
            </>
          )}
        </button>
      )}

      {message && (
        <div className="upload-success-message">
          <CheckCircle size={19} />
          {message}
        </div>
      )}

      {error && (
        <div className="upload-error-message">
          {error}
        </div>
      )}

      {uploadResult && (
        <div className="upload-result-card">
          <h3>Upload Details</h3>
          <p><strong>File:</strong> {uploadResult.file_name}</p>
          <p><strong>Pages:</strong> {uploadResult.total_pages}</p>
          <p><strong>Chunks:</strong> {uploadResult.total_chunks}</p>
          <p><strong>Status:</strong> {uploadResult.status}</p>
        </div>
      )}

      <div className="upload-note">
        <h3>What happens after uploading?</h3>
        <ul>
          <li>Your PDF text will be extracted automatically.</li>
          <li>AI will divide the document into searchable chunks.</li>
          <li>Embeddings will be generated for semantic search.</li>
          <li>You can ask questions and generate summaries.</li>
        </ul>
      </div>
    </div>
  );
}

export default UploadDocument;
