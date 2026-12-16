import { Link } from "react-router-dom";

function TryDemo() {
  return (
    <div className="try-demo-page">
      <h1>Try ResearchMate AI</h1>
      <p>Upload one PDF and ask questions about your document.</p>

      <Link to="/">Back to Home</Link>
    </div>
  );
}

export default TryDemo;