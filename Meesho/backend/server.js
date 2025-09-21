const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const dotenv = require("dotenv");
const winston = require("winston");
const path = require("path");

// Load environment variables
dotenv.config();

// Import routes
const reviewRoutes = require("./routes/reviewRoutes");
const enhancedReviewRoutes = require("./routes/enhancedReviewRoutes");
const enhancedVoiceRoutes = require("./routes/enhancedVoiceRoutes");
const simpleVoiceRoutes = require("./routes/simpleVoiceRoutes");
const amazonStyleRoutes = require("./routes/amazonStyleRoutes");
const simpleCategoriesRoutes = require("./routes/simpleCategoriesRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const productRoutes = require("./routes/productRoutes");
const demoRoutes = require("./routes/demoRoutes");

// Import database
const { sequelize } = require("./models");

// Create Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Configure logging
const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: "meesho-review-ai" },
  transports: [
    new winston.transports.File({ filename: "logs/error.log", level: "error" }),
    new winston.transports.File({ filename: "logs/combined.log" }),
    new winston.transports.Console({
      format: winston.format.simple(),
    }),
  ],
});

// Middleware
app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "*",
    credentials: true,
  })
);
app.use(
  morgan("combined", { stream: { write: (message) => logger.info(message) } })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    service: "Meesho Smart Review Summary API",
  });
});

// API routes
app.use("/api/reviews", reviewRoutes);
app.use("/api/enhanced-reviews", enhancedReviewRoutes);
app.use("/api/voice", simpleVoiceRoutes);
app.use("/api/categories", simpleCategoriesRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/products", productRoutes);
app.use("/api/demo", demoRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error("Unhandled error:", err);
  res.status(500).json({
    error: "Internal server error",
    message:
      process.env.NODE_ENV === "development"
        ? err.message
        : "Something went wrong",
  });
});

// 404 handler
app.use("*", (req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Initialize database and start server
async function startServer() {
  try {
    // Sync database
    await sequelize.sync({ force: false });
    logger.info("Database synchronized successfully");

    // Create sample data if database is empty
    const { Product, Review } = require("./models");
    const productCount = await Product.count();
    const reviewCount = await Review.count();

    if (productCount === 0 || reviewCount === 0) {
      logger.info("📦 Creating sample data...");
      await createSampleData();
      logger.info("✅ Sample data created successfully");
    }

    // Start server
    app.listen(PORT, () => {
      logger.info(`🚀 Meesho Smart Review Summary API running on port ${PORT}`);
      logger.info(`🤖 AI Review Analysis System: ACTIVE`);
      logger.info(`📱 Ready for mobile app integration`);
    });
  } catch (error) {
    logger.error("Failed to start server:", error);
    process.exit(1);
  }
}

// Sample data creation function
async function createSampleData() {
  const { Product, Review, ReviewSummary, ReviewTheme } = require("./models");
  const { v4: uuidv4 } = require("uuid");

  // Create sample products
  const products = [
    {
      id: uuidv4(),
      name: "Wireless Bluetooth Headphones",
      description: "High-quality wireless headphones with noise cancellation",
      price: 2999,
      category: "electronics",
      brand: "TechSound",
      image_url: "https://example.com/headphones.jpg",
      average_rating: 4.2,
      total_reviews: 0,
    },
    {
      id: uuidv4(),
      name: "Smart Fitness Watch",
      description: "Advanced fitness tracking with heart rate monitor",
      price: 8999,
      category: "electronics",
      brand: "FitTech",
      image_url: "https://example.com/watch.jpg",
      average_rating: 4.5,
      total_reviews: 0,
    },
    {
      id: uuidv4(),
      name: "Organic Cotton T-Shirt",
      description: "Comfortable and eco-friendly cotton t-shirt",
      price: 599,
      category: "fashion",
      brand: "EcoWear",
      image_url: "https://example.com/tshirt.jpg",
      average_rating: 4.0,
      total_reviews: 0,
    },
  ];

  for (const productData of products) {
    await Product.create(productData);
  }

  // Create sample reviews with different languages and sentiments
  const sampleReviews = [
    // Headphones reviews
    {
      product_id: products[0].id,
      user_id: uuidv4(),
      rating: 5,
      title: "Excellent sound quality!",
      text: "These headphones have amazing sound quality and the noise cancellation works perfectly. Great value for money!",
      language: "en",
      ai_sentiment: "positive",
      ai_sentiment_confidence: 0.95,
      ai_themes: ["sound_quality", "noise_cancellation", "value"],
      ai_emotion_scores: { joy: 0.8, satisfaction: 0.9 },
      ai_quality_indicators: { helpful: true, detailed: true },
      ai_processed: true,
      moderation_status: "approved",
    },
    {
      product_id: products[0].id,
      user_id: uuidv4(),
      rating: 4,
      title: "Good but battery could be better",
      text: "Sound is good and comfortable to wear. Battery life is decent but could be longer. Overall satisfied with purchase.",
      language: "en",
      ai_sentiment: "positive",
      ai_sentiment_confidence: 0.75,
      ai_themes: ["sound_quality", "comfort", "battery_life"],
      ai_emotion_scores: { satisfaction: 0.7, neutral: 0.3 },
      ai_quality_indicators: { helpful: true, detailed: true },
      ai_processed: true,
      moderation_status: "approved",
    },
    {
      product_id: products[0].id,
      user_id: uuidv4(),
      rating: 2,
      title: "Not worth the price",
      text: "Sound quality is average and the build quality feels cheap. Expected better for this price range.",
      language: "en",
      ai_sentiment: "negative",
      ai_sentiment_confidence: 0.85,
      ai_themes: ["sound_quality", "build_quality", "price"],
      ai_emotion_scores: { disappointment: 0.8, frustration: 0.6 },
      ai_quality_indicators: { helpful: true, detailed: true },
      ai_processed: true,
      moderation_status: "approved",
    },
    // Hindi review
    {
      product_id: products[0].id,
      user_id: uuidv4(),
      rating: 5,
      title: "बहुत अच्छा साउंड",
      text: "यह हेडफोन बहुत अच्छा है। साउंड क्वालिटी बहुत बेहतरीन है और कंफर्ट भी अच्छा है।",
      language: "hi",
      ai_sentiment: "positive",
      ai_sentiment_confidence: 0.9,
      ai_themes: ["sound_quality", "comfort"],
      ai_emotion_scores: { joy: 0.9, satisfaction: 0.8 },
      ai_quality_indicators: { helpful: true, detailed: false },
      ai_processed: true,
      moderation_status: "approved",
    },
    // Fitness watch reviews
    {
      product_id: products[1].id,
      user_id: uuidv4(),
      rating: 5,
      title: "Perfect for fitness tracking",
      text: "This watch tracks everything perfectly - steps, heart rate, sleep. The battery lasts a week and the display is clear.",
      language: "en",
      ai_sentiment: "positive",
      ai_sentiment_confidence: 0.95,
      ai_themes: ["fitness_tracking", "battery_life", "display"],
      ai_emotion_scores: { joy: 0.9, satisfaction: 0.95 },
      ai_quality_indicators: { helpful: true, detailed: true },
      ai_processed: true,
      moderation_status: "approved",
    },
    {
      product_id: products[1].id,
      user_id: uuidv4(),
      rating: 3,
      title: "Average fitness watch",
      text: "Does the basic job but the app is buggy and the heart rate monitor is not very accurate. Okay for the price.",
      language: "en",
      ai_sentiment: "neutral",
      ai_sentiment_confidence: 0.7,
      ai_themes: ["app_issues", "accuracy", "price"],
      ai_emotion_scores: { neutral: 0.6, disappointment: 0.4 },
      ai_quality_indicators: { helpful: true, detailed: true },
      ai_processed: true,
      moderation_status: "approved",
    },
    // T-shirt reviews
    {
      product_id: products[2].id,
      user_id: uuidv4(),
      rating: 4,
      title: "Comfortable and soft",
      text: "Very comfortable cotton material. Fits well and feels good against the skin. Good quality for the price.",
      language: "en",
      ai_sentiment: "positive",
      ai_sentiment_confidence: 0.8,
      ai_themes: ["comfort", "material", "fit", "price"],
      ai_emotion_scores: { satisfaction: 0.8, joy: 0.6 },
      ai_quality_indicators: { helpful: true, detailed: true },
      ai_processed: true,
      moderation_status: "approved",
    },
    {
      product_id: products[2].id,
      user_id: uuidv4(),
      rating: 2,
      title: "Size runs small",
      text: "The material is good but the size is smaller than expected. Had to return and get a larger size.",
      language: "en",
      ai_sentiment: "negative",
      ai_sentiment_confidence: 0.75,
      ai_themes: ["sizing", "material", "return"],
      ai_emotion_scores: { frustration: 0.7, disappointment: 0.6 },
      ai_quality_indicators: { helpful: true, detailed: true },
      ai_processed: true,
      moderation_status: "approved",
    },
  ];

  for (const reviewData of sampleReviews) {
    await Review.create(reviewData);
  }

  // Update product review counts
  for (const product of products) {
    const reviewCount = await Review.count({
      where: { product_id: product.id },
    });
    const avgRating = await Review.findOne({
      where: { product_id: product.id },
      attributes: [[sequelize.fn("AVG", sequelize.col("rating")), "avgRating"]],
      raw: true,
    });

    await Product.update(
      {
        total_reviews: reviewCount,
        average_rating: parseFloat(avgRating.avgRating || 0).toFixed(1),
      },
      { where: { id: product.id } }
    );
  }

  logger.info(
    `✅ Created ${products.length} products and ${sampleReviews.length} reviews`
  );
}

startServer();

module.exports = app;
