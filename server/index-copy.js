require("dotenv").config();

const express = require("express");
const cors = require("cors");
const Database = require("better-sqlite3");
const { Pinecone } = require("@pinecone-database/pinecone");

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

/* ---------------- DATABASE ---------------- */

const db = new Database("peerstar.db");

db.exec(`
  CREATE TABLE IF NOT EXISTS care_providers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    role TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    age INTEGER,
    support_need TEXT,
    provider_id INTEGER,
    FOREIGN KEY (provider_id) REFERENCES care_providers(id)
  );

  CREATE TABLE IF NOT EXISTS analyses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER,
    note TEXT NOT NULL,
    summary TEXT,
    goals TEXT,
    follow_up TEXT,
    wellness_indicator TEXT,
    matched_resources TEXT,
    prompt_tokens INTEGER,
    response_tokens INTEGER,
    response_time_ms INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES clients(id)
  );
`);

/* ---------------- SYNTHETIC DATA ---------------- */

const providerCount = db
  .prepare("SELECT COUNT(*) AS count FROM care_providers")
  .get().count;

if (providerCount === 0) {
  const insertProvider = db.prepare(`
    INSERT INTO care_providers (name, role)
    VALUES (?, ?)
  `);

  const providers = [
    ["Allan Elliott", "Peer Support Specialist"],
    ["Jordan Lee", "Recovery Coach"],
    ["Priya Shah", "Community Support Specialist"],
    ["Marcus Green", "Peer Mentor"],
    ["Elena Cruz", "Wellness Coach"],
    ["Taylor Morgan", "Care Coordinator"],
  ];

  for (const provider of providers) {
    insertProvider.run(provider[0], provider[1]);
  }
}

const clientCount = db.prepare("SELECT COUNT(*) AS count FROM clients").get()
  .count;

if (clientCount === 0) {
  const insertClient = db.prepare(`
    INSERT INTO clients (name, age, support_need, provider_id)
    VALUES (?, ?, ?, ?)
  `);

  const clients = [
    ["Lionel Shekhar", 68, "Social connection and transportation", 1],
    ["Venkat Messi", 45, "Recovery support and daily routine", 2],
    ["Sam Justin", 33, "Family reconnection", 3],
    ["Peter Jay", 57, "Community engagement", 4],
    ["Sue Neil", 72, "Wellness and social support", 5],
    ["Maya Collins", 39, "Daily routine planning", 6],
    ["Robert Hale", 64, "Transportation assistance", 1],
    ["Nina Brooks", 29, "Peer support and recovery", 2],
    ["Daniel Ross", 51, "Family and community support", 3],
    ["Olivia Grant", 61, "Social isolation support", 4],
  ];

  for (const client of clients) {
    insertClient.run(client[0], client[1], client[2], client[3]);
  }
}

/* ---------------- PINECONE ---------------- */

const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY,
});

const resourceNamespace = pinecone
  .index(process.env.PINECONE_INDEX)
  .namespace("resources");

async function findMatchingResources(note) {
  const searchResult = await resourceNamespace.searchRecords({
    query: {
      inputs: {
        text: note,
      },
      topK: 3,
    },
    fields: ["text", "category", "source"],
  });

  const hits = searchResult?.result?.hits || [];

  // Ignore very weak matches.
  const strongMatches = hits.filter((hit) => hit._score >= 0.35);

  return strongMatches.map((hit) => ({
    id: hit._id,
    score: hit._score,
    text: hit.fields?.text || "",
    category: hit.fields?.category || "General",
    source: hit.fields?.source || "Unknown source",
  }));
}

/* ---------------- ROUTES ---------------- */

app.get("/", (req, res) => {
  res.json({
    message: "Peerstar AI backend is running",
    dataNotice: "Synthetic demonstration data only",
  });
});

app.get("/api/providers", (req, res) => {
  const providers = db
    .prepare("SELECT * FROM care_providers ORDER BY name")
    .all();

  res.json(providers);
});

app.get("/api/clients", (req, res) => {
  const clients = db
    .prepare(`
      SELECT
        clients.id,
        clients.name,
        clients.age,
        clients.support_need,
        care_providers.name AS provider_name,
        care_providers.role AS provider_role
      FROM clients
      LEFT JOIN care_providers
        ON clients.provider_id = care_providers.id
      ORDER BY clients.name
    `)
    .all();

  res.json(clients);
});

app.get("/api/clients/:id", (req, res) => {
  const client = db
    .prepare(`
      SELECT
        clients.id,
        clients.name,
        clients.age,
        clients.support_need,
        care_providers.name AS provider_name,
        care_providers.role AS provider_role
      FROM clients
      LEFT JOIN care_providers
        ON clients.provider_id = care_providers.id
      WHERE clients.id = ?
    `)
    .get(req.params.id);

  if (!client) {
    return res.status(404).json({
      error: "Client not found",
    });
  }

  res.json(client);
});

/* ---------------- RAG + GEMMA ---------------- */

app.post("/api/analyze", async (req, res) => {
  const startTime = Date.now();

  try {
    const { clientId, note } = req.body;

    if (!note || !note.trim()) {
      return res.status(400).json({
        error: "A client note is required.",
      });
    }

    const client = clientId
      ? db.prepare("SELECT * FROM clients WHERE id = ?").get(clientId)
      : null;

    // Step 1: Search Pinecone.
    const matchedResources = await findMatchingResources(note);

    let resourceContext;

    if (matchedResources.length > 0) {
      resourceContext = matchedResources
        .map(
          (resource, index) => `
Resource ${index + 1}
Category: ${resource.category}
Information: ${resource.text}
Source: ${resource.source}
Similarity score: ${resource.score.toFixed(3)}
`
        )
        .join("\n");
    } else {
      resourceContext =
        "No strong matching support resource was found. Do not invent a resource.";
    }

    // Step 2: Give the note and retrieved resources to Gemma.
    const prompt = `
You are assisting a peer-support professional.

This is a demonstration using synthetic data only.

Client:
${client ? client.name : "Unknown client"}

Client support need:
${client ? client.support_need : "Not provided"}

Visit note:
${note}

Resources retrieved from the Pinecone knowledge base:
${resourceContext}

Create a helpful, non-clinical peer-support response.

Important rules:
- Do not diagnose a medical or mental-health condition.
- Do not claim that the wellness indicator is clinically validated.
- Do not invent resources.
- Use retrieved resources only when they are relevant.
- If no strong resource match exists, say that human review is needed.
- Keep the language clear and professional.

Return valid JSON using exactly this structure:

{
  "summary": "Brief summary of the visit note",
  "goals": [
    "Goal one",
    "Goal two",
    "Goal three"
  ],
  "followUp": "Suggested follow-up action",
  "wellnessIndicator": "Stable, Needs Attention, or Human Review Recommended"
}
`;

    const ollamaResponse = await fetch(
      "http://localhost:11434/api/generate",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gemma3:4b",
          prompt,
          stream: false,
          format: "json",
        }),
      }
    );

    if (!ollamaResponse.ok) {
      throw new Error(
        `Ollama request failed with status ${ollamaResponse.status}`
      );
    }

    const ollamaData = await ollamaResponse.json();

    let analysis;

    try {
      analysis = JSON.parse(ollamaData.response);
    } catch {
      throw new Error("Gemma returned an invalid JSON response.");
    }

    const responseTimeMs = Date.now() - startTime;
    const promptTokens = ollamaData.prompt_eval_count || 0;
    const responseTokens = ollamaData.eval_count || 0;

    const insertResult = db
      .prepare(`
        INSERT INTO analyses (
          client_id,
          note,
          summary,
          goals,
          follow_up,
          wellness_indicator,
          matched_resources,
          prompt_tokens,
          response_tokens,
          response_time_ms
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        clientId || null,
        note,
        analysis.summary || "",
        JSON.stringify(analysis.goals || []),
        analysis.followUp || "",
        analysis.wellnessIndicator || "Human Review Recommended",
        JSON.stringify(matchedResources),
        promptTokens,
        responseTokens,
        responseTimeMs
      );

    res.json({
      id: insertResult.lastInsertRowid,
      summary: analysis.summary || "",
      goals: analysis.goals || [],
      followUp: analysis.followUp || "",
      wellnessIndicator:
        analysis.wellnessIndicator || "Human Review Recommended",
      matchedResources,
      ragStatus:
        matchedResources.length > 0
          ? "Relevant resources found"
          : "No strong resource match",
      metrics: {
        promptTokens,
        responseTokens,
        totalTokens: promptTokens + responseTokens,
        responseTimeMs,
      },
      disclaimer:
        "Synthetic demonstration data only. Human review is required.",
    });
  } catch (error) {
    console.error("Analysis failed:", error);

    res.status(500).json({
      error: "The analysis could not be completed.",
      details: error.message,
    });
  }
});

/* ---------------- HISTORY ---------------- */

app.get("/api/history", (req, res) => {
  const history = db
    .prepare(`
      SELECT
        analyses.*,
        clients.name AS client_name
      FROM analyses
      LEFT JOIN clients
        ON analyses.client_id = clients.id
      ORDER BY analyses.created_at DESC
    `)
    .all();

  const formattedHistory = history.map((item) => ({
    ...item,
    goals: JSON.parse(item.goals || "[]"),
    matchedResources: JSON.parse(item.matched_resources || "[]"),
  }));

  res.json(formattedHistory);
});

app.get("/api/clients/:id/history", (req, res) => {
  const history = db
    .prepare(`
      SELECT *
      FROM analyses
      WHERE client_id = ?
      ORDER BY created_at DESC
    `)
    .all(req.params.id);

  const formattedHistory = history.map((item) => ({
    ...item,
    goals: JSON.parse(item.goals || "[]"),
    matchedResources: JSON.parse(item.matched_resources || "[]"),
  }));

  res.json(formattedHistory);
});

app.get("/api/history/:id", (req, res) => {
  const item = db
    .prepare("SELECT * FROM analyses WHERE id = ?")
    .get(req.params.id);

  if (!item) {
    return res.status(404).json({
      error: "Analysis not found",
    });
  }

  res.json({
    ...item,
    goals: JSON.parse(item.goals || "[]"),
    matchedResources: JSON.parse(item.matched_resources || "[]"),
  });
});

/* ---------------- START SERVER ---------------- */

app.listen(PORT, () => {
  console.log(`Peerstar AI backend running at http://localhost:${PORT}`);
  console.log("SQLite database connected: peerstar.db");
  console.log("Pinecone RAG is enabled.");
  console.log("Synthetic clients and care providers are ready.");
});