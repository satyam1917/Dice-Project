const express = require("express");
const router = express.Router();
const Joi = require("joi");
const winston = require("winston");
const { Product, Review, AnalyticsEvent } = require("../models");
const EnhancedVoiceService = require("../services/EnhancedVoiceService");

const logger = winston.createLogger({
  level: "info",
  format: winston.format.json(),
  transports: [new winston.transports.Console()],
});

// Validation schemas
const voiceReviewSchema = Joi.object({
  product_id: Joi.string().uuid().required(),
  user_id: Joi.string().uuid().optional(),
  language: Joi.string().valid("auto", "en", "hi", "bn", "ta", "te", "ml", "kn", "gu", "mr", "pa", "or", "as").default("auto"),
  auto_rating: Joi.boolean().default(true)
});

// Voice review upload endpoint
router.post("/voice-review", EnhancedVoiceService.getUploadMiddleware().single("audio"), async (req, res) => {
  try {
    const { error, value } = voiceReviewSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: "Validation failed",
        details: error.details[0].message,
        code: "VALIDATION_ERROR",
      });
    }

    const { product_id, user_id, language, auto_rating } = value;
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

    logger.info(`🎤 Processing voice review for product ${product_id}`);

    // Process voice review
    const result = await EnhancedVoiceService.processVoiceReview(
      audioFile,
      product_id,
      user_id || "anonymous",
      {
        language,
        auto_rating
      }
    );

    res.json({
      success: true,
      data: result,
      metadata: {
        product_name: product.name,
        processing_time_ms: result.metadata.processing_time_ms,
        language_detected: result.metadata.language,
        rating_extracted: result.metadata.rating,
        title_generated: result.metadata.title
      }
    });

  } catch (error) {
    logger.error(`❌ Error processing voice review: ${error.message}`, { stack: error.stack });
    res.status(500).json({
      error: "Failed to process voice review",
      code: "VOICE_PROCESSING_ERROR",
      details: error.message
    });
  }
});

// Get supported languages
router.get("/supported-languages", async (req, res) => {
  try {
    const languages = EnhancedVoiceService.getSupportedLanguages();
    
    res.json({
      success: true,
      data: {
        languages: languages,
        total_languages: Object.keys(languages).length,
        supported_codes: Object.keys(languages)
      }
    });
  } catch (error) {
    logger.error(`❌ Error getting supported languages: ${error.message}`);
    res.status(500).json({
      error: "Failed to get supported languages",
      code: "LANGUAGE_FETCH_ERROR"
    });
  }
});

// Get supported audio formats
router.get("/supported-formats", async (req, res) => {
  try {
    const formats = EnhancedVoiceService.getSupportedFormats();
    
    res.json({
      success: true,
      data: {
        formats: formats,
        total_formats: formats.length,
        max_file_size_mb: 25
      }
    });
  } catch (error) {
    logger.error(`❌ Error getting supported formats: ${error.message}`);
    res.status(500).json({
      error: "Failed to get supported formats",
      code: "FORMAT_FETCH_ERROR"
    });
  }
});

// Get voice review statistics
router.get("/voice-stats", async (req, res) => {
  try {
    const { product_id } = req.query;
    
    const whereClause = { source: "voice" };
    if (product_id) {
      whereClause.product_id = product_id;
    }

    const totalVoiceReviews = await Review.count({ where: whereClause });
    
    const languageStats = await Review.findAll({
      where: whereClause,
      attributes: [
        "language",
        [require("sequelize").fn("COUNT", require("sequelize").col("id")), "count"]
      ],
      group: ["language"],
      raw: true
    });

    const ratingStats = await Review.findAll({
      where: whereClause,
      attributes: [
        "rating",
        [require("sequelize").fn("COUNT", require("sequelize").col("id")), "count"]
      ],
      group: ["rating"],
      raw: true
    });

    res.json({
      success: true,
      data: {
        total_voice_reviews: totalVoiceReviews,
        language_distribution: languageStats,
        rating_distribution: ratingStats,
        supported_languages: Object.keys(EnhancedVoiceService.getSupportedLanguages()).length,
        supported_formats: EnhancedVoiceService.getSupportedFormats().length
      }
    });
  } catch (error) {
    logger.error(`❌ Error getting voice stats: ${error.message}`, { stack: error.stack });
    res.status(500).json({
      error: "Failed to get voice statistics",
      code: "VOICE_STATS_ERROR"
    });
  }
});

// Test voice processing (for development)
router.post("/test-voice", async (req, res) => {
  try {
    const { text, language = "en" } = req.body;
    
    if (!text) {
      return res.status(400).json({
        error: "Text is required for testing",
        code: "MISSING_TEXT"
      });
    }

    // Simulate voice processing
    const mockResult = {
      success: true,
      transcription: {
        text: text,
        language: language,
        confidence: 0.9
      },
      rating: 4,
      title: text.substring(0, 50) + (text.length > 50 ? "..." : ""),
      metadata: {
        language: language,
        processing_time_ms: 100,
        test_mode: true
      }
    };

    res.json({
      success: true,
      data: mockResult,
      message: "Voice processing test completed"
    });
  } catch (error) {
    logger.error(`❌ Error in voice test: ${error.message}`);
    res.status(500).json({
      error: "Voice test failed",
      code: "VOICE_TEST_ERROR"
    });
  }
});

module.exports = router;
