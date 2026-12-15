const Groq = require("groq-sdk");

let groqClient = null;

const getGroqClient = () => {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey || !apiKey.trim()) {
    throw new Error("GROQ_API_KEY is missing. Configure it in server/.env.");
  }

  if (!groqClient) {
    groqClient = new Groq({
      apiKey,
      timeout: 30000,
      maxRetries: 1,
    });
  }

  return groqClient;
};

const getGroqModel = () => {
  return process.env.GROQ_MODEL || "openai/gpt-oss-120b";
};

module.exports = {
  getGroqClient,
  getGroqModel,
};