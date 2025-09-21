const express = require("express");
const router = express.Router();
const multer = require("multer");
const winston = require("winston");
const fs = require("fs");
const path = require("path");
const { Product, Review, AnalyticsEvent, sequelize } = require("../models");
const { v4: uuidv4 } = require("uuid");

const logger = winston.createLogger({
  level: "info",
  format: winston.format.json(),
  transports: [new winston.transports.Console()],
});

// Configure multer for audio uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, "../../uploads/voice");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, `voice-${uniqueSuffix}.${file.originalname.split(".").pop()}`);
  },
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /audio\/(wav|mp3|m4a|ogg|webm)/;
    if (allowedTypes.test(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only audio files are allowed"), false);
    }
  },
});

// Process voice review (simplified without AI)
router.post("/process-voice", upload.single("audio"), async (req, res) => {
  try {
    const {
      product_id,
      user_id,
      language = "en",
      rating = 5,
      title = "",
      text = "",
    } = req.body;
    const audioFile = req.file;

    if (!audioFile) {
      return res.status(400).json({
        error: "No audio file provided",
        code: "NO_AUDIO_FILE",
      });
    }

    // Verify product exists
    const product = await Product.findByPk(product_id);
    if (!product) {
      return res.status(404).json({
        error: "Product not found",
        code: "PRODUCT_NOT_FOUND",
      });
    }

    // Create review from voice input
    const reviewData = {
      id: uuidv4(),
      product_id: product_id,
      user_id: user_id || null,
      rating: parseInt(rating),
      title: title || "Voice Review",
      text: text || "Voice review recorded successfully",
      language: language,
      source: "voice",
      moderation_status: "approved",
      ai_processed: false,
      review_date: new Date(),
    };

    const review = await Review.create(reviewData);

    // Update product review count
    await product.updateReviewStats();

    // Log analytics
    await AnalyticsEvent.create({
      event_type: "voice_review_created",
      event_category: "user_behavior",
      event_name: "Voice Review Added",
      product_id: product_id,
      user_id: user_id,
      event_data: {
        review_id: review.id,
        language: language,
        rating: rating,
        audio_file: audioFile.filename,
      },
    });

    res.json({
      success: true,
      data: {
        review_id: review.id,
        message: "Voice review created successfully",
        review: {
          id: review.id,
          rating: review.rating,
          title: review.title,
          text: review.text,
          language: review.language,
          review_date: review.review_date,
        },
      },
    });
  } catch (error) {
    logger.error(`❌ Error processing voice review: ${error.message}`, {
      stack: error.stack,
    });
    res.status(500).json({
      error: "Failed to process voice review",
      code: "VOICE_PROCESSING_ERROR",
      details: error.message,
    });
  }
});

// Get voice review statistics
router.get("/stats", async (req, res) => {
  try {
    const { product_id } = req.query;

    const whereClause = {
      source: "voice",
      moderation_status: "approved",
    };

    if (product_id) {
      whereClause.product_id = product_id;
    }

    const totalVoiceReviews = await Review.count({ where: whereClause });

    const languageStats = await Review.findAll({
      where: whereClause,
      attributes: [
        "language",
        [sequelize.fn("COUNT", sequelize.col("id")), "count"],
      ],
      group: ["language"],
      raw: true,
    });

    const ratingStats = await Review.findAll({
      where: whereClause,
      attributes: [
        "rating",
        [sequelize.fn("COUNT", sequelize.col("id")), "count"],
      ],
      group: ["rating"],
      order: [["rating", "DESC"]],
      raw: true,
    });

    res.json({
      success: true,
      data: {
        total_voice_reviews: totalVoiceReviews,
        language_distribution: languageStats.reduce((acc, stat) => {
          acc[stat.language] = parseInt(stat.count);
          return acc;
        }, {}),
        rating_distribution: ratingStats.reduce((acc, stat) => {
          acc[stat.rating] = parseInt(stat.count);
          return acc;
        }, {}),
      },
    });
  } catch (error) {
    logger.error(`❌ Error getting voice stats: ${error.message}`, {
      stack: error.stack,
    });
    res.status(500).json({
      error: "Failed to get voice statistics",
      code: "VOICE_STATS_ERROR",
    });
  }
});

// Get supported languages
router.get("/supported-languages", (req, res) => {
  res.json({
    success: true,
    data: {
      languages: {
        en: "English",
        hi: "Hindi",
        bn: "Bengali",
        ta: "Tamil",
        te: "Telugu",
        ml: "Malayalam",
        kn: "Kannada",
        gu: "Gujarati",
        mr: "Marathi",
        pa: "Punjabi",
      },
    },
  });
});

// Get supported audio formats
router.get("/supported-formats", (req, res) => {
  res.json({
    success: true,
    data: {
      formats: ["wav", "mp3", "m4a", "ogg", "webm"],
      max_file_size: "10MB",
    },
  });
});

module.exports = router;
