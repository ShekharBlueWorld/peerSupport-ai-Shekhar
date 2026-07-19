require("dotenv").config();

const express = require("express");
const cors = require("cors");
const Database = require("better-sqlite3");
const { Pinecone } = require("@pinecone-database/pinecone");

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

const db = new Database("peerstar.db");

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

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
    program TEXT,
    primary_goal TEXT,
    support_need TEXT,
    status TEXT DEFAULT 'Active',
    provider_id INTEGER,
    FOREIGN KEY (provider_id) REFERENCES care_providers(id)
  );

  CREATE TABLE IF NOT EXISTS analyses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER,
    note TEXT NOT NULL,
    selected_mood TEXT,
    mood_source TEXT,
    visit_date TEXT,
    support_type TEXT,

    summary TEXT,
    goals TEXT,
    follow_up TEXT,
    follow_up_actions TEXT,
    follow_up_window TEXT,

    goal_progress_score INTEGER,
    goal_progress_label TEXT,

    wellness_indicator TEXT,
    wellness_percentage INTEGER,
    wellness_reason TEXT,

    mood_score INTEGER,
    daily_functioning_score INTEGER,
    social_engagement_score INTEGER,
    safety_urgency_score INTEGER,

    matched_resources TEXT,
    recommendations TEXT,
    wearable_data TEXT,

    prompt_tokens INTEGER,
    response_tokens INTEGER,
    response_time_ms INTEGER,
    estimated_cost REAL DEFAULT 0,

    human_review_status TEXT DEFAULT 'Pending',
    generated_at TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (client_id) REFERENCES clients(id)
  );
`);

function addColumnIfMissing(tableName, columnName, definition) {
  const columns = db
    .prepare(`PRAGMA table_info(${tableName})`)
    .all()
    .map((column) => column.name);

  if (!columns.includes(columnName)) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`);

    console.log(`Added ${tableName}.${columnName}`);
  }
}

[
  ["selected_mood", "TEXT"],
  ["mood_source", "TEXT"],
  ["visit_date", "TEXT"],
  ["support_type", "TEXT"],
  ["follow_up_actions", "TEXT"],
  ["follow_up_window", "TEXT"],
  ["goal_progress_score", "INTEGER"],
  ["goal_progress_label", "TEXT"],
  ["wellness_reason", "TEXT"],
].forEach(([column, definition]) =>
  addColumnIfMissing("analyses", column, definition),
);

[
  ["age", "INTEGER"],
  ["program", "TEXT"],
  ["primary_goal", "TEXT"],
  ["support_need", "TEXT"],
  ["status", "TEXT DEFAULT 'Active'"],
  ["provider_id", "INTEGER"],
].forEach(([column, definition]) =>
  addColumnIfMissing("clients", column, definition),
);

[
  ["wellness_indicator", "TEXT"],
  ["wellness_percentage", "INTEGER"],
  ["mood_score", "INTEGER"],
  ["daily_functioning_score", "INTEGER"],
  ["social_engagement_score", "INTEGER"],
  ["safety_urgency_score", "INTEGER"],
  ["matched_resources", "TEXT"],
  ["recommendations", "TEXT"],
  ["wearable_data", "TEXT"],
  ["prompt_tokens", "INTEGER"],
  ["response_tokens", "INTEGER"],
  ["response_time_ms", "INTEGER"],
  ["estimated_cost", "REAL DEFAULT 0"],
  ["human_review_status", "TEXT DEFAULT 'Pending'"],
  ["generated_at", "TEXT"],
].forEach(([column, definition]) =>
  addColumnIfMissing("analyses", column, definition),
);

seedDemoData();

function seedDemoData() {
  const providerCount = db
    .prepare("SELECT COUNT(*) AS count FROM care_providers")
    .get().count;

  if (providerCount === 0) {
    const insertProvider = db.prepare(`
      INSERT INTO care_providers (
        name,
        role
      )
      VALUES (?, ?)
    `);

    [
      ["Allan Elliott", "Peer Support Specialist"],
      ["Jordan Lee", "Recovery Coach"],
      ["Priya Shah", "Care Coordinator"],
      ["Marcus Green", "Peer Mentor"],
      ["Elena Cruz", "Wellness Coach"],
      ["Taylor Morgan", "Community Resource Coordinator"],
    ].forEach((provider) => insertProvider.run(...provider));
  }

  const clientCount = db
    .prepare("SELECT COUNT(*) AS count FROM clients")
    .get().count;

  if (clientCount === 0) {
    const insertClient = db.prepare(`
      INSERT INTO clients (
        name,
        age,
        program,
        primary_goal,
        support_need,
        status,
        provider_id
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    [
      [
        "Maria Garcia",
        42,
        "Community Support",
        "Improve sleep and reduce anxiety",
        "Routine building and community connection",
        "Active",
        1,
      ],
      [
        "Lionel Shekhar",
        68,
        "Community Support",
        "Improve social connection",
        "Social connection and transportation",
        "Active",
        1,
      ],
      [
        "Venkat Messi",
        45,
        "Recovery Support",
        "Build a consistent daily routine",
        "Recovery support and daily routine",
        "Active",
        2,
      ],
      [
        "Sam Justin",
        33,
        "Family Support",
        "Reconnect with family",
        "Family reconnection",
        "Active",
        3,
      ],
      [
        "Peter Jay",
        57,
        "Peer Support",
        "Increase community engagement",
        "Community engagement",
        "Active",
        4,
      ],
      [
        "Sue Neil",
        72,
        "Wellness Support",
        "Improve social wellbeing",
        "Wellness and social support",
        "Active",
        5,
      ],
      [
        "Maya Collins",
        39,
        "Daily Living",
        "Build healthy daily routines",
        "Daily routine planning",
        "Active",
        6,
      ],
      [
        "Robert Hale",
        64,
        "Community Support",
        "Improve appointment attendance",
        "Transportation assistance",
        "Active",
        1,
      ],
      [
        "Nina Brooks",
        29,
        "Community Recovery",
        "Return to community activities",
        "Peer support and recovery",
        "Active",
        2,
      ],
      [
        "Daniel Ross",
        51,
        "Peer Support",
        "Improve daily wellbeing",
        "Family and community support",
        "Active",
        3,
      ],
      [
        "Olivia Grant",
        61,
        "Social Support",
        "Reduce social isolation",
        "Social isolation support",
        "Active",
        4,
      ],
    ].forEach((client) => insertClient.run(...client));
  }
}

let resourceNamespace = null;

try {
  if (process.env.PINECONE_API_KEY && process.env.PINECONE_INDEX) {
    const pinecone = new Pinecone({
      apiKey: process.env.PINECONE_API_KEY,
    });

    const index = pinecone.index(process.env.PINECONE_INDEX);

    resourceNamespace = index.namespace("resources");

    console.log("Pinecone support recommendations enabled");
  } else {
    console.log("Pinecone credentials not found. Resource matching disabled.");
  }
} catch (error) {
  console.error("Pinecone initialization failed:", error.message);

  resourceNamespace = null;
}

const allowedSupportTypes = [
  "Community Peer Support",
  "Forensic Peer Support",
  "Substance Use Recovery",
  "Senior Living Support",
];

const allowedMoodSources = [
  "Patient-reported",
  "Peer-observed",
  "Both",
  "Client-reported",
];

function clampScore(value) {
  const numeric = Number(value);

  if (Number.isNaN(numeric)) {
    return 50;
  }

  return Math.max(0, Math.min(100, Math.round(numeric)));
}

function safeJsonParse(value, fallback) {
  if (!value) {
    return fallback;
  }

  if (typeof value === "object" && value !== null) {
    return value;
  }

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function normalizeArray(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .split(/\n|;/)
      .map((item) => item.replace(/^[-•\d.)\s]+/, "").trim())
      .filter(Boolean);
  }

  return [];
}

function normalizeText(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim();
}

function scoreFromMoodSelection(selectedMood) {
  const moodScores = {
    "Very positive": 90,
    Positive: 78,
    Neutral: 58,
    Stressed: 42,
    Low: 30,
    Overwhelmed: 24,
    "Concerned about safety": 15,
  };

  return moodScores[selectedMood] ?? 55;
}

function analyzeTextSignals(note) {
  const text = String(note || "")
    .toLowerCase()
    .replace(/[’]/g, "'");

  const includesAny = (phrases) =>
    phrases.some((phrase) => text.includes(phrase));

  return {
    strongPositiveMood: includesAny([
      "very happy",
      "feeling great",
      "doing really well",
      "feeling much better",
      "hopeful and motivated",
      "very positive",
    ]),

    positiveMood: includesAny([
      "happy",
      "positive",
      "hopeful",
      "optimistic",
      "calm",
      "feeling better",
      "good mood",
      "motivated",
    ]),

    stressedMood: includesAny([
      "stressed",
      "anxious",
      "worried",
      "frustrated",
      "tense",
      "overwhelmed",
      "under pressure",
    ]),

    lowMood: includesAny([
      "low mood",
      "feeling low",
      "sad",
      "depressed",
      "hopeless",
      "discouraged",
      "no motivation",
      "little motivation",
    ]),

    functioningPositive: includesAny([
      "completed daily tasks",
      "completed tasks",
      "keeping a routine",
      "maintaining routine",
      "attended appointments",
      "managing responsibilities",
      "taking care of daily needs",
      "independent with",
    ]),

    functioningNegative: includesAny([
      "unable to complete tasks",
      "struggling with daily tasks",
      "missed appointments",
      "not managing responsibilities",
      "difficulty with routine",
      "unable to maintain routine",
      "staying in bed",
      "not getting out of bed",
    ]),

    socialPositive: includesAny([
      "meeting friends",
      "spending time with family",
      "community activity",
      "support group",
      "socializing",
      "reconnected with",
      "talking with family",
      "attending church",
      "volunteering",
    ]),

    socialNegative: includesAny([
      "isolated",
      "socially isolated",
      "avoiding people",
      "not seeing anyone",
      "withdrawing",
      "lonely",
      "no social support",
      "stopped attending",
    ]),

    sleepPositive: includesAny([
      "sleeping well",
      "slept well",
      "good sleep",
      "rested",
      "seven hours of sleep",
      "eight hours of sleep",
    ]),

    sleepNegative: includesAny([
      "not sleeping",
      "poor sleep",
      "insomnia",
      "waking frequently",
      "sleeping poorly",
      "little sleep",
      "difficulty sleeping",
    ]),

    activityPositive: includesAny([
      "walking daily",
      "exercising",
      "exercise",
      "physically active",
      "went for a walk",
      "increased activity",
    ]),

    deniesSafetyConcern: includesAny([
      "denies suicidal",
      "denies self harm",
      "no suicidal thoughts",
      "no self-harm thoughts",
      "no immediate safety concerns",
      "feels safe",
      "states they are safe",
      "no safety concern",
    ]),

    clearSafetyConcern: includesAny([
      "suicidal",
      "suicide",
      "self harm",
      "self-harm",
      "cannot stay safe",
      "can't stay safe",
      "plan to hurt",
      "intent to harm",
      "immediate danger",
      "unsafe at home",
      "concerned about safety",
    ]),
  };
}

function getWellnessLabel(wellnessScore, safetyScore, signals) {
  if (signals.clearSafetyConcern || safetyScore < 25) {
    return "Human Review Recommended";
  }

  if (wellnessScore >= 80) {
    return "Stable";
  }

  if (wellnessScore >= 60) {
    return "Monitor";
  }

  if (wellnessScore >= 40) {
    return "Needs Attention";
  }

  return "Human Review Recommended";
}

function getWellnessReason(label, factors) {
  const factorEntries = [
    ["mood", factors.mood],
    ["daily functioning", factors.dailyFunctioning],
    ["social engagement", factors.socialEngagement],
    ["safety and urgency", factors.safetyUrgency],
  ].sort((a, b) => a[1] - b[1]);

  const lowestFactor = factorEntries[0][0];

  if (label === "Stable") {
    return "The visit shows generally stable or positive signals across mood, daily functioning, social engagement, and safety.";
  }

  if (label === "Monitor") {
    return `The patient appears generally stable, but ${lowestFactor} should be monitored during the next peer-support contact.`;
  }

  if (label === "Needs Attention") {
    return `The visit shows meaningful difficulty related to ${lowestFactor}. Additional support or a shorter follow-up window may be helpful.`;
  }

  return "The visit contains significant concerns or several low-scoring areas. Prompt review by a peer specialist is recommended.";
}

function calibrateScores({ generated, selectedMood, note }) {
  const signals = analyzeTextSignals(note);

  const selectedMoodScore = scoreFromMoodSelection(selectedMood);

  const generatedMoodScore = clampScore(
    generated?.wellnessFactors?.mood ?? generated?.moodScore ?? 55,
  );

  let mood = clampScore(selectedMoodScore * 0.55 + generatedMoodScore * 0.45);

  let dailyFunctioning = clampScore(
    generated?.wellnessFactors?.dailyFunctioning ??
      generated?.dailyFunctioningScore ??
      55,
  );

  let socialEngagement = clampScore(
    generated?.wellnessFactors?.socialEngagement ??
      generated?.socialEngagementScore ??
      55,
  );

  let safetyUrgency = 85;

  if (signals.strongPositiveMood) {
    mood += 14;
  } else if (signals.positiveMood) {
    mood += 8;
  }

  if (signals.stressedMood) {
    mood -= 12;
  }

  if (signals.lowMood) {
    mood -= 18;
  }

  if (signals.functioningPositive) {
    dailyFunctioning += 16;
  }

  if (signals.functioningNegative) {
    dailyFunctioning -= 24;
  }

  if (signals.socialPositive) {
    socialEngagement += 18;
  }

  if (signals.socialNegative) {
    socialEngagement -= 24;
  }

  if (signals.sleepPositive) {
    mood += 5;
    dailyFunctioning += 10;
  }

  if (signals.sleepNegative) {
    mood -= 10;
    dailyFunctioning -= 18;
  }

  if (signals.activityPositive) {
    dailyFunctioning += 8;
    socialEngagement += 5;
  }

  if (signals.deniesSafetyConcern) {
    safetyUrgency = 95;
  } else if (signals.clearSafetyConcern) {
    safetyUrgency = 15;
  } else {
    safetyUrgency = 85;
  }

  mood = clampScore(mood);
  dailyFunctioning = clampScore(dailyFunctioning);
  socialEngagement = clampScore(socialEngagement);
  safetyUrgency = clampScore(safetyUrgency);

  const wellnessPercentage = clampScore(
    mood * 0.3 +
      dailyFunctioning * 0.3 +
      socialEngagement * 0.2 +
      safetyUrgency * 0.2,
  );

  const wellnessIndicator = getWellnessLabel(
    wellnessPercentage,
    safetyUrgency,
    signals,
  );

  return {
    signals,

    wellnessFactors: {
      mood,
      dailyFunctioning,
      socialEngagement,
      safetyUrgency,
    },

    wellnessPercentage,
    wellnessIndicator,

    wellnessReason: getWellnessReason(wellnessIndicator, {
      mood,
      dailyFunctioning,
      socialEngagement,
      safetyUrgency,
    }),
  };
}
function validateWellnessResult({
  wellnessPercentage,
  wellnessIndicator,
  factors,
  signals,
}) {
  const correctedScore = clampScore(wellnessPercentage);
  let correctedIndicator = wellnessIndicator;
  const explicitSafetyConcern = signals?.clearSafetyConcern === true;

  if (explicitSafetyConcern || factors.safetyUrgency < 25) {
    correctedIndicator = "Human Review Recommended";
  } else if (factors.safetyUrgency >= 75 && correctedScore >= 80) {
    correctedIndicator = "Stable";
  } else if (factors.safetyUrgency >= 70 && correctedScore >= 60) {
    correctedIndicator = "Monitor";
  } else {
    correctedIndicator = getWellnessLabel(
      correctedScore,
      factors.safetyUrgency,
      signals,
    );
  }

  return {
    wellnessPercentage: correctedScore,
    wellnessIndicator: correctedIndicator,
    wellnessReason: getWellnessReason(correctedIndicator, factors),
  };
}

function getHumanReviewStatus(label, safetyScore) {
  if (safetyScore < 25) {
    return "Required";
  }

  if (label === "Stable") {
    return "Not Required";
  }

  if (label === "Monitor") {
    return "Pending";
  }

  return "Required";
}

function getGoalProgressLabel(score) {
  if (score >= 80) {
    return "On Track";
  }

  if (score >= 60) {
    return "Making Progress";
  }

  if (score >= 40) {
    return "Needs Support";
  }

  return "Review Needed";
}

function getGoalProgressAdjustment(note) {
  const text = String(note || "").toLowerCase();

  let adjustment = 0;

  const positiveSignals = [
    ["completed the goal", 20],
    ["completed the action", 15],
    ["completed agreed action", 15],
    ["making good progress", 12],
    ["significant progress", 12],
    ["improved", 8],
    ["getting better", 8],
    ["started working on", 5],
    ["followed through", 10],
    ["attended", 5],
    ["reconnected", 8],
    ["maintaining routine", 8],
  ];

  const negativeSignals = [
    ["significant setback", -15],
    ["stopped working on", -10],
    ["unable to complete", -10],
    ["not making progress", -8],
    ["struggling", -5],
    ["missed appointment", -5],
    ["no change", 0],
  ];

  for (const [phrase, value] of positiveSignals) {
    if (text.includes(phrase)) {
      adjustment += value;
    }
  }

  for (const [phrase, value] of negativeSignals) {
    if (text.includes(phrase)) {
      adjustment += value;
    }
  }

  return Math.max(-20, Math.min(25, adjustment));
}

function calculateGoalProgress({ generatedScore, previousScore, note }) {
  const adjustment = getGoalProgressAdjustment(note);

  const previous = Number(previousScore);

  const generated = Number(generatedScore);

  let score;

  if (Number.isFinite(previous) && previous > 0) {
    score = previous + adjustment;
  } else {
    const baseline =
      Number.isFinite(generated) && generated >= 20 ? generated : 50;

    score = baseline + adjustment;

    if (adjustment >= 15) {
      score = Math.max(score, 80);
    } else if (adjustment >= 8) {
      score = Math.max(score, 65);
    } else if (adjustment > 0) {
      score = Math.max(score, 55);
    } else if (adjustment < 0) {
      score = Math.min(score, 45);
    }
  }

  score = clampScore(score);

  return {
    score,
    label: getGoalProgressLabel(score),
    adjustment,
  };
}

function calculateWearableAdjustment(wearableData) {
  if (!wearableData) {
    return 0;
  }

  let adjustment = 0;
  const sleepMinutes =
    Number(wearableData.sleep?.hours || 0) * 60 +
    Number(wearableData.sleep?.minutes || 0);
  const steps = Number(wearableData.steps?.value || 0);
  const restingHeartRate = Number(wearableData.restingHeartRate?.value || 0);
  const hrv = Number(wearableData.hrv?.value || 0);

  if (sleepMinutes >= 420) adjustment += 2;
  else if (sleepMinutes < 330) adjustment -= 2;

  if (steps >= 7500) adjustment += 1;
  else if (steps < 3000) adjustment -= 1;

  if (restingHeartRate > 85) adjustment -= 1;

  if (hrv >= 45) adjustment += 1;
  else if (hrv < 25) adjustment -= 1;

  return Math.max(-5, Math.min(5, adjustment));
}

function createWearableData(clientId, visitDate) {
  const patientSeed = Number(clientId || 1);

  const dateText = visitDate || new Date().toISOString().slice(0, 10);

  const dateSeed = String(dateText)
    .replaceAll("-", "")
    .split("")
    .reduce((total, digit) => total + Number(digit || 0), 0);

  const seed = patientSeed * 31 + dateSeed * 17;

  const totalMinutes = Math.max(270, Math.min(510, 345 + (seed % 125)));

  const steps = Math.max(1800, 3600 + (seed % 4700));

  const restingHeartRate = Math.max(55, Math.min(92, 62 + (seed % 20)));

  const hrv = Math.max(18, Math.min(70, 30 + (seed % 29)));

  return {
    source: "Synthetic Apple Health Data",

    visitDate: dateText,

    updatedMinutesAgo: 15,

    sleep: {
      hours: Math.floor(totalMinutes / 60),

      minutes: totalMinutes % 60,

      status:
        totalMinutes >= 420 ? "Good" : totalMinutes >= 360 ? "Fair" : "Low",
    },

    steps: {
      value: steps,

      status: steps >= 7500 ? "Good" : steps >= 4500 ? "Fair" : "Low",
    },

    restingHeartRate: {
      value: restingHeartRate,
      unit: "bpm",

      status: restingHeartRate <= 78 ? "Normal" : "Elevated",
    },

    hrv: {
      value: hrv,
      unit: "ms",

      status: hrv >= 42 ? "Good" : hrv >= 28 ? "Fair" : "Low",
    },
  };
}

async function retrieveResources({ note, supportType }) {
  if (!resourceNamespace) {
    return [];
  }

  try {
    const searchText = [supportType, note].filter(Boolean).join(". ");

    const results = await resourceNamespace.searchRecords({
      query: {
        topK: 5,
        inputs: {
          text: searchText,
        },
      },

      fields: ["category", "source", "text", "title", "description"],
    });

    const hits = results?.result?.hits || results?.hits || [];

    return hits.map((hit) => ({
      id: hit._id || hit.id || `resource-${Math.random()}`,

      score: hit._score || hit.score || 0,

      title:
        hit.fields?.title ||
        hit.fields?.category ||
        "Community Support Resource",

      category: hit.fields?.category || supportType || "General Support",

      description: hit.fields?.description || hit.fields?.text || "",

      source: hit.fields?.source || "Pinecone resource library",
    }));
  } catch (error) {
    console.error("Pinecone search failed:", error.message);

    return [];
  }
}

function buildRecommendations(resources, supportType) {
  if (resources.length > 0) {
    return resources.slice(0, 3).map((resource) => ({
      id: resource.id,

      title: resource.title || resource.category || "Community Support Option",

      category: resource.category || supportType || "General Support",

      description: resource.description || "",

      priority: resource.score >= 0.55 ? "High" : "Medium",

      source: resource.source,
    }));
  }

  return [
    {
      id: "peer-follow-up",

      title: `${supportType} Follow-Up`,

      category: supportType || "General Support",

      description:
        "Review the patient’s stated goals, barriers, and agreed next steps during the next peer-support contact.",

      priority: "Medium",

      source: "Synthetic recommendation",
    },
  ];
}

function formatAnalysisRow(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,

    clientId: row.client_id,

    note: row.note,

    selectedMood: row.selected_mood,

    moodSource: row.mood_source,

    visitDate: row.visit_date,

    supportType: row.support_type,

    summary: row.summary || "",

    goals: safeJsonParse(row.goals, []),

    followUp: row.follow_up || "",

    followUpActions: safeJsonParse(row.follow_up_actions, []),

    followUpWindow: row.follow_up_window || "",

    goalProgressScore: Number(row.goal_progress_score || 0),

    goalProgressLabel: row.goal_progress_label || "Not Scored",

    wellnessIndicator: row.wellness_indicator || "Not Scored",

    wellnessPercentage: Number(row.wellness_percentage || 0),

    wellnessReason: row.wellness_reason || "",

    wellnessFactors: {
      mood: Number(row.mood_score || 0),

      dailyFunctioning: Number(row.daily_functioning_score || 0),

      socialEngagement: Number(row.social_engagement_score || 0),

      safetyUrgency: Number(row.safety_urgency_score || 0),
    },

    resources: safeJsonParse(row.matched_resources, []),

    recommendations: safeJsonParse(row.recommendations, []),

    wearableData: safeJsonParse(row.wearable_data, null),

    metrics: {
      promptTokens: Number(row.prompt_tokens || 0),

      responseTokens: Number(row.response_tokens || 0),

      totalTokens:
        Number(row.prompt_tokens || 0) + Number(row.response_tokens || 0),

      responseTimeMs: Number(row.response_time_ms || 0),

      estimatedCost: Number(row.estimated_cost || 0),
    },

    humanReviewStatus: row.human_review_status || "Pending",

    generatedAt: row.generated_at || row.created_at,

    createdAt: row.created_at,
  };
}

app.get("/", (req, res) => {
  res.json({
    status: "PeerSupport AI backend is running",

    model: "gemma3:4b",

    database: "SQLite connected",

    pinecone: resourceNamespace ? "Enabled" : "Disabled",

    supportTypes: allowedSupportTypes,
  });
});

app.get("/api/clients", (req, res) => {
  const patients = db
    .prepare(
      `
      SELECT
        clients.id,
        clients.name,
        clients.age,
        clients.program,
        clients.primary_goal,
        clients.support_need,
        clients.status,
        clients.provider_id,
        care_providers.name
          AS provider_name,
        care_providers.role
          AS provider_role

      FROM clients

      LEFT JOIN care_providers
        ON care_providers.id =
          clients.provider_id

      WHERE clients.status = 'Active'

      ORDER BY clients.name ASC
    `,
    )
    .all()
    .map((row) => ({
      id: row.id,

      name: row.name,

      age: row.age,

      program: row.program,

      primaryGoal: row.primary_goal,

      supportNeed: row.support_need,

      status: row.status,

      providerId: row.provider_id,

      providerName: row.provider_name,

      providerRole: row.provider_role,
    }));

  res.json(patients);
});

app.get("/api/clients/:id", (req, res) => {
  const patient = db
    .prepare(
      `
        SELECT
          clients.id,
          clients.name,
          clients.age,
          clients.program,
          clients.primary_goal,
          clients.support_need,
          clients.status,
          clients.provider_id,
          care_providers.name
            AS provider_name,
          care_providers.role
            AS provider_role

        FROM clients

        LEFT JOIN care_providers
          ON care_providers.id =
            clients.provider_id

        WHERE clients.id = ?
      `,
    )
    .get(req.params.id);

  if (!patient) {
    return res.status(404).json({
      error: "Patient not found.",
    });
  }

  const latestAnalysis = db
    .prepare(
      `
        SELECT support_type

        FROM analyses

        WHERE client_id = ?

        ORDER BY
          COALESCE(
            visit_date,
            substr(
              generated_at,
              1,
              10
            ),
            date(created_at)
          ) DESC,
          id DESC

        LIMIT 1
      `,
    )
    .get(req.params.id);

  return res.json({
    id: patient.id,

    name: patient.name,

    age: patient.age,

    program: patient.program,

    primaryGoal: patient.primary_goal,

    supportNeed: patient.support_need,

    status: patient.status,

    providerId: patient.provider_id,

    providerName: patient.provider_name,

    providerRole: patient.provider_role,

    supportType: latestAnalysis?.support_type || "Community Peer Support",
  });
});

app.get("/api/clients/:id/history", (req, res) => {
  const rows = db
    .prepare(
      `
        SELECT *

        FROM analyses

        WHERE client_id = ?

        ORDER BY
          COALESCE(
            visit_date,
            substr(
              generated_at,
              1,
              10
            ),
            date(created_at)
          ) DESC,

          COALESCE(
            generated_at,
            created_at
          ) DESC,

          id DESC
      `,
    )
    .all(req.params.id);

  res.json(rows.map(formatAnalysisRow));
});
app.get("/api/dashboard-summary", (req, res) => {
  const activePatients = db
    .prepare(
      `
        SELECT COUNT(*) AS count

        FROM clients

        WHERE status = 'Active'
      `,
    )
    .get().count;

  const savedAnalyses = db
    .prepare(
      `
        SELECT COUNT(*) AS count

        FROM analyses
      `,
    )
    .get().count;

  const averageWellness = db
    .prepare(
      `
        SELECT
          ROUND(
            AVG(wellness_percentage)
          ) AS average

        FROM analyses

        WHERE wellness_percentage
          IS NOT NULL
      `,
    )
    .get().average;

  const followUpsDue = db
    .prepare(
      `
        SELECT COUNT(*) AS count

        FROM analyses

        WHERE
          follow_up_window
            IS NOT NULL

          AND TRIM(
            follow_up_window
          ) <> ''
      `,
    )
    .get().count;

  const humanReviews = db
    .prepare(
      `
        SELECT COUNT(*) AS count

        FROM analyses

        WHERE
          human_review_status
            IN (
              'Required',
              'Pending'
            )
      `,
    )
    .get().count;

  res.json({
    activeClients: Number(activePatients || 0),

    savedAnalyses: Number(savedAnalyses || 0),

    averageWellness: Number(averageWellness || 0),

    followUpsDue: Number(followUpsDue || 0),

    humanReviews: Number(humanReviews || 0),

    model: "Gemma 3 4B",
  });
});

async function callOllama(prompt) {
  const startedAt = Date.now();

  const response = await fetch("http://localhost:11434/api/generate", {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      model: "gemma3:4b",

      prompt,

      stream: false,

      format: "json",

      options: {
        temperature: 0.2,
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(`Ollama request failed: ${errorText}`);
  }

  const result = await response.json();

  const parsed = safeJsonParse(result.response, {});

  return {
    parsed,

    promptTokens: Number(result.prompt_eval_count || 0),

    responseTokens: Number(result.eval_count || 0),

    responseTimeMs: Date.now() - startedAt,
  };
}

app.post("/api/analyze", async (req, res) => {
  try {
    const { clientId, supportType, selectedMood, moodSource, visitDate, note } =
      req.body || {};

    if (!clientId) {
      return res.status(400).json({
        error: "A patient is required.",
      });
    }

    if (!allowedSupportTypes.includes(supportType)) {
      return res.status(400).json({
        error: "Select a valid support type.",
      });
    }

    if (!selectedMood) {
      return res.status(400).json({
        error: "A mood selection is required.",
      });
    }

    if (!allowedMoodSources.includes(moodSource)) {
      return res.status(400).json({
        error: "Select a valid mood source.",
      });
    }

    if (!visitDate) {
      return res.status(400).json({
        error: "A visit date is required.",
      });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(visitDate)) {
      return res.status(400).json({
        error: "Visit date must use YYYY-MM-DD format.",
      });
    }

    if (!note || !String(note).trim()) {
      return res.status(400).json({
        error: "A visit note is required.",
      });
    }

    const patient = db
      .prepare(
        `
          SELECT
            clients.id,
            clients.name,
            clients.age,
            clients.program,
            clients.primary_goal,
            clients.support_need,
            care_providers.name
              AS provider_name

          FROM clients

          LEFT JOIN care_providers
            ON care_providers.id =
              clients.provider_id

          WHERE clients.id = ?
        `,
      )
      .get(clientId);

    if (!patient) {
      return res.status(404).json({
        error: "Patient not found.",
      });
    }

    const previousVisit = db
      .prepare(
        `
          SELECT *

          FROM analyses

          WHERE client_id = ?

          ORDER BY
            COALESCE(
              visit_date,
              substr(
                generated_at,
                1,
                10
              ),
              date(created_at)
            ) DESC,

            id DESC

          LIMIT 1
        `,
      )
      .get(clientId);

    const previousVisitSummary = previousVisit
      ? `
Previous visit:
- Visit date: ${previousVisit.visit_date || "Not recorded"}
- Wellness score: ${previousVisit.wellness_percentage ?? "Not scored"}
- Goal progress: ${previousVisit.goal_progress_score ?? "Not scored"}
- Previous follow-up: ${previousVisit.follow_up || "Not recorded"}
`
      : `
Previous visit:
- No previous visit is available.
`;

    const prompt = `
You are supporting a peer support specialist.

This is a non-clinical peer-support prototype.
Do not diagnose conditions.
Do not provide medical treatment.
Do not make final safety decisions.
Use person-centered and respectful language.
Refer to the person as "the patient" because that is the terminology used by this application.

Return valid JSON only.

Patient:
- Name: ${patient.name}
- Age: ${patient.age || "Not provided"}
- Program: ${patient.program || "Not provided"}
- Primary goal: ${patient.primary_goal || "Not provided"}
- Support need: ${patient.support_need || "Not provided"}
- Peer specialist: ${patient.provider_name || "Not assigned"}

Visit:
- Support type: ${supportType}
- Visit date: ${visitDate}
- Selected mood: ${selectedMood}
- Mood source: ${moodSource}

${previousVisitSummary}

Visit note:
${String(note).trim()}

Return exactly this JSON structure:

{
  "summary": "A concise patient-centered visit summary.",
  "strengths": [
    "A strength identified in the note."
  ],
  "barriers": [
    "A barrier or concern identified in the note."
  ],
  "goals": [
    "A practical patient goal.",
    "Another practical patient goal."
  ],
  "followUp": "A concise recommended peer-support focus.",
  "followUpActions": [
    "A practical next action for the peer specialist.",
    "A practical next action discussed with the patient."
  ],
  "followUpWindow": "A clear timeframe such as Within 7 days.",
  "goalProgressScore": 0,
  "wellnessFactors": {
    "mood": 0,
    "dailyFunctioning": 0,
    "socialEngagement": 0,
    "safetyUrgency": 0
  }
}

Scoring requirements:
- Every numeric score must be between 0 and 100.
- A higher safetyUrgency score means fewer immediate concerns.
- Goal progress should reflect movement toward the patient's stated goal.
- Use the previous visit when available.
- Do not invent facts that are not supported by the visit note.
`;

    const ollamaResult = await callOllama(prompt);

    const generated = ollamaResult.parsed || {};

    const calibrated = calibrateScores({
      generated,
      selectedMood,
      note,
    });

    const goals = normalizeArray(generated.goals).slice(0, 5);

    const strengths = normalizeArray(generated.strengths).slice(0, 4);

    const barriers = normalizeArray(generated.barriers).slice(0, 4);

    const followUpActions = normalizeArray(generated.followUpActions).slice(
      0,
      5,
    );

    const goalProgressResult = calculateGoalProgress({
      generatedScore: generated.goalProgressScore,

      previousScore: previousVisit?.goal_progress_score,

      note,
    });

    const goalProgressScore = goalProgressResult.score;

    const goalProgressLabel = goalProgressResult.label;

    const summary =
      normalizeText(generated.summary) ||
      "The patient participated in the visit and discussed current strengths, barriers, and support needs.";

    const followUp =
      normalizeText(generated.followUp) ||
      "Review the patient’s stated goals and agreed next steps during the next peer-support contact.";

    const followUpWindow =
      normalizeText(generated.followUpWindow) || "Within 7 days";

    const resources = await retrieveResources({
      note,
      supportType,
    });

    const recommendations = buildRecommendations(resources, supportType);

    const wearableData = createWearableData(clientId, visitDate);

    const wearableAdjustment = calculateWearableAdjustment(wearableData);

    const adjustedWellnessPercentage = clampScore(
      calibrated.wellnessPercentage + wearableAdjustment,
    );

    const validatedWellness = validateWellnessResult({
      wellnessPercentage: adjustedWellnessPercentage,

      wellnessIndicator: getWellnessLabel(
        adjustedWellnessPercentage,
        calibrated.wellnessFactors.safetyUrgency,
        calibrated.signals,
      ),

      factors: calibrated.wellnessFactors,

      signals: calibrated.signals,
    });

    const finalWellnessPercentage = validatedWellness.wellnessPercentage;

    const finalWellnessIndicator = validatedWellness.wellnessIndicator;

    const finalWellnessReason = validatedWellness.wellnessReason;

    const humanReviewStatus = getHumanReviewStatus(
      finalWellnessIndicator,
      calibrated.wellnessFactors.safetyUrgency,
    );

    const generatedAt = new Date().toISOString();

    const insertAnalysis = db.prepare(`
          INSERT INTO analyses (
            client_id,
            note,
            selected_mood,
            mood_source,
            visit_date,
            support_type,

            summary,
            goals,
            follow_up,
            follow_up_actions,
            follow_up_window,

            goal_progress_score,
            goal_progress_label,

            wellness_indicator,
            wellness_percentage,
            wellness_reason,

            mood_score,
            daily_functioning_score,
            social_engagement_score,
            safety_urgency_score,

            matched_resources,
            recommendations,
            wearable_data,

            prompt_tokens,
            response_tokens,
            response_time_ms,
            estimated_cost,

            human_review_status,
            generated_at
          )

          VALUES (
            ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?,
            ?, ?,
            ?, ?, ?,
            ?, ?, ?, ?,
            ?, ?, ?,
            ?, ?, ?, ?,
            ?, ?
          )
        `);

    const insertResult = insertAnalysis.run(
      clientId,
      String(note).trim(),
      selectedMood,
      moodSource,
      visitDate,
      supportType,

      summary,
      JSON.stringify(goals),
      followUp,
      JSON.stringify(followUpActions),
      followUpWindow,

      goalProgressScore,
      goalProgressLabel,

      finalWellnessIndicator,
      finalWellnessPercentage,
      finalWellnessReason,

      calibrated.wellnessFactors.mood,

      calibrated.wellnessFactors.dailyFunctioning,

      calibrated.wellnessFactors.socialEngagement,

      calibrated.wellnessFactors.safetyUrgency,

      JSON.stringify(resources),

      JSON.stringify(recommendations),

      JSON.stringify(wearableData),

      ollamaResult.promptTokens,

      ollamaResult.responseTokens,

      ollamaResult.responseTimeMs,

      0,

      humanReviewStatus,

      generatedAt,
    );
    const responsePayload = {
      id: insertResult.lastInsertRowid,

      clientId: Number(clientId),

      supportType,

      selectedMood,

      moodSource,

      visitDate,

      summary,

      strengths,

      barriers,

      goals,

      followUp,

      followUpActions,

      followUpWindow,

      goalProgressScore,

      goalProgressLabel,

      wellnessIndicator: finalWellnessIndicator,

      wellnessPercentage: finalWellnessPercentage,

      wellnessReason: finalWellnessReason,

      wellnessFactors: calibrated.wellnessFactors,

      resources,

      recommendations,

      wearableData,

      metrics: {
        promptTokens: ollamaResult.promptTokens,

        responseTokens: ollamaResult.responseTokens,

        totalTokens: ollamaResult.promptTokens + ollamaResult.responseTokens,

        responseTimeMs: ollamaResult.responseTimeMs,

        estimatedCost: 0,
      },

      humanReviewStatus,

      generatedAt,
    };

    return res.json(responsePayload);
  } catch (error) {
    console.error("Analysis failed:", error);

    return res.status(500).json({
      error: "The visit insights could not be generated.",

      details: error.message || "Unknown backend error.",
    });
  }
});

app.use((error, req, res, next) => {
  console.error("Unhandled backend error:", error);

  res.status(500).json({
    error: "An unexpected backend error occurred.",

    details: error.message || "Unknown error.",
  });
});

app.listen(PORT, () => {
  console.log(`PeerSupport AI backend running at http://localhost:${PORT}`);

  console.log("SQLite database connected");

  console.log(
    resourceNamespace
      ? "Pinecone support recommendations enabled"
      : "Pinecone support recommendations disabled",
  );

  console.log("Synthetic patients and wearable data ready");
});