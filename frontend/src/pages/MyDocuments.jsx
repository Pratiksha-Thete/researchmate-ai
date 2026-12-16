
import { useEffect, useState } from "react";
import {
  FileText,
  RefreshCw,
  Download,
  Trash2,
  Sparkles,
  LoaderCircle,
  X,
  GitCompareArrows,
} from "lucide-react";

import "../styles/Documents.css";
import API from "../services/api";
import jsPDF from "jspdf";
import { useAuth } from "../context/AuthContext";

function formatContent(value, indent = 0) {
  if (value === null || value === undefined) return "";

  if (typeof value === "string") return value;

  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === "object" && item !== null) {
          return formatContent(item, indent + 1);
        }
        return `${"  ".repeat(indent)}• ${item}`;
      })
      .join("\n");
  }

  if (typeof value === "object") {
    return Object.entries(value)
      .map(([key, item]) => {
        const heading = key
          .replace(/_/g, " ")
          .replace(/\b\w/g, (letter) => letter.toUpperCase());

        return `${"  ".repeat(indent)}${heading}:\n${formatContent(
          item,
          indent + 1
        )}`;
      })
      .join("\n\n");
  }

  return String(value);
}

function downloadTXT(fileName, content) {
  const blob = new Blob([content], {
    type: "text/plain;charset=utf-8",
  });

  const url = URL.createObjectURL(blob);
  const link = window.document.createElement("a");

  link.href = url;
  link.download = fileName;

  window.document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

function downloadPDF(title, fileName, details, content) {
  const pdf = new jsPDF();

  const margin = 15;
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const maxWidth = pageWidth - margin * 2;

  let y = 20;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(19);
  pdf.text(title, margin, y);

  y += 15;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);

  details.forEach((detail) => {
    const lines = pdf.splitTextToSize(detail, maxWidth);

    lines.forEach((line) => {
      if (y > pageHeight - margin) {
        pdf.addPage();
        y = 20;
      }

      pdf.text(line, margin, y);
      y += 7;
    });
  });

  y += 5;

  pdf.setDrawColor(200);
  pdf.line(margin, y, pageWidth - margin, y);

  y += 10;

  const paragraphs = String(content).split("\n");

  paragraphs.forEach((paragraph) => {
    const trimmed = paragraph.trim();

    if (!trimmed) {
      y += 3;
      return;
    }

    const isHeading =
      trimmed.startsWith("#") ||
      (trimmed.endsWith(":") && trimmed.length < 70);

    const cleanText = trimmed.replace(/^#+\s*/, "");

    pdf.setFont("helvetica", isHeading ? "bold" : "normal");
    pdf.setFontSize(isHeading ? 13 : 11);

    const lines = pdf.splitTextToSize(cleanText, maxWidth);

    lines.forEach((line) => {
      if (y > pageHeight - margin) {
        pdf.addPage();
        y = 20;
      }

      pdf.text(line, margin, y);
      y += 6;
    });

    y += isHeading ? 3 : 1;
  });

  pdf.save(fileName);
}

function MyDocuments() {
  const { user, loading: authLoading } = useAuth();
  const USER_ID = user?.id;

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState("");
  const [summary, setSummary] = useState(null);

  const [selectedDocuments, setSelectedDocuments] = useState([]);
  const [comparison, setComparison] = useState(null);

  // Fetch authenticated user's documents
  const fetchDocuments = async () => {
    if (!USER_ID) return;

    try {
      setLoading(true);
      setError("");

      const response = await API.get("/documents/", {
        params: { user_id: USER_ID },
      });

      setDocuments(response.data.documents || []);
    } catch (err) {
      console.error("Fetch documents error:", err);
      setError(
        err.response?.data?.detail ||
        "Unable to load documents. Please try again."
      );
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

    fetchDocuments();
  }, [USER_ID, authLoading]);

  const handleSelectDocument = (documentId) => {
    setSelectedDocuments((previous) => {
      if (previous.includes(documentId)) {
        return previous.filter((id) => id !== documentId);
      }

      if (previous.length >= 2) {
        alert("You can select only two documents.");
        return previous;
      }

      return [...previous, documentId];
    });
  };

  const handleCompare = async () => {
    if (selectedDocuments.length !== 2) {
      alert("Please select exactly two documents.");
      return;
    }

    try {
      setActionLoading("compare");
      setComparison(null);

      const response = await API.get("/documents/compare", {
        params: {
          document1_id: selectedDocuments[0],
          document2_id: selectedDocuments[1],
        },
      });

      setComparison(response.data);
    } catch (err) {
      console.error("Document comparison error:", err);

      alert(
        err.response?.data?.detail ||
        "Unable to compare documents. Please try again."
      );
    } finally {
      setActionLoading("");
    }
  };

  const handleDownload = async (document) => {
    try {
      setActionLoading(`download-${document.id}`);

      const response = await API.get(
        `/documents/${document.id}/download`
      );

      const link = window.document.createElement("a");
      link.href = response.data.download_url;
      link.download = document.file_name;
      link.target = "_blank";

      window.document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error("Download error:", err);
      alert("Unable to download PDF.");
    } finally {
      setActionLoading("");
    }
  };

  const handleSummary = async (document) => {
    try {
      setActionLoading(`summary-${document.id}`);
      setSummary(null);

      const response = await API.get(
        `/documents/${document.id}/summary`
      );

      setSummary({
        fileName: document.file_name,
        content: formatContent(response.data.summary),
      });
    } catch (err) {
      console.error("Summary error:", err);
      alert("Unable to generate summary.");
    } finally {
      setActionLoading("");
    }
  };

  const handleDownloadSummary = async (document, format) => {
    try {
      setActionLoading(`download-summary-${document.id}`);

      const response = await API.get(
        `/documents/${document.id}/summary`
      );

      const summaryText = formatContent(response.data.summary);

      const content = `RESEARCHMATE AI

AI DOCUMENT SUMMARY

Document: ${document.file_name}

----------------------------------------

${summaryText}
`;

      if (format === "pdf") {
        downloadPDF(
          "AI Document Summary",
          `${document.file_name.replace(/\.pdf$/i, "")}-Summary.pdf`,
          [`Document: ${document.file_name}`],
          summaryText
        );
      } else {
        downloadTXT(
          `${document.file_name.replace(/\.pdf$/i, "")}-Summary.txt`,
          content
        );
      }
    } catch (err) {
      console.error("Summary download error:", err);
      alert("Unable to download document summary.");
    } finally {
      setActionLoading("");
    }
  };

  const handleDownloadComparison = (format) => {
    if (!comparison) return;

    const comparisonText = formatContent(comparison.comparison);

    const content = `RESEARCHMATE AI

DOCUMENT COMPARISON

Document 1: ${comparison.document1.file_name}
Document 2: ${comparison.document2.file_name}

----------------------------------------

${comparisonText}
`;

    if (format === "pdf") {
      downloadPDF(
        "AI Document Comparison",
        "ResearchMate-Document-Comparison.pdf",
        [
          `Document 1: ${comparison.document1.file_name}`,
          `Document 2: ${comparison.document2.file_name}`,
        ],
        comparisonText
      );
    } else {
      downloadTXT(
        "ResearchMate-Document-Comparison.txt",
        content
      );
    }
  };

  const handleDelete = async (document) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${document.file_name}"?`
    );

    if (!confirmed) return;

    try {
      setActionLoading(`delete-${document.id}`);

      await API.delete(`/documents/${document.id}`);

      setDocuments((previous) =>
        previous.filter((item) => item.id !== document.id)
      );

      setSelectedDocuments((previous) =>
        previous.filter((id) => id !== document.id)
      );

      alert("Document deleted successfully!");
    } catch (err) {
      console.error("Delete error:", err);
      alert("Unable to delete document.");
    } finally {
      setActionLoading("");
    }
  };

  return (
    <div className="documents-page">
      <div className="documents-heading">
        <div>
          <p>Manage your uploaded research documents.</p>
        </div>

        <button
          onClick={fetchDocuments}
          disabled={loading || actionLoading !== "" || !USER_ID}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {!loading && documents.length >= 2 && (
        <div className="compare-documents-section">
          <div>
            <h3>Compare Documents</h3>
            <p>
              Select two documents to discover similarities and differences.
            </p>
            <span>{selectedDocuments.length} of 2 selected</span>
          </div>

          <button
            onClick={handleCompare}
            disabled={selectedDocuments.length !== 2 || actionLoading !== ""}
          >
            {actionLoading === "compare" ? (
              <LoaderCircle size={17} className="upload-spinner" />
            ) : (
              <GitCompareArrows size={17} />
            )}

            {actionLoading === "compare"
              ? "Comparing..."
              : "Compare Documents"}
          </button>
        </div>
      )}

      {authLoading || loading ? (
        <p>Loading documents...</p>
      ) : error ? (
        <p>{error}</p>
      ) : !USER_ID ? (
        <p>Please log in to view your documents.</p>
      ) : documents.length === 0 ? (
        <div className="empty-documents">
          <FileText size={40} />
          <h3>No documents uploaded yet</h3>
          <p>Upload a PDF to start your research.</p>
        </div>
      ) : (
        <div className="documents-list">
          {documents.map((document) => (
            <div className="document-card" key={document.id}>
              <FileText size={28} />

              <div className="document-details">
                <h3>{document.file_name}</h3>
                <p>{document.page_count} pages</p>
                <span>{document.status}</span>

                <label className="compare-checkbox">
                  <input
                    type="checkbox"
                    checked={selectedDocuments.includes(document.id)}
                    onChange={() => handleSelectDocument(document.id)}
                    disabled={
                      actionLoading !== "" ||
                      (selectedDocuments.length === 2 &&
                        !selectedDocuments.includes(document.id))
                    }
                  />
                  Select for comparison
                </label>

                <div className="document-actions">
                  <button
                    onClick={() => handleDownload(document)}
                    disabled={actionLoading !== ""}
                    title="Download original PDF"
                  >
                    {actionLoading === `download-${document.id}` ? (
                      <LoaderCircle size={16} className="upload-spinner" />
                    ) : (
                      <Download size={16} />
                    )}
                    Download
                  </button>

                  <button
                    onClick={() => handleSummary(document)}
                    disabled={actionLoading !== ""}
                    title="Generate AI Summary"
                  >
                    {actionLoading === `summary-${document.id}` ? (
                      <LoaderCircle size={16} className="upload-spinner" />
                    ) : (
                      <Sparkles size={16} />
                    )}
                    AI Summary
                  </button>

                  <div className="download-dropdown">
                    <button
                      className="download-dropdown-trigger"
                      disabled={actionLoading !== ""}
                      title="Download AI Summary"
                    >
                      {actionLoading === `download-summary-${document.id}` ? (
                        <LoaderCircle size={16} className="upload-spinner" />
                      ) : (
                        <Download size={16} />
                      )}
                      Download Summary
                    </button>

                    <div className="download-dropdown-menu">
                      <button
                        onClick={() =>
                          handleDownloadSummary(document, "txt")
                        }
                        disabled={actionLoading !== ""}
                      >
                        <FileText size={15} />
                        Download TXT
                      </button>

                      <button
                        onClick={() =>
                          handleDownloadSummary(document, "pdf")
                        }
                        disabled={actionLoading !== ""}
                      >
                        <FileText size={15} />
                        Download PDF
                      </button>
                    </div>
                  </div>

                  <button
                    className="delete-document-button"
                    onClick={() => handleDelete(document)}
                    disabled={actionLoading !== ""}
                    title="Delete document"
                  >
                    {actionLoading === `delete-${document.id}` ? (
                      <LoaderCircle size={16} className="upload-spinner" />
                    ) : (
                      <Trash2 size={16} />
                    )}
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {summary && (
        <div className="summary-overlay">
          <div className="summary-modal">
            <button
              className="summary-close"
              onClick={() => setSummary(null)}
              aria-label="Close summary"
            >
              <X size={21} />
            </button>

            <h2>
              <Sparkles size={22} />
              AI Document Summary
            </h2>

            <h4>{summary.fileName}</h4>

            <div className="summary-content">
              {summary.content}
            </div>
          </div>
        </div>
      )}

      {comparison && (
        <div className="summary-overlay">
          <div className="summary-modal comparison-modal">
            <button
              className="summary-close"
              onClick={() => setComparison(null)}
              aria-label="Close comparison"
            >
              <X size={21} />
            </button>

            <h2>
              <GitCompareArrows size={22} />
              AI Document Comparison
            </h2>

            <div className="comparison-document-names">
              <p>
                <strong>Document 1:</strong>{" "}
                {comparison.document1.file_name}
              </p>

              <p>
                <strong>Document 2:</strong>{" "}
                {comparison.document2.file_name}
              </p>
            </div>

            <div className="summary-content comparison-result">
              {formatContent(comparison.comparison)}
            </div>

            <div className="download-dropdown comparison-download-dropdown">
              <button className="download-dropdown-trigger">
                <Download size={17} />
                Download Comparison
              </button>

              <div className="download-dropdown-menu">
                <button onClick={() => handleDownloadComparison("txt")}>
                  <FileText size={15} />
                  Download TXT
                </button>

                <button onClick={() => handleDownloadComparison("pdf")}>
                  <FileText size={15} />
                  Download PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MyDocuments;
