const dotenv = require("dotenv");

// Load environment variables
dotenv.config();

module.exports = {
  // Server Configuration
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || "development",
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:3000",

  // Google Gemini API Configuration
  googleApiKey:
    process.env.GOOGLE_API_KEY || "AIzaSyAK3J3BGsu1SCXWvz2gEmmjLEaR8tgohuo",
  geminiModel: process.env.GEMINI_MODEL || "gemini-1.5-pro",

  // Database Configuration
  database: {
    name: process.env.DB_NAME || "meesho_reviews.db",
    path: process.env.DB_PATH || "./data/",
    dialect: "sqlite",
    logging: process.env.NODE_ENV === "development" ? console.log : false,
  },

  // JWT Configuration
  jwt: {
    secret: process.env.JWT_SECRET || "meesho_review_ai_secret_key_2024",
    expiry: process.env.JWT_EXPIRY || "7d",
  },

  // AI Configuration
  ai: {
    temperature: parseFloat(process.env.AI_TEMPERATURE) || 0.2,
    topP: parseFloat(process.env.AI_TOP_P) || 0.95,
    maxTokens: parseInt(process.env.AI_MAX_TOKENS) || 32768,
    enableAdvancedAnalysis: process.env.ENABLE_ADVANCED_ANALYSIS !== "false",
    enableMultilingual: process.env.ENABLE_MULTILINGUAL !== "false",
  },

  // Logging
  logging: {
    level: process.env.LOG_LEVEL || "info",
  },

  // Rate Limiting
  rateLimit: {
    windowMs:
      parseInt(process.env.RATE_LIMIT_WINDOW) * 60 * 1000 || 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  },

  // Analytics
  analytics: {
    enabled: process.env.ENABLE_ANALYTICS !== "false",
    batchSize: parseInt(process.env.BATCH_SIZE) || 50,
  },
};
