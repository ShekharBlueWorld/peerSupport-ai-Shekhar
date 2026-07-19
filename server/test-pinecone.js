require("dotenv").config();
const { Pinecone } = require("@pinecone-database/pinecone");

async function test() {
  try {
    const pc = new Pinecone({
      apiKey: process.env.PINECONE_API_KEY,
    });

    const indexes = await pc.listIndexes();

    console.log("Pinecone connected successfully");
    console.log(indexes);
  } catch (error) {
    console.error("Pinecone connection failed:");
    console.error(error.message);
  }
}

test();
