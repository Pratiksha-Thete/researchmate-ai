
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  FileText,
  MessageSquare,
  Brain,
  Upload,
  ArrowRight,
  Clock,
  Sparkles,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import API from "../services/api";
import "../styles/Dashboard.css";

function Dashboard() {
  const [dashboardData, setDashboardData] = useState({
    stats: {
      total_documents: 0,
      ai_questions: 0,
      ai_summaries: 0,
    },
    weekly_activity: [],
    recent_activity: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const pieData = [
    {
      name: "Document Uploads",
      value: dashboardData.weekly_activity.reduce(
        (total, day) => total + Number(day.uploads || 0),
        0
      ),
    },
    {
      name: "AI Questions",
      value: dashboardData.weekly_activity.reduce(
        (total, day) => total + Number(day.questions || 0),
        0
      ),
    },
  ];

  const pieColors = ["#3984D6", "#9868D8"];

  const totalActivity = pieData.reduce(
    (total, item) => total + item.value,
    0
  );

  // Fetch dashboard data
  useEffect(() => {
    let isMounted = true;

    const fetchDashboardData = async () => {
      try {
        const response = await API.get("/dashboard/stats");

        if (isMounted) {
          setDashboardData(response.data);
          setError("");
        }
      } catch (error) {
        console.error(
          "Dashboard API error:",
          error.response?.data || error.message
        );

        if (isMounted) {
          setError(
            error.response?.data?.detail ||
              "Unable to load dashboard data."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchDashboardData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Dashboard statistics
  const stats = [
    {
      title: "Total Documents",
      value: dashboardData.stats.total_documents,
      description: "PDFs uploaded",
      icon: FileText,
      color: "blue",
    },
    {
      title: "AI Questions",
      value: dashboardData.stats.ai_questions,
      description: "Questions asked",
      icon: MessageSquare,
      color: "purple",
    },
    {
      title: "AI Summaries",
      value: dashboardData.stats.ai_summaries,
      description: "Documents summarized",
      icon: Brain,
      color: "orange",
    },
  ];

  // Format activity date
  const formatDate = (date) => {
    if (!date) return "Recently";

    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="dashboard">
      <section className="welcome-section">
        <div>
          <span className="welcome-tag">
            <Sparkles size={15} /> AI POWERED WORKSPACE
          </span>

          <h1>Welcome to ResearchMate AI</h1>

          <p>
            Your intelligent research companion. Upload documents,
            explore information, and get answers with AI.
          </p>
        </div>

        <div className="welcome-icon">
          <Brain size={75} />
        </div>
      </section>

      {/* Dashboard Statistics */}
      <section className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="stat-card" key={stat.title}>
              <div className={`stat-icon ${stat.color}`}>
                <Icon size={23} />
              </div>

              <div>
                <p>{stat.title}</p>

                <h2>
                  {loading ? "..." : error ? "—" : stat.value}
                </h2>

                <span>{stat.description}</span>
              </div>
            </div>
          );
        })}
      </section>

      {error && (
        <p className="dashboard-error">{error}</p>
      )}

      {/* Quick Actions */}
      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <h2>Get Started</h2>
            <p>Choose what you want to do today.</p>
          </div>
        </div>

        <div className="quick-actions">
          <div className="action-card">
            <div className="action-icon upload">
              <Upload size={25} />
            </div>

            <h3>Upload Documents</h3>

            <p>
              Upload your PDF files and let AI understand their content.
            </p>

            <Link to="/upload">
              Upload PDF <ArrowRight size={16} />
            </Link>
          </div>

          <div className="action-card">
            <div className="action-icon ask">
              <MessageSquare size={25} />
            </div>

            <h3>Ask AI</h3>

            <p>
              Ask questions and get intelligent answers from your documents.
            </p>

            <Link to="/ask">
              Start Asking <ArrowRight size={16} />
            </Link>
          </div>

          <div className="action-card">
            <div className="action-icon library">
              <FileText size={25} />
            </div>

            <h3>My Documents</h3>

            <p>
              Browse, manage, summarize, and compare your uploaded PDFs.
            </p>

            <Link to="/documents">
              View Documents <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Analytics */}
      <div className="analytics-grid">
        {/* Weekly Research Activity */}
        <section className="dashboard-section analytics-section">
          <div className="section-heading">
            <div>
              <h2>Weekly Research Activity</h2>
              <p>Track your document uploads and AI questions.</p>
            </div>
          </div>

          <div className="chart-container">
            {loading ? (
              <p>Loading chart...</p>
            ) : error ? (
              <p>Unable to load activity chart.</p>
            ) : (
              <div style={{ width: "100%", overflowX: "auto" }}>
                <BarChart
                  width={650}
                  height={300}
                  data={dashboardData.weekly_activity}
                  margin={{
                    top: 15,
                    right: 20,
                    left: 0,
                    bottom: 5,
                  }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis dataKey="day" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />

                  <Bar
                    dataKey="uploads"
                    name="Document Uploads"
                    fill="#3984D6"
                    radius={[5, 5, 0, 0]}
                  />

                  <Bar
                    dataKey="questions"
                    name="AI Questions"
                    fill="#9868D8"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </div>
            )}
          </div>
        </section>

        {/* Research Activity Distribution */}
        <section className="dashboard-section analytics-section">
          <div className="section-heading">
            <div>
              <h2>Research Activity Distribution</h2>
              <p>Compare your document uploads and AI questions.</p>
            </div>
          </div>

          <div className="chart-container pie-chart-container">
            {loading ? (
              <p>Loading chart...</p>
            ) : error ? (
              <p>Unable to load activity chart.</p>
            ) : totalActivity === 0 ? (
              <p>No research activity available yet.</p>
            ) : (
              <PieChart width={400} height={300}>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  innerRadius={55}
                  paddingAngle={4}
                  label
                >
                  {pieData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={pieColors[index]}
                    />
                  ))}
                </Pie>

                <Tooltip />
                <Legend />
              </PieChart>
            )}
          </div>
        </section>
      </div>

      {/* Recent Activity */}
      <section className="recent-section">
        <div className="section-heading">
          <div>
            <h2>Recent Activity</h2>
            <p>Your latest research activity will appear here.</p>
          </div>

          <Clock size={21} />
        </div>

        {loading ? (
          <div className="empty-activity">
            <p>Loading recent activity...</p>
          </div>
        ) : error ? (
          <div className="empty-activity">
            <h3>Unable to load activity</h3>
            <p>Please refresh the page and try again.</p>
          </div>
        ) : dashboardData.recent_activity.length > 0 ? (
          <div className="activity-list">
            {dashboardData.recent_activity.map((activity, index) => {
              const isDocument = activity.type === "document";
              const Icon = isDocument ? FileText : MessageSquare;

              return (
                <div
                  className="activity-item"
                  key={`${activity.type}-${index}`}
                >
                  <div
                    className={`activity-icon ${
                      isDocument ? "upload" : "ask"
                    }`}
                  >
                    <Icon size={20} />
                  </div>

                  <div className="activity-details">
                    <h3>{activity.title}</h3>
                    <p>{activity.description}</p>
                  </div>

                  <span className="activity-date">
                    {formatDate(activity.created_at)}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="empty-activity">
            <div className="empty-icon">
              <Clock size={28} />
            </div>

            <h3>No recent activity</h3>

            <p>
              Upload your first PDF to get started with ResearchMate AI.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

export default Dashboard;
