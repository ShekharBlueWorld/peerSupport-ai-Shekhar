require("dotenv").config();

const { Pinecone } = require("@pinecone-database/pinecone");

async function main() {
  const pinecone = new Pinecone({
    apiKey: process.env.PINECONE_API_KEY,
  });

  const namespace = pinecone
    .index(process.env.PINECONE_INDEX)
    .namespace("resources");

  const results = await namespace.searchRecords({
    query: {
      inputs: {
        text: "The client feels lonely and needs help attending community activities.",
      },
      topK: 3,
    },
    fields: ["text", "category", "source"],
  });

  console.dir(results, { depth: null });
}

main().catch((error) => {
  console.error("Search failed:");
  console.error(error);
});