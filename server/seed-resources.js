require("dotenv").config();

const { Pinecone } = require("@pinecone-database/pinecone");

async function main() {
  const pinecone = new Pinecone({
    apiKey: process.env.PINECONE_API_KEY,
  });

  const namespace = pinecone
    .index(process.env.PINECONE_INDEX)
    .namespace("resources");

  const records = [
    {
      _id: "resource-1",
      text:
        "Community Transportation Support provides scheduled rides for older adults attending appointments, recovery programs, and community activities.",
      category: "Transportation",
      source: "Synthetic demo resource",
    },
    {
      _id: "resource-2",
      text:
        "Social Connection Circle offers weekly peer-led group activities for adults experiencing isolation or reduced community engagement.",
      category: "Social Support",
      source: "Synthetic demo resource",
    },
    {
      _id: "resource-3",
      text:
        "Family Reconnection Planning helps clients prepare for safe and supportive phone calls, visits, and family conversations.",
      category: "Family Support",
      source: "Synthetic demo resource",
    },
    {
      _id: "resource-4",
      text:
        "Daily Routine Coaching supports clients in creating simple morning and evening routines using small achievable steps.",
      category: "Daily Living",
      source: "Synthetic demo resource",
    },
    {
      _id: "resource-5",
      text:
        "Community Recovery Navigator connects clients with local recovery meetings, peer support groups, and wellness activities.",
      category: "Recovery Support",
      source: "Synthetic demo resource",
    },
  ];

  await namespace.upsertRecords({
    records: records,
  });

  console.log(`Uploaded ${records.length} synthetic resources`);
}

main().catch((error) => {
  console.error("Resource upload failed:");
  console.error(error);
});