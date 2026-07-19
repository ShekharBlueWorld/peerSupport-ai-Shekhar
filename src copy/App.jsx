import { useEffect, useState } from "react";

const sampleNote =
  "The client reported feeling isolated after missing two community activities. They want to reconnect with family and attend one community event next week.";

export default function App() {
  const [clients, setClients] = useState([]);
  const [selectedClientId, setSelectedClientId] = useState("");
  const [historyCount, setHistoryCount] = useState(0);

  const [note, setNote] = useState(sampleNote);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);
  const [clientsLoading, setClientsLoading] = useState(true);
  const [error, setError] = useState("");

  const selectedClient = clients.find(
    (client) => String(client.id) === String(selectedClientId)
  );

  useEffect(() => {
    loadClients();
  }, []);

  useEffect(() => {
    if (selectedClientId) {
      loadClientHistory(selectedClientId);
    } else {
      setHistoryCount(0);
    }
  }, [selectedClientId]);

  async function loadClients() {
    try {
      setClientsLoading(true);

      const response = await fetch("http://localhost:3001/api/clients");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load clients.");
      }

      setClients(data);

      if (data.length > 0) {
        setSelectedClientId(String(data[0].id));
      }
    } catch (err) {
      setError(
        "Unable to load clients. Confirm the backend is running on port 3001."
      );
    } finally {
      setClientsLoading(false);
    }
  }

  async function loadClientHistory(clientId) {
    try {
      const response = await fetch(
        `http://localhost:3001/api/clients/${clientId}/history`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load client history.");
      }

      setHistoryCount(data.length);
    } catch {
      setHistoryCount(0);
    }
  }

  async function generateInsights() {
    if (!note.trim()) {
      setError("Please enter a peer-support note.");
      return;
    }

    if (!selectedClientId) {
      setError("Please select a client.");
      return;
    }

    try {
      setLoading(true);
      setInsights(null);
      setError("");

      const response = await fetch("http://localhost:3001/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          note,
          clientId: Number(selectedClientId),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to analyze the note.");
      }

      setInsights(data);
      await loadClientHistory(selectedClientId);
    } catch (err) {
      setError(
        err.message ||
          "Unable to connect to the AI service. Confirm the frontend, backend, and Ollama are running."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div style={styles.headerInner}>
          <div style={styles.brand}>
            <div style={styles.logo}>P</div>

            <div>
              <div style={styles.brandName}>Peerstar Intelligence</div>
              <div style={styles.brandSubtitle}>
                AI-enabled peer support platform
              </div>
            </div>
          </div>

          <div style={styles.status}>
            <span style={styles.statusDot} />
            Local AI and SQLite connected
          </div>
        </div>
      </header>

      <main style={styles.main}>
        <div style={styles.demoBanner}>
          Synthetic demonstration data only — no real client or health
          information
        </div>

        <section style={styles.headingSection}>
          <div>
            <div style={styles.eyebrow}>PEER SUPPORT COPILOT</div>

            <h1 style={styles.pageTitle}>Client engagement intelligence</h1>

            <p style={styles.pageDescription}>
              Analyze peer-support notes, identify goals, recommend follow-up
              actions, and save every result to the client journey.
            </p>
          </div>

          <div style={styles.modelBadge}>Gemma 3 4B · Local inference</div>
        </section>

        <section style={styles.metrics}>
          <MetricCard
            label="Synthetic clients"
            value={clients.length || "—"}
            helper="Stored in SQLite"
          />

          <MetricCard
            label="Selected client visits"
            value={historyCount}
            helper="Saved AI analyses"
          />

          <MetricCard
            label="AI model"
            value="Gemma"
            helper="4B local model"
          />

          <MetricCard
            label="Estimated API cost"
            value="$0"
            helper="Runs locally"
          />
        </section>

        <section style={styles.workspace}>
          <div style={styles.leftColumn}>
            <div style={styles.card}>
              <div style={styles.sectionLabel}>CLIENT SELECTION</div>

              <div style={styles.selectionRow}>
                <div style={{ flex: 1 }}>
                  <label style={styles.label}>Select synthetic client</label>

                  <select
                    value={selectedClientId}
                    onChange={(event) => {
                      setSelectedClientId(event.target.value);
                      setInsights(null);
                      setError("");
                    }}
                    disabled={clientsLoading}
                    style={styles.select}
                  >
                    {clientsLoading && <option>Loading clients...</option>}

                    {!clientsLoading && clients.length === 0 && (
                      <option>No clients available</option>
                    )}

                    {clients.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={styles.activeBadge}>
                  {selectedClient?.status || "Active"}
                </div>
              </div>

              {selectedClient && (
                <div style={styles.profileGrid}>
                  <ProfileItem
                    label="Client"
                    value={selectedClient.name}
                  />

                  <ProfileItem
                    label="Program"
                    value={selectedClient.program}
                  />

                  <ProfileItem
                    label="Primary goal"
                    value={selectedClient.primaryGoal}
                  />

                  <ProfileItem
                    label="Assigned provider"
                    value={selectedClient.providerName}
                  />

                  <ProfileItem
                    label="Provider role"
                    value={selectedClient.providerRole}
                  />

                  <ProfileItem
                    label="Saved visits"
                    value={`${historyCount} analyses`}
                  />
                </div>
              )}
            </div>

            <div style={styles.card}>
              <div style={styles.cardHeader}>
                <div>
                  <div style={styles.sectionLabel}>VISIT DOCUMENTATION</div>
                  <h2 style={styles.cardTitle}>Peer-support visit note</h2>
                </div>

                <span style={styles.characterCount}>
                  {note.length} characters
                </span>
              </div>

              <textarea
                value={note}
                onChange={(event) => {
                  setNote(event.target.value);
                  setInsights(null);
                  setError("");
                }}
                rows={9}
                placeholder="Enter a synthetic peer-support visit note..."
                style={styles.textarea}
              />

              {error && <div style={styles.error}>{error}</div>}

              <div style={styles.noteFooter}>
                <span style={styles.helperText}>
                  The result will be saved to this client’s SQLite history.
                </span>

                <button
                  onClick={generateInsights}
                  disabled={loading || !note.trim() || !selectedClientId}
                  style={{
                    ...styles.primaryButton,
                    opacity:
                      loading || !note.trim() || !selectedClientId ? 0.6 : 1,
                  }}
                >
                  {loading
                    ? "Analyzing with Gemma..."
                    : "Generate and save insights"}
                </button>
              </div>
            </div>
          </div>

          <div style={styles.insightPanel}>
            <div style={styles.insightHeader}>
              <div>
                <div style={styles.insightEyebrow}>LIVE AI ANALYSIS</div>
                <h2 style={styles.insightTitle}>Care insights</h2>
              </div>

              <div style={styles.aiBadge}>✦ Human review required</div>
            </div>

            {!insights && !loading && (
              <div style={styles.emptyState}>
                <div style={styles.emptyIcon}>✦</div>

                <h3 style={styles.emptyTitle}>Ready to analyze</h3>

                <p style={styles.emptyText}>
                  Select a synthetic client, edit the visit note, and generate
                  structured insights using the local Gemma model.
                </p>
              </div>
            )}

            {loading && (
              <div style={styles.emptyState}>
                <div style={styles.emptyIcon}>✦</div>

                <h3 style={styles.emptyTitle}>Analyzing visit note</h3>

                <p style={styles.emptyText}>
                  Gemma is identifying engagement signals, goals, and practical
                  next actions.
                </p>
              </div>
            )}

            {insights && (
              <div style={styles.results}>
                <InsightCard
                  number="01"
                  title="Visit summary"
                  text={insights.summary}
                />

                <InsightCard
                  number="02"
                  title="Client goals"
                  text={insights.goals}
                />

                <InsightCard
                  number="03"
                  title="Recommended follow-up"
                  text={insights.followUp}
                />

                {insights.matchedResources?.length > 0 && (
                  <div style={styles.ragCard}>
                    <div style={styles.ragTitle}>PINECONE RAG MATCHES</div>

                    {insights.matchedResources.map((resource) => (
                      <div key={resource.id} style={styles.ragResource}>
                        <div style={styles.ragCategory}>
                          {resource.category}
                        </div>

                        <div style={styles.ragText}>{resource.text}</div>

                        <div style={styles.ragSource}>
                          Source: {resource.source}
                          {typeof resource.score === "number"
                            ? ` · Match score: ${resource.score.toFixed(3)}`
                            : ""}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div style={styles.wellnessCard}>
                  <div style={styles.wellnessHeader}>
                    <div>
                      <div style={styles.wellnessLabel}>
                        WELLNESS INDICATOR
                      </div>

                      <div style={styles.wellnessTitle}>
                        {insights.wellnessLevel} attention
                      </div>
                    </div>

                    <div style={styles.savedBadge}>
                      Saved as record #{insights.id}
                    </div>
                  </div>

                  <p style={styles.wellnessReason}>
                    {insights.wellnessReason}
                  </p>
                </div>

                {insights.usage && (
                  <div style={styles.usageGrid}>
                    <UsageItem
                      label="Input tokens"
                      value={insights.usage.inputTokens}
                    />

                    <UsageItem
                      label="Output tokens"
                      value={insights.usage.outputTokens}
                    />

                    <UsageItem
                      label="Total tokens"
                      value={insights.usage.totalTokens}
                    />

                    <UsageItem
                      label="Response time"
                      value={`${(
                        insights.usage.responseTimeMs / 1000
                      ).toFixed(1)} sec`}
                    />
                  </div>
                )}

                <div style={styles.disclaimer}>
                  AI-generated content is non-diagnostic and must be reviewed by
                  an authorized professional before use.
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

function MetricCard({ label, value, helper }) {
  return (
    <div style={styles.metricCard}>
      <div style={styles.metricLabel}>{label}</div>
      <div style={styles.metricValue}>{value}</div>
      <div style={styles.metricHelper}>{helper}</div>
    </div>
  );
}

function ProfileItem({ label, value }) {
  return (
    <div style={styles.profileItem}>
      <div style={styles.profileLabel}>{label}</div>
      <div style={styles.profileValue}>{value || "Not assigned"}</div>
    </div>
  );
}

function InsightCard({ number, title, text }) {
  return (
    <div style={styles.insightCard}>
      <div style={styles.insightNumber}>{number}</div>

      <div>
        <div style={styles.insightCardTitle}>{title}</div>
        <p style={styles.insightCardText}>{text}</p>
      </div>
    </div>
  );
}

function UsageItem({ label, value }) {
  return (
    <div style={styles.usageItem}>
      <div style={styles.usageLabel}>{label}</div>
      <div style={styles.usageValue}>{value}</div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f3f6fa",
    color: "#162b3d",
    fontFamily:
      "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontSize: "13px",
  },

  header: {
    background: "#ffffff",
    borderBottom: "1px solid #e2e8ef",
  },

  headerInner: {
    maxWidth: "1380px",
    margin: "0 auto",
    padding: "14px 28px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },

  brand: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },

  logo: {
    width: "38px",
    height: "38px",
    borderRadius: "11px",
    background: "linear-gradient(135deg, #176eab, #5548c8)",
    color: "#ffffff",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontWeight: "800",
    fontSize: "17px",
  },

  brandName: {
    fontSize: "14px",
    fontWeight: "750",
  },

  brandSubtitle: {
    color: "#788899",
    fontSize: "10px",
    marginTop: "2px",
  },

  status: {
    display: "flex",
    alignItems: "center",
    gap: "7px",
    padding: "7px 11px",
    borderRadius: "20px",
    background: "#edf8f2",
    border: "1px solid #d4ebdd",
    color: "#247a4e",
    fontSize: "10px",
    fontWeight: "700",
  },

  statusDot: {
    width: "7px",
    height: "7px",
    borderRadius: "50%",
    background: "#2aa56c",
  },

  main: {
    maxWidth: "1380px",
    margin: "0 auto",
    padding: "22px 28px 40px",
  },

  demoBanner: {
    background: "#fff8db",
    border: "1px solid #eadb9f",
    color: "#71591a",
    borderRadius: "9px",
    padding: "9px 12px",
    fontSize: "10px",
    fontWeight: "650",
    marginBottom: "20px",
  },

  headingSection: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: "20px",
    marginBottom: "20px",
  },

  eyebrow: {
    color: "#3479b8",
    fontSize: "9px",
    fontWeight: "850",
    letterSpacing: "1.3px",
    marginBottom: "6px",
  },

  pageTitle: {
    margin: 0,
    fontSize: "27px",
    letterSpacing: "-0.6px",
  },

  pageDescription: {
    maxWidth: "720px",
    color: "#6f8192",
    fontSize: "11px",
    lineHeight: "1.6",
    margin: "7px 0 0",
  },

  modelBadge: {
    background: "#ffffff",
    border: "1px solid #dce4ec",
    borderRadius: "20px",
    padding: "8px 12px",
    color: "#40576c",
    fontSize: "10px",
    fontWeight: "650",
  },

  metrics: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: "13px",
    marginBottom: "18px",
  },

  metricCard: {
    background: "#ffffff",
    border: "1px solid #e0e7ee",
    borderRadius: "12px",
    padding: "15px",
    boxShadow: "0 4px 14px rgba(30, 53, 72, 0.04)",
  },

  metricLabel: {
    color: "#718394",
    fontSize: "9px",
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: "0.7px",
  },

  metricValue: {
    fontSize: "22px",
    fontWeight: "760",
    marginTop: "7px",
  },

  metricHelper: {
    color: "#8190a0",
    fontSize: "9px",
    marginTop: "4px",
  },

  workspace: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) minmax(420px, 0.9fr)",
    gap: "18px",
  },

  leftColumn: {
    display: "flex",
    flexDirection: "column",
    gap: "18px",
  },

  card: {
    background: "#ffffff",
    border: "1px solid #e0e7ee",
    borderRadius: "14px",
    padding: "20px",
    boxShadow: "0 5px 18px rgba(30, 53, 72, 0.04)",
  },

  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: "15px",
  },

  sectionLabel: {
    color: "#718699",
    fontSize: "9px",
    fontWeight: "850",
    letterSpacing: "1px",
    marginBottom: "5px",
  },

  cardTitle: {
    margin: 0,
    fontSize: "17px",
  },

  selectionRow: {
    display: "flex",
    alignItems: "flex-end",
    gap: "12px",
    marginTop: "12px",
  },

  label: {
    display: "block",
    color: "#6d7f90",
    fontSize: "10px",
    marginBottom: "6px",
  },

  select: {
    width: "100%",
    padding: "10px 11px",
    borderRadius: "9px",
    border: "1px solid #d5dfe8",
    background: "#fbfcfd",
    color: "#223a4e",
    fontSize: "12px",
  },

  activeBadge: {
    padding: "9px 12px",
    borderRadius: "20px",
    background: "#edf8f2",
    color: "#247d51",
    border: "1px solid #d4ebdd",
    fontSize: "10px",
    fontWeight: "700",
  },

  profileGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "13px",
    marginTop: "18px",
  },

  profileItem: {
    background: "#f8fafc",
    border: "1px solid #edf1f5",
    borderRadius: "9px",
    padding: "11px",
  },

  profileLabel: {
    color: "#81909f",
    fontSize: "9px",
    marginBottom: "4px",
  },

  profileValue: {
    color: "#2e4559",
    fontSize: "11px",
    fontWeight: "650",
  },

  characterCount: {
    color: "#81909f",
    fontSize: "9px",
  },

  textarea: {
    width: "100%",
    boxSizing: "border-box",
    minHeight: "175px",
    border: "1px solid #d7e0e8",
    borderRadius: "10px",
    background: "#fbfcfd",
    padding: "13px",
    fontFamily: "inherit",
    fontSize: "11px",
    lineHeight: "1.65",
    color: "#273e52",
    resize: "vertical",
  },

  error: {
    marginTop: "10px",
    background: "#fff0f0",
    border: "1px solid #efcccc",
    color: "#982e2e",
    borderRadius: "8px",
    padding: "9px 11px",
    fontSize: "10px",
  },

  noteFooter: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    marginTop: "13px",
  },

  helperText: {
    color: "#8493a1",
    fontSize: "9px",
  },

  primaryButton: {
    border: "none",
    borderRadius: "9px",
    padding: "10px 15px",
    background: "linear-gradient(90deg, #176eab, #5548c8)",
    color: "#ffffff",
    fontSize: "10px",
    fontWeight: "750",
    cursor: "pointer",
  },

  insightPanel: {
    minHeight: "620px",
    background:
      "linear-gradient(155deg, #112a42 0%, #17334d 52%, #202b49 100%)",
    borderRadius: "14px",
    padding: "21px",
    color: "#ffffff",
    boxShadow: "0 12px 32px rgba(20, 42, 65, 0.17)",
  },

  insightHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingBottom: "17px",
    borderBottom: "1px solid rgba(255,255,255,0.1)",
  },

  insightEyebrow: {
    color: "#7ebce8",
    fontSize: "9px",
    fontWeight: "850",
    letterSpacing: "1px",
    marginBottom: "5px",
  },

  insightTitle: {
    margin: 0,
    fontSize: "19px",
  },

  aiBadge: {
    background: "rgba(255,255,255,0.08)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "20px",
    padding: "6px 9px",
    color: "#c8d9e8",
    fontSize: "9px",
  },

  emptyState: {
    textAlign: "center",
    padding: "110px 30px",
  },

  emptyIcon: {
    width: "46px",
    height: "46px",
    margin: "0 auto 14px",
    borderRadius: "14px",
    background: "rgba(112, 188, 238, 0.13)",
    color: "#8acbf7",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontSize: "20px",
  },

  emptyTitle: {
    margin: "0 0 7px",
    fontSize: "15px",
  },

  emptyText: {
    maxWidth: "350px",
    margin: "0 auto",
    color: "#aebfce",
    fontSize: "10px",
    lineHeight: "1.6",
  },

  results: {
    paddingTop: "17px",
  },

  insightCard: {
    display: "grid",
    gridTemplateColumns: "34px 1fr",
    gap: "11px",
    padding: "13px",
    marginBottom: "10px",
    borderRadius: "10px",
    background: "rgba(255,255,255,0.07)",
    border: "1px solid rgba(255,255,255,0.08)",
  },

  insightNumber: {
    width: "28px",
    height: "28px",
    borderRadius: "8px",
    background: "rgba(107, 184, 235, 0.15)",
    color: "#8bcaf5",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontSize: "9px",
    fontWeight: "800",
  },

  insightCardTitle: {
    color: "#8dcbf5",
    fontSize: "9px",
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: "0.7px",
  },

  insightCardText: {
    color: "#e0e9f0",
    fontSize: "10px",
    lineHeight: "1.6",
    margin: "5px 0 0",
  },

  ragCard: {
    padding: "13px",
    marginBottom: "10px",
    borderRadius: "10px",
    background: "rgba(255,255,255,0.07)",
    border: "1px solid rgba(255,255,255,0.08)",
  },

  ragTitle: {
    color: "#8dcbf5",
    fontSize: "9px",
    fontWeight: "800",
    letterSpacing: "0.7px",
    marginBottom: "9px",
  },

  ragResource: {
    paddingBottom: "10px",
    marginBottom: "10px",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
  },

  ragCategory: {
    color: "#ffffff",
    fontSize: "10px",
    fontWeight: "750",
  },

  ragText: {
    color: "#dce7ef",
    fontSize: "10px",
    lineHeight: "1.5",
    marginTop: "4px",
  },

  ragSource: {
    color: "#91a6b8",
    fontSize: "8px",
    marginTop: "5px",
  },

  wellnessCard: {
    marginTop: "13px",
    background: "#fff4d8",
    color: "#604609",
    borderRadius: "10px",
    padding: "14px",
  },

  wellnessHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
    alignItems: "center",
  },

  wellnessLabel: {
    color: "#84621a",
    fontSize: "8px",
    fontWeight: "850",
    letterSpacing: "1px",
  },

  wellnessTitle: {
    fontSize: "14px",
    fontWeight: "760",
    marginTop: "4px",
  },

  savedBadge: {
    borderRadius: "20px",
    background: "rgba(120, 82, 0, 0.1)",
    padding: "5px 8px",
    fontSize: "8px",
    fontWeight: "700",
  },

  wellnessReason: {
    margin: "11px 0 0",
    fontSize: "10px",
    lineHeight: "1.55",
  },

  usageGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: "8px",
    marginTop: "13px",
  },

  usageItem: {
    background: "rgba(255,255,255,0.07)",
    borderRadius: "8px",
    padding: "9px",
    textAlign: "center",
  },

  usageLabel: {
    color: "#9cb0c2",
    fontSize: "8px",
  },

  usageValue: {
    color: "#ffffff",
    fontSize: "11px",
    fontWeight: "750",
    marginTop: "4px",
  },

  disclaimer: {
    color: "#91a6b8",
    textAlign: "center",
    fontSize: "8px",
    lineHeight: "1.5",
    marginTop: "13px",
  },
};