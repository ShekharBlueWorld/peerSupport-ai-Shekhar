import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API_BASE = "http://localhost:3001";

const moodOptions = [
  "Very positive",
  "Positive",
  "Neutral",
  "Stressed",
  "Low",
  "Overwhelmed",
  "Concerned about safety",
];

const moodSourceOptions = [
  "Patient-reported",
  "Peer-observed",
  "Both",
];

const supportTypeOptions = [
  "Community Peer Support",
  "Forensic Peer Support",
  "Substance Use Recovery",
  "Senior Living Support",
];

const progressSteps = [
  "Understanding the visit",
  "Connecting to patient goals",
  "Identifying strengths and barriers",
  "Reviewing support options",
  "Preparing peer-support insights",
];

const wellnessLegend = [
  {
    range: "80–100",
    label: "Stable",
    className: "stable",
  },
  {
    range: "60–79",
    label: "Monitor",
    className: "monitor",
  },
  {
    range: "40–59",
    label: "Needs Attention",
    className: "attention",
  },
  {
    range: "0–39",
    label: "Human Review Recommended",
    className: "review",
  },
];

function Icon({ name, size = 22 }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  const icons = {
    person: (
      <svg {...common}>
        <circle cx="12" cy="7" r="4" />
        <path d="M4.5 21c.8-5 3.4-7.5 7.5-7.5S18.7 16 19.5 21" />
      </svg>
    ),

    people: (
      <svg {...common}>
        <circle cx="9" cy="8" r="3" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M3 20c.6-4.4 2.7-6.6 6-6.6s5.4 2.2 6 6.6" />
        <path d="M15 14.5c3.2 0 5.1 1.8 5.7 5.5" />
      </svg>
    ),

    calendar: (
      <svg {...common}>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M8 3v4M16 3v4M3 10h18" />
        <path d="M8 14h2M14 14h2M8 18h2" />
      </svg>
    ),

    clipboard: (
      <svg {...common}>
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <path d="M9 4.5V3h6v1.5" />
        <path d="M8.5 10h7M8.5 14h7M8.5 18h4" />
      </svg>
    ),

    heart: (
      <svg {...common}>
        <path d="M20.5 8.8c0 5.2-8.5 10.2-8.5 10.2S3.5 14 3.5 8.8A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 8.5 1.2Z" />
      </svg>
    ),

    target: (
      <svg {...common}>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1.5" />
        <path d="m14 10 6-6M17 4h3v3" />
      </svg>
    ),

    shield: (
      <svg {...common}>
        <path d="M12 3 20 6v5c0 5.2-3.2 8.4-8 10-4.8-1.6-8-4.8-8-10V6l8-3Z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),

    strength: (
      <svg {...common}>
        <path d="M7 14c1-4 3-6 6-6 3.5 0 5.5 2.6 5.5 6.5V19H6c-2 0-3-1-3-3 0-1.5 1-2 2-2h2Z" />
        <path d="M12 8V4M9.5 5.5 12 3l2.5 2.5" />
      </svg>
    ),

    barrier: (
      <svg {...common}>
        <path d="M4 19 12 4l8 15H4Z" />
        <path d="M12 9v4M12 16h.01" />
      </svg>
    ),

    next: (
      <svg {...common}>
        <rect x="4" y="4" width="16" height="16" rx="2" />
        <path d="M8 2v4M16 2v4M4 9h16" />
        <path d="m10 15 2 2 4-4" />
      </svg>
    ),

    moon: (
      <svg {...common}>
        <path d="M20 15.4A8 8 0 1 1 8.6 4 6.5 6.5 0 0 0 20 15.4Z" />
      </svg>
    ),

    steps: (
      <svg {...common}>
        <path d="M9 3c1.5 2.5 1.5 5 0 7.5-1 1.7-3.2 2.2-4.5.8C3 9.7 4 6.5 5.5 4.5 6.5 3.2 8 2.4 9 3Z" />
        <path d="M15 12c1.7 2 2.2 4.5 1.5 7-1 2.1-3.8 2.7-5.3 1-1.5-1.8-.3-4.6 1-6.2.9-1.1 2-2.3 2.8-1.8Z" />
      </svg>
    ),

    pulse: (
      <svg {...common}>
        <path d="M3 12h4l2-5 4 10 2-5h6" />
      </svg>
    ),

    spark: (
      <svg {...common}>
        <path d="m12 3 1.4 4.1L17.5 8.5l-4.1 1.4L12 14l-1.4-4.1-4.1-1.4 4.1-1.4L12 3Z" />
        <path d="m18.5 14 .7 2.1 2.1.7-2.1.7-.7 2.1-.7-2.1-2.1-.7 2.1-.7.7-2.1Z" />
      </svg>
    ),
  };

  return icons[name] || icons.clipboard;
}

function getInitials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function todayValue() {
  const date = new Date();
  const offset = date.getTimezoneOffset();

  return new Date(date.getTime() - offset * 60 * 1000)
    .toISOString()
    .split("T")[0];
}

function formatDate(value) {
  if (!value) {
    return "Not available";
  }

  const textValue = String(value);

  const date = new Date(
    textValue.includes("T")
      ? textValue
      : `${textValue}T12:00:00`
  );

  if (Number.isNaN(date.getTime())) {
    return textValue;
  }

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function statusClass(label = "") {
  const normalized = String(label).toLowerCase();

  if (normalized.includes("stable")) {
    return "stable";
  }

  if (normalized.includes("monitor")) {
    return "monitor";
  }

  if (normalized.includes("attention")) {
    return "attention";
  }

  if (normalized.includes("review")) {
    return "review";
  }

  return "neutral";
}

function getWellnessDescription(label) {
  if (label === "Stable") {
    return "The visit contains positive or stable signals across mood, daily functioning, and social connection. Continue current supports and goals.";
  }

  if (label === "Monitor") {
    return "The patient appears generally stable, but one or more areas should be watched. Review changes in mood, routine, or engagement at the next contact.";
  }

  if (label === "Needs Attention") {
    return "The visit indicates meaningful challenges in one or more areas. Consider additional peer support, a shorter follow-up window, or adjusting the current support plan.";
  }

  return "The note contains significant concerns or several low-scoring factors. A peer specialist should review the visit promptly and determine the next support step.";
}

function factorDescription(score) {
  if (score >= 80) {
    return "Strong";
  }

  if (score >= 60) {
    return "Stable";
  }

  if (score >= 40) {
    return "Needs support";
  }

  return "Low";
}

function findStrength(insights) {
  if (insights?.strengths?.length) {
    return insights.strengths[0];
  }

  if (insights?.wellnessFactors?.socialEngagement >= 70) {
    return "Maintaining positive social connection and engagement.";
  }

  if (insights?.wellnessFactors?.dailyFunctioning >= 70) {
    return "Maintaining routines and daily responsibilities.";
  }

  if (insights?.wellnessFactors?.mood >= 70) {
    return "Showing positive mood and willingness to build on progress.";
  }

  return "Openly discussing current experiences and engaging with support.";
}

function findConcern(insights) {
  if (insights?.barriers?.length) {
    return insights.barriers[0];
  }

  const factors = insights?.wellnessFactors;

  if (!factors) {
    return "No analysis has been generated for this visit.";
  }

  const lowest = [
    ["Mood", Number(factors.mood || 0)],
    [
      "Daily functioning",
      Number(factors.dailyFunctioning || 0),
    ],
    [
      "Social engagement",
      Number(factors.socialEngagement || 0),
    ],
  ].sort((a, b) => a[1] - b[1])[0];

  return `${lowest[0]} is the primary area that may benefit from additional support.`;
}

function App() {
  const [clients, setClients] = useState([]);
  const [selectedClientId, setSelectedClientId] =
    useState("");
  const [selectedClient, setSelectedClient] =
    useState(null);

  const [supportType, setSupportType] = useState(
    "Community Peer Support"
  );

  const [selectedMood, setSelectedMood] =
    useState("");

  const [moodSource, setMoodSource] = useState(
    "Patient-reported"
  );

  const [visitDate, setVisitDate] =
    useState(todayValue());

  const [note, setNote] = useState("");

  const [insights, setInsights] = useState(null);
  const [history, setHistory] = useState([]);

  const [dashboardSummary, setDashboardSummary] =
    useState({
      activeClients: 0,
      savedAnalyses: 0,
      averageWellness: 0,
      followUpsDue: 0,
      humanReviews: 0,
      model: "Gemma 3 4B",
    });

  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0);
  const [error, setError] = useState("");

  const currentWellness = Number(
    insights?.wellnessPercentage ??
      dashboardSummary.averageWellness ??
      0
  );

  const currentIndicator =
    insights?.wellnessIndicator ??
    (currentWellness >= 80
      ? "Stable"
      : currentWellness >= 60
        ? "Monitor"
        : currentWellness >= 40
          ? "Needs Attention"
          : "Human Review Recommended");

  const currentStatusClass = statusClass(
    currentIndicator
  );

  const factors = insights?.wellnessFactors || {
    mood: 0,
    dailyFunctioning: 0,
    socialEngagement: 0,
    safetyUrgency: 0,
  };

  const wearable = insights?.wearableData || null;

  const latestVisit = history[0];
  const previousVisit = history[1];

  const wellnessChange =
    latestVisit?.wellnessPercentage != null &&
    previousVisit?.wellnessPercentage != null
      ? Number(latestVisit.wellnessPercentage) -
        Number(previousVisit.wellnessPercentage)
      : null;

  const goalProgressScore = Math.max(
    0,
    Math.min(
      100,
      Number(insights?.goalProgressScore || 0)
    )
  );

  const goalProgressClass =
    goalProgressScore >= 80
      ? "stable"
      : goalProgressScore >= 60
        ? "monitor"
        : goalProgressScore >= 40
          ? "attention"
          : "review";

  const nextSupportStep =
    insights?.followUpActions?.[0] || "";

  const followUpTiming =
    insights?.followUpWindow || "";

  const scoreStyle = useMemo(
    () => ({
      "--score": `${Math.max(
        0,
        Math.min(100, currentWellness)
      ) * 3.6}deg`,
    }),
    [currentWellness]
  );

  useEffect(() => {
    initialize();
  }, []);

  useEffect(() => {
    if (!selectedClientId) {
      return;
    }

    loadSelectedClient(selectedClientId);
    loadClientHistory(selectedClientId);
  }, [selectedClientId]);

  useEffect(() => {
    if (!analyzing) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setAnalysisStep((current) =>
        current < progressSteps.length - 1
          ? current + 1
          : current
      );
    }, 900);

    return () => {
      window.clearInterval(timer);
    };
  }, [analyzing]);

  async function initialize() {
    try {
      setLoading(true);
      setError("");

      const [clientsResponse, summaryResponse] =
        await Promise.all([
          fetch(`${API_BASE}/api/clients`),
          fetch(`${API_BASE}/api/dashboard-summary`),
        ]);

      if (
        !clientsResponse.ok ||
        !summaryResponse.ok
      ) {
        throw new Error(
          "The dashboard could not be loaded."
        );
      }

      const clientData =
        await clientsResponse.json();

      const summaryData =
        await summaryResponse.json();

      const orderedClients = Array.isArray(clientData)
        ? [...clientData].sort((a, b) => {
            const priorityName = "Lionel Shekhar";

            if (a.name === priorityName) {
              return -1;
            }

            if (b.name === priorityName) {
              return 1;
            }

            return a.name.localeCompare(b.name);
          })
        : [];

      setClients(orderedClients);

      setDashboardSummary(summaryData || {});

      if (orderedClients.length > 0) {
        setSelectedClientId(
          String(orderedClients[0].id)
        );
      }
    } catch (requestError) {
      setError(
        requestError.message ||
          "The dashboard could not be loaded."
      );
    } finally {
      setLoading(false);
    }
  }

  async function loadSelectedClient(clientId) {
    try {
      const response = await fetch(
        `${API_BASE}/api/clients/${clientId}`
      );

      if (!response.ok) {
        throw new Error(
          "The selected patient could not be loaded."
        );
      }

      const data = await response.json();

      setSelectedClient(data);

      const storedSupportType =
        data?.supportType ||
        data?.support_type ||
        data?.program;

      if (
        supportTypeOptions.includes(
          storedSupportType
        )
      ) {
        setSupportType(storedSupportType);
      }
    } catch (requestError) {
      setError(
        requestError.message ||
          "The selected patient could not be loaded."
      );
    }
  }

  async function loadClientHistory(clientId) {
    try {
      const response = await fetch(
        `${API_BASE}/api/clients/${clientId}/history`
      );

      if (!response.ok) {
        throw new Error(
          "Visit history could not be loaded."
        );
      }

      const data = await response.json();
      const visits = Array.isArray(data) ? data : [];

      setHistory(visits);

      if (visits.length > 0 && !analyzing) {
        setInsights(visits[0]);

        const historySupportType =
          visits[0]?.supportType ||
          visits[0]?.support_type;

        if (
          supportTypeOptions.includes(
            historySupportType
          )
        ) {
          setSupportType(historySupportType);
        }
      }
    } catch (requestError) {
      setError(
        requestError.message ||
          "Visit history could not be loaded."
      );
    }
  }

  async function refreshSummary() {
    const response = await fetch(
      `${API_BASE}/api/dashboard-summary`
    );

    if (!response.ok) {
      throw new Error(
        "The dashboard summary could not be refreshed."
      );
    }

    const data = await response.json();
    setDashboardSummary(data || {});
  }

  async function handleGenerate() {
    if (!selectedClientId) {
      setError(
        "Select a patient before generating insights."
      );
      return;
    }

    if (!supportType) {
      setError(
        "Select a support type before generating insights."
      );
      return;
    }

    if (!selectedMood) {
      setError(
        "Select the patient mood before generating insights."
      );
      return;
    }

    if (!moodSource) {
      setError(
        "Select the mood source before generating insights."
      );
      return;
    }

    if (!visitDate) {
      setError(
        "Select the visit date before generating insights."
      );
      return;
    }

    if (!note.trim()) {
      setError(
        "Enter a visit note before generating insights."
      );
      return;
    }

    try {
      setError("");
      setAnalyzing(true);
      setAnalysisStep(0);

      const response = await fetch(
        `${API_BASE}/api/analyze`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            clientId: Number(selectedClientId),
            supportType,
            selectedMood,
            moodSource,
            visitDate,
            note: note.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.details ||
            data?.error ||
            "The visit insights could not be generated."
        );
      }

      setAnalysisStep(progressSteps.length - 1);

      await Promise.all([
        loadClientHistory(selectedClientId),
        refreshSummary(),
      ]);

      setInsights({
        ...data,
        supportType:
          data.supportType || supportType,
        visitDate:
          data.visitDate || visitDate,
      });

      setNote("");
    } catch (requestError) {
      setError(
        requestError.message ||
          "The visit insights could not be generated."
      );
    } finally {
      window.setTimeout(() => {
        setAnalyzing(false);
        setAnalysisStep(0);
      }, 700);
    }
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-card">
          <Icon name="heart" size={26} />
          Loading PeerSupport AI…
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="brand-area">
          <div className="brand-logo">
            <Icon name="heart" size={30} />
          </div>

          <div className="brand-copy">
            <h1>PeerSupport AI</h1>
            <p>Peer Support Copilot</p>
          </div>

          <div className="signed-in">
            <Icon name="person" size={17} />
            Signed in:{" "}
            {selectedClient?.providerName ||
              "Peer Support Agent"}
          </div>
        </div>

        <div className="system-status">
          <div>
            <i />
            <span>AI Model</span>
            <small>
              {dashboardSummary.model ||
                "Gemma 3 4B"}
            </small>
          </div>

          <div>
            <i />
            <span>Database</span>
            <small>Connected</small>
          </div>

          <div>
            <i />
            <span>Wearable Source</span>
            <small>
              Synthetic Apple Health
            </small>
          </div>
        </div>

        <div className="top-metrics">
          <div>
            <span>Latency</span>

            <strong>
              {insights?.metrics?.responseTimeMs
                ? `${(
                    Number(
                      insights.metrics.responseTimeMs
                    ) / 1000
                  ).toFixed(1)}s`
                : "—"}
            </strong>
          </div>

          <div>
            <span>AI Tokens</span>

            <strong>
              {insights?.metrics?.totalTokens?.toLocaleString() ||
                "—"}
            </strong>
          </div>

          <div>
            <span>Estimated Cost</span>

            <strong>
              $
              {Number(
                insights?.metrics?.estimatedCost ||
                  0
              ).toFixed(4)}
            </strong>
          </div>
        </div>
      </header>

      {error && (
        <div className="error-banner">
          <Icon name="barrier" size={18} />

          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

      <main className="dashboard-layout">
        <aside className="input-workspace">
          <div className="input-workspace-heading">
            <div className="input-heading-icon">
              <Icon
                name="clipboard"
                size={25}
              />
            </div>

            <div>
              <h2>Visit Input</h2>

              <p>
                Enter structured visit details
                before generating peer-support
                insights.
              </p>
            </div>
          </div>

          <section className="input-card">
            <label htmlFor="patient-select">
              Select Patient <span>*</span>
            </label>

            <select
              id="patient-select"
              value={selectedClientId}
              onChange={(event) =>
                setSelectedClientId(
                  event.target.value
                )
              }
            >
              {clients.map((client) => (
                <option
                  key={client.id}
                  value={client.id}
                >
                  {client.name}
                </option>
              ))}
            </select>

            <div className="selected-person">
              <div className="client-avatar">
                {getInitials(
                  selectedClient?.name
                )}
              </div>

              <div>
                <h3>
                  {selectedClient?.name ||
                    "Select a patient"}
                </h3>

                <span>{supportType}</span>

                <small>
                  Peer specialist:{" "}
                  {selectedClient?.providerName ||
                    "Not assigned"}
                </small>
              </div>
            </div>

            <div className="person-context">
              <div>
                <span>Primary Goal</span>

                <strong>
                  {selectedClient?.primaryGoal ||
                    "Not assigned"}
                </strong>
              </div>

              <div>
                <span>Support Need</span>

                <strong>
                  {selectedClient?.supportNeed ||
                    "Not provided"}
                </strong>
              </div>

              <div>
                <span>Previous Visits</span>
                <strong>{history.length}</strong>
              </div>

              <div>
                <span>
                  Change Since Last Visit
                </span>

                <strong
                  className={
                    wellnessChange == null
                      ? "neutral"
                      : wellnessChange > 0
                        ? "stable"
                        : wellnessChange < 0
                          ? "review"
                          : "monitor"
                  }
                >
                  {wellnessChange == null
                    ? "Not enough history"
                    : wellnessChange > 0
                      ? `↑ ${wellnessChange} points`
                      : wellnessChange < 0
                        ? `↓ ${Math.abs(
                            wellnessChange
                          )} points`
                        : "No change"}
                </strong>
              </div>
            </div>
          </section>

          <section className="input-card visit-fields">
            <label htmlFor="support-type">
              Support Type <span>*</span>
            </label>

            <select
              id="support-type"
              value={supportType}
              onChange={(event) =>
                setSupportType(
                  event.target.value
                )
              }
            >
              <option value="">
                Select support type
              </option>

              {supportTypeOptions.map(
                (option) => (
                  <option
                    key={option}
                    value={option}
                  >
                    {option}
                  </option>
                )
              )}
            </select>

            <label htmlFor="mood-select">
              Mood <span>*</span>
            </label>

            <select
              id="mood-select"
              value={selectedMood}
              onChange={(event) =>
                setSelectedMood(
                  event.target.value
                )
              }
            >
              <option value="">
                Select mood
              </option>

              {moodOptions.map((mood) => (
                <option
                  key={mood}
                  value={mood}
                >
                  {mood}
                </option>
              ))}
            </select>

            <label htmlFor="mood-source">
              Mood Source <span>*</span>
            </label>

            <select
              id="mood-source"
              value={moodSource}
              onChange={(event) =>
                setMoodSource(
                  event.target.value
                )
              }
            >
              {moodSourceOptions.map(
                (source) => (
                  <option
                    key={source}
                    value={source}
                  >
                    {source}
                  </option>
                )
              )}
            </select>

            <label htmlFor="visit-date">
              Visit Date <span>*</span>
            </label>

            <input
              id="visit-date"
              type="date"
              value={visitDate}
              max={todayValue()}
              onChange={(event) =>
                setVisitDate(
                  event.target.value
                )
              }
            />

            <label htmlFor="visit-note">
              Visit Note <span>*</span>
            </label>

            <textarea
              id="visit-note"
              value={note}
              onChange={(event) =>
                setNote(event.target.value)
              }
              placeholder="Describe what the patient shared, strengths identified, barriers discussed, and agreed next steps."
            />

            <button
              className="generate-button"
              type="button"
              onClick={handleGenerate}
              disabled={analyzing}
            >
              <Icon name="spark" size={19} />

              {analyzing
                ? "Building peer-support insights…"
                : "Generate Insights"}
            </button>

            <p className="input-disclaimer">
              Synthetic demonstration data only.
              Generated insights require human
              review.
            </p>
          </section>
        </aside>

        <section className="main-content">
          <section className="peer-dashboard-section">
            <div className="workspace-section-heading">
              <div>
                <h2>
                  Peer Support Dashboard
                </h2>

                <p>
                  Caseload activity and visits
                  requiring attention.
                </p>
              </div>
            </div>

            <div className="summary-row">
              <article className="summary-card">
                <div className="summary-icon blue">
                  <Icon name="people" />
                </div>

                <div>
                  <strong>
                    {dashboardSummary.activeClients ||
                      0}
                  </strong>

                  <span>Active Patients</span>
                  <small>Current caseload</small>
                </div>
              </article>

              <article className="summary-card">
                <div className="summary-icon green">
                  <Icon name="clipboard" />
                </div>

                <div>
                  <strong>
                    {dashboardSummary.savedAnalyses ||
                      0}
                  </strong>

                  <span>Saved Visits</span>

                  <small>
                    Documented peer-support
                    visits
                  </small>
                </div>
              </article>

              <article className="summary-card">
                <div className="summary-icon orange">
                  <Icon name="calendar" />
                </div>

                <div>
                  <strong>
                    {dashboardSummary.followUpsDue ||
                      0}
                  </strong>

                  <span>Follow-ups Due</span>

                  <small>
                    Recent visits requiring
                    follow-up
                  </small>
                </div>
              </article>

              <article className="summary-card">
                <div className="summary-icon red">
                  <Icon name="shield" />
                </div>

                <div>
                  <strong>
                    {dashboardSummary.humanReviews ||
                      0}
                  </strong>

                  <span>
                    Visits Needing Review
                  </span>

                  <small>
                    Human review recommended
                  </small>
                </div>
              </article>
            </div>
          </section>

          <section className="patient-workspace-section">
            <div className="workspace-section-heading patient-heading">
              <div>
               <h2>Patient Dashboard</h2>

                <p>
                  Visit insights and support
                  information for the selected
                  patient.
                </p>
              </div>
            </div>

            <div className="primary-grid">
              <section className="person-insights-panel">
                <div className="panel-header">
                  <div>
                    <h2>
                      Patient Visit Summary
                    </h2>

                    <p>
                      Patient-centered highlights
                      from the visit.
                    </p>
                  </div>

                  <span>
                    {formatDate(
                      insights?.visitDate ||
                        latestVisit?.visitDate ||
                        latestVisit?.generatedAt
                    )}
                  </span>
                </div>

                <div className="heard-list">
                  <article className="heard-row">
                    <div className="heard-icon blue">
                      <Icon name="person" />
                    </div>

                    <div>
                      <h3>Visit Summary</h3>

                      <p>
                        {insights?.summary ||
                          "Generate insights to see a patient-centered visit summary."}
                      </p>
                    </div>
                  </article>

                  <article className="heard-row">
                    <div className="heard-icon green">
                      <Icon name="strength" />
                    </div>

                    <div>
                      <h3>
                        Strength Identified
                      </h3>

                      <p>
                        {findStrength(insights)}
                      </p>
                    </div>
                  </article>

                  <article className="heard-row">
                    <div className="heard-icon amber">
                      <Icon name="barrier" />
                    </div>

                    <div>
                      <h3>
                        Barrier or Concern
                      </h3>

                      <p>
                        {findConcern(insights)}
                      </p>
                    </div>
                  </article>

                  <article className="heard-row">
                    <div className="heard-icon purple">
                      <Icon name="next" />
                    </div>

                    <div>
                      <h3>
                        Recommended Focus
                      </h3>

                      <p>
                        {insights?.followUp ||
                          "Generate insights to see the recommended peer-support focus."}
                      </p>

                      {(nextSupportStep ||
                        followUpTiming) && (
                        <div className="recommended-follow-up">
                          {nextSupportStep && (
                            <div className="follow-up-row">
                              <div className="follow-up-icon">
                                <Icon
                                  name="next"
                                  size={18}
                                />
                              </div>

                              <div>
                                <span>
                                  Next Support Step
                                </span>

                                <strong>
                                  {nextSupportStep}
                                </strong>
                              </div>
                            </div>
                          )}

                          {followUpTiming && (
                            <div className="follow-up-row">
                              <div className="follow-up-icon">
                                <Icon
                                  name="calendar"
                                  size={18}
                                />
                              </div>

                              <div>
                                <span>
                                  Follow-up Date
                                </span>

                                <strong>
                                  {followUpTiming}
                                </strong>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                </div>
              </section>

              <section
                className={`wellness-panel ${currentStatusClass}`}
              >
                <div className="panel-header">
                  <div>
                    <h2>
                      Visit Wellness Snapshot
                    </h2>

                    <p>
                      A non-clinical indicator
                      based on structured visit
                      information.
                    </p>
                  </div>
                </div>

                <div className="wellness-overview">
                  <div
                    className={`wellness-circle ${currentStatusClass}`}
                    style={scoreStyle}
                  >
                    <div className="wellness-circle-inner">
                      <strong>
                        {currentWellness}
                      </strong>

                      <span>
                        {currentIndicator}
                      </span>
                    </div>
                  </div>

                  <div className="wellness-explanation">
                    <div className="status-heading">
                      <Icon
                        name={
                          currentStatusClass ===
                          "review"
                            ? "shield"
                            : currentStatusClass ===
                                "attention"
                              ? "barrier"
                              : "heart"
                        }
                        size={22}
                      />

                      <strong>
                        {currentIndicator}
                      </strong>
                    </div>

                    <p>
                      {insights?.wellnessReason ||
                        getWellnessDescription(
                          currentIndicator
                        )}
                    </p>

                    <small>
                      This score supports peer
                      review and is not a
                      diagnosis.
                    </small>
                  </div>
                </div>

                <div className="factor-list">
                  {[
                    {
                      label: "Mood",
                      score: Number(
                        factors.mood || 0
                      ),
                      icon: "heart",
                    },
                    {
                      label:
                        "Daily Functioning",
                      score: Number(
                        factors.dailyFunctioning ||
                          0
                      ),
                      icon: "clipboard",
                    },
                    {
                      label:
                        "Social Engagement",
                      score: Number(
                        factors.socialEngagement ||
                          0
                      ),
                      icon: "people",
                    },
                    {
                      label:
                        "Safety / Urgency",
                      score: Number(
                        factors.safetyUrgency || 0
                      ),
                      icon: "shield",
                    },
                  ].map((factor) => (
                    <div
                      className="factor-row"
                      key={factor.label}
                    >
                      <div className="factor-icon">
                        <Icon
                          name={factor.icon}
                          size={18}
                        />
                      </div>

                      <span className="factor-name">
                        {factor.label}
                      </span>

                      <div className="factor-track">
                        <span
                          style={{
                            width: `${Math.max(
                              0,
                              Math.min(
                                100,
                                factor.score
                              )
                            )}%`,
                          }}
                        />
                      </div>

                      <strong>
                        {factor.score}
                      </strong>

                      <small>
                        {factorDescription(
                          factor.score
                        )}
                      </small>
                    </div>
                  ))}
                </div>

                <div className="wellness-legend">
                  <h3>
                    Wellness Score Guide
                  </h3>

                  <div className="legend-grid">
                    {wellnessLegend.map(
                      (item) => (
                        <div
                          className="legend-item"
                          key={item.range}
                        >
                          <span
                            className={`legend-dot ${item.className}`}
                          />

                          <div>
                            <strong>
                              {item.range}
                            </strong>

                            <small>
                              {item.label}
                            </small>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </div>
              </section>
            </div>

            <div className="secondary-grid">
              <section className="wearable-panel">
                <div className="panel-header">
                  <div>
                    <h2>
                      Synthetic Apple Health Data
                    </h2>

                    <p>
                      Supporting wellness context
                      for this demonstration.
                    </p>
                  </div>

                  <span>
                    {insights?.visitDate
                      ? formatDate(
                          insights.visitDate
                        )
                      : wearable
                        ? `${
                            wearable.updatedMinutesAgo ||
                            0
                          } min ago`
                        : "No data"}
                  </span>
                </div>

                <div className="wearable-grid">
                  <article className="wearable-item purple">
                    <div className="wearable-icon">
                      <Icon name="moon" />
                    </div>

                    <span>Sleep</span>

                    <strong>
                      {wearable
                        ? `${wearable.sleep.hours}h ${wearable.sleep.minutes}m`
                        : "—"}
                    </strong>

                    <small>
                      {wearable?.sleep?.status ||
                        "No data"}
                    </small>
                  </article>

                  <article className="wearable-item green">
                    <div className="wearable-icon">
                      <Icon name="steps" />
                    </div>

                    <span>Steps</span>

                    <strong>
                      {wearable?.steps?.value?.toLocaleString() ||
                        "—"}
                    </strong>

                    <small>
                      {wearable?.steps?.status ||
                        "No data"}
                    </small>
                  </article>

                  <article className="wearable-item red">
                    <div className="wearable-icon">
                      <Icon name="heart" />
                    </div>

                    <span>
                      Resting Heart Rate
                    </span>

                    <strong>
                      {wearable
                        ? `${wearable.restingHeartRate.value} ${wearable.restingHeartRate.unit}`
                        : "—"}
                    </strong>

                    <small>
                      {wearable
                        ?.restingHeartRate
                        ?.status || "No data"}
                    </small>
                  </article>

                  <article className="wearable-item teal">
                    <div className="wearable-icon">
                      <Icon name="pulse" />
                    </div>

                    <span>
                      Heart Rate Variability
                    </span>

                    <strong>
                      {wearable
                        ? `${wearable.hrv.value} ${wearable.hrv.unit}`
                        : "—"}
                    </strong>

                    <small>
                      {wearable?.hrv?.status ||
                        "No data"}
                    </small>
                  </article>
                </div>

                <div className="wearable-note">
                  Wearable values are synthetic
                  and provide limited supporting
                  context. They do not determine
                  safety status.
                </div>
              </section>

              <section className="goals-panel">
                <div className="panel-header">
                  <div>
                    <h2>
                      Progress Toward Patient Goals
                    </h2>

                    <p>
                      Movement toward the selected
                      patient’s support goals.
                    </p>
                  </div>

                  <span>
                    {insights?.goalProgressLabel ||
                      "Not scored"}
                  </span>
                </div>

                <div className={`goal-progress-summary ${goalProgressClass}`}>
                  <div className="goal-progress-heading">
                    <div>
                      <span>
                        Overall Goal Progress
                      </span>

                      <small>
                        {insights?.goalProgressLabel ||
                          "Generate insights to measure progress"}
                      </small>
                    </div>

                    <strong>
                      {goalProgressScore}%
                    </strong>
                  </div>

                  <div
                    className="goal-progress-track"
                    role="progressbar"
                    aria-label="Patient goal progress"
                    aria-valuemin="0"
                    aria-valuemax="100"
                    aria-valuenow={
                      goalProgressScore
                    }
                  >
                    <span
                      style={{
                        width: `${goalProgressScore}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="goal-list">
                  {insights?.goals?.length ? (
                    insights.goals.map(
                      (goal, index) => (
                        <div
                          className="goal-row"
                          key={`${goal}-${index}`}
                        >
                          <div className="goal-check">
                            <Icon
                              name="target"
                              size={17}
                            />
                          </div>

                          <span>{goal}</span>
                        </div>
                      )
                    )
                  ) : (
                    <div className="empty-state">
                      Generate insights to see
                      patient-centered goals.
                    </div>
                  )}
                </div>

              </section>

              <section className="history-panel">
                <div className="panel-header">
                  <div>
                    <h2>Visit History</h2>

                    <p>
                      Review previous
                      peer-support visits.
                    </p>
                  </div>

                  <span>
                    {history.length} saved visits
                  </span>
                </div>

                <div className="history-table">
                  <div className="history-head">
                    <span>Visit Date</span>
                    <span>Mood</span>
                    <span>Score</span>
                    <span>Status</span>
                    <span>Review</span>
                  </div>

                  {history.length === 0 ? (
                    <div className="empty-state">
                      No saved visits yet.
                    </div>
                  ) : (
                    history
                      .slice(0, 6)
                      .map((visit) => (
                        <button
                          type="button"
                          className="history-line"
                          key={visit.id}
                          onClick={() => {
                            setInsights(visit);

                            const visitSupportType =
                              visit.supportType ||
                              visit.support_type;

                            if (
                              supportTypeOptions.includes(
                                visitSupportType
                              )
                            ) {
                              setSupportType(
                                visitSupportType
                              );
                            }
                          }}
                        >
                          <span>
                            {formatDate(
                              visit.visitDate ||
                                visit.generatedAt ||
                                visit.created_at
                            )}
                          </span>

                          <span>
                            {visit.selectedMood ||
                              "Not recorded"}
                          </span>

                          <span>
                            {visit.wellnessPercentage ??
                              "—"}
                          </span>

                          <span
                            className={statusClass(
                              visit.wellnessIndicator ||
                                ""
                            )}
                          >
                            {visit.wellnessIndicator ||
                              "Not scored"}
                          </span>

                          <span className="history-view">
                            View
                          </span>
                        </button>
                      ))
                  )}
                </div>
              </section>
            </div>
          </section>
        </section>
      </main>

      {analyzing && (
        <section className="analysis-progress">
          <div className="progress-intro">
            <div className="progress-spark">
              <Icon name="spark" size={28} />
            </div>

            <div>
              <h3>
                Building your peer-support
                insights…
              </h3>

              <p>
                Organizing the visit into
                strengths, barriers, goals, and
                next support steps.
              </p>
            </div>
          </div>

          <div className="progress-steps">
            {progressSteps.map(
              (step, index) => {
                const complete =
                  index < analysisStep;

                const active =
                  index === analysisStep;

                return (
                  <div
                    className={`progress-step ${
                      complete
                        ? "complete"
                        : active
                          ? "active"
                          : ""
                    }`}
                    key={step}
                  >
                    <div className="progress-node">
                      {complete
                        ? "✓"
                        : index + 1}
                    </div>

                    <span>{step}</span>
                  </div>
                );
              }
            )}
          </div>
        </section>
      )}

      <footer className="footer">
        <span>
          PeerSupport AI supports peer
          specialists and does not replace human
          judgment.
        </span>

        <strong>
          Prototype AI - Shekhar Venkat
        </strong>
      </footer>
    </div>
  );
}

export default App;