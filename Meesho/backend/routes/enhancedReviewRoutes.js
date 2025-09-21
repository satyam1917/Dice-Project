const express = require("express");
const router = express.Router();
const multer = require("multer");
const Joi = require("joi");
const winston = require("winston");
const { v4: uuidv4 } = require("uuid");

// Import models
const {
  Product,
  Review,
  ReviewSummary,
  ReviewTheme,
  UserInteraction,
  AnalyticsEvent,
} = require("../models");

// Import services
const AdvancedReviewClassifier = require("../services/AdvancedReviewClassifier");
const LanguageTranslationService = require("../services/LanguageTranslationService");
const VoiceBotService = require("../services/VoiceBotService");
const DataImportService = require("../services/DataImportService");

// Configure logger
const logger = winston.createLogger({
  level: "info",
  format: winston.format.json(),
  transports: [new winston.transports.Console()],
});

// Configure multer for file uploads
const upload = multer({
  dest: "uploads/",
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
});

// Validation schemas
const searchSchema = Joi.object({
  query: Joi.string().min(1).max(200).required(),
  productId: Joi.string().uuid().allow(null).optional(),
  filters: Joi.object({
    rating: Joi.number().integer().min(1).max(5),
    sentiment: Joi.string().valid("positive", "neutral", "negative"),
    language: Joi.string().valid(
      "en",
      "hi",
      "bn",
      "ta",
      "te",
      "ml",
      "kn",
      "gu",
      "mr",
      "pa"
    ),
    verified_only: Joi.boolean(),
    category: Joi.string(),
  }).default({}),
  limit: Joi.number().integer().min(1).max(100).default(20),
  offset: Joi.number().integer().min(0).default(0),
});

const translationSchema = Joi.object({
  reviews: Joi.array()
    .items(
      Joi.object({
        id: Joi.string().required(),
        text: Joi.string().required(),
        title: Joi.string().optional().allow(""),
        language: Joi.string().optional(),
      })
    )
    .required(),
  target_language: Joi.string()
    .valid("en", "hi", "bn", "ta", "te", "ml", "kn", "gu", "mr", "pa")
    .required(),
  translate_title: Joi.boolean().default(true),
  translate_metadata: Joi.boolean().default(false),
});

const voiceInputSchema = Joi.object({
  product_id: Joi.string().uuid().required(),
  rating: Joi.alternatives()
    .try(
      Joi.number().integer().min(1).max(5),
      Joi.string()
        .pattern(/^[1-5]$/)
        .custom((value, helpers) => parseInt(value))
    )
    .required(),
  title: Joi.string().max(200).optional().allow(""),
  text: Joi.string().optional().allow(""),
  language: Joi.string()
    .valid("en", "hi", "bn", "ta", "te", "ml", "kn", "gu", "mr", "pa")
    .optional(),
  create_review: Joi.boolean().default(true),
});

/**
 * GET /api/enhanced-reviews/product/:productId/classification
 * Get advanced review classification and categorization
 */
router.get("/product/:productId/classification", async (req, res) => {
  try {
    const { productId } = req.params;
    const { refresh = false } = req.query;

    logger.info(`🔍 Getting review classification for product: ${productId}`);

    // Check if product exists
    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({
        error: "Product not found",
        code: "PRODUCT_NOT_FOUND",
      });
    }

    // Get reviews for classification
    const reviews = await Review.findAll({
      where: {
        product_id: productId,
        moderation_status: "approved",
        is_spam: false,
        is_inappropriate: false,
      },
      order: [["review_date", "DESC"]],
    });

    if (reviews.length < 3) {
      return res.status(400).json({
        error: "Not enough reviews for classification",
        code: "INSUFFICIENT_REVIEWS",
        minimum_required: 3,
        current_count: reviews.length,
      });
    }

    // Perform advanced classification
    const productInfo = {
      name: product.name,
      category: product.category,
      brand: product.brand,
      price: product.price,
    };

    const classificationResult = await AdvancedReviewClassifier.classifyReviews(
      reviews,
      productInfo
    );

    // Track analytics
    await AnalyticsEvent.create({
      event_type: "review_classification_requested",
      event_category: "user_behavior",
      event_name: "Review Classification Requested",
      product_id: productId,
      event_data: {
        reviews_analyzed: reviews.length,
        classification_version: "2.0",
      },
    });

    res.json({
      success: true,
      data: classificationResult,
      metadata: {
        product_id: productId,
        product_name: product.name,
        total_reviews: reviews.length,
        classification_timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    logger.error("❌ Error getting review classification:", error);
    res.status(500).json({
      error: "Failed to get review classification",
      code: "CLASSIFICATION_ERROR",
    });
  }
});

/**
 * POST /api/enhanced-reviews/search
 * Search reviews using keywords and features
 */
router.post("/search", async (req, res) => {
  try {
    const { error, value } = searchSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: "Validation failed",
        details: error.details[0].message,
        code: "VALIDATION_ERROR",
      });
    }

    const { query, filters, limit, offset, productId } = value;

    logger.info(`🔍 Searching reviews with query: "${query}"`);

    // Perform search using AdvancedReviewClassifier
    const searchResult = await AdvancedReviewClassifier.searchReviews(
      productId || null,
      query,
      filters
    );

    // Apply pagination
    const paginatedResults = paginateSearchResults(searchResult, limit, offset);

    // Track search analytics
    await AnalyticsEvent.create({
      event_type: "review_search_performed",
      event_category: "user_behavior",
      event_name: "Review Search Performed",
      product_id: productId,
      event_data: {
        query,
        filters,
        results_count: searchResult.total_matches,
        search_timestamp: new Date().toISOString(),
      },
    });

    res.json({
      success: true,
      data: paginatedResults,
      metadata: {
        query,
        total_matches: searchResult.total_matches,
        filters_applied: filters,
        pagination: {
          limit,
          offset,
          has_more: offset + limit < searchResult.total_matches,
        },
      },
    });
  } catch (error) {
    logger.error("❌ Error searching reviews:", error);
    res.status(500).json({
      error: "Failed to search reviews",
      code: "SEARCH_ERROR",
    });
  }
});

/**
 * POST /api/enhanced-reviews/translate
 * Translate reviews to target language
 */
router.post("/translate", async (req, res) => {
  try {
    const { error, value } = translationSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: "Validation failed",
        details: error.details[0].message,
        code: "VALIDATION_ERROR",
      });
    }

    const { reviews, target_language, translate_title, translate_metadata } =
      value;

    logger.info(
      `🌐 Translating ${reviews.length} reviews to ${target_language}`
    );

    // Translate reviews using LanguageTranslationService
    const translationResult =
      await LanguageTranslationService.batchTranslateReviews(
        reviews,
        target_language,
        {
          translateTitle: translate_title,
          translateMetadata: translate_metadata,
        }
      );

    // Track translation analytics
    await AnalyticsEvent.create({
      event_type: "reviews_translated",
      event_category: "user_behavior",
      event_name: "Reviews Translated",
      product_id: null,
      event_data: {
        target_language,
        reviews_translated: translationResult.summary?.successful_count || 0,
        translation_timestamp: new Date().toISOString(),
      },
    });

    res.json({
      success: true,
      data: {
        results: translationResult,
        metadata: {
          total_reviews_processed: reviews.length,
          successful_translations:
            translationResult.summary?.successful_count || 0,
          failed_translations: translationResult.summary?.failed_count || 0,
          target_language: target_language,
          translation_timestamp: new Date().toISOString(),
        },
      },
    });
  } catch (error) {
    logger.error("❌ Error translating reviews:", error);
    res.status(500).json({
      error: "Failed to translate reviews",
      code: "TRANSLATION_ERROR",
    });
  }
});

/**
 * POST /api/enhanced-reviews/voice-input
 * Process voice input for review creation
 */
router.post("/voice-input", upload.single("audio"), async (req, res) => {
  try {
    // Parse form data - convert string values to appropriate types
    const formData = {
      product_id: req.body.product_id,
      rating: req.body.rating ? parseInt(req.body.rating) : 5, // Default to 5 if not provided
      title: req.body.title || "",
      text: req.body.text || "",
      language: req.body.language || "en", // Default to English
      create_review:
        req.body.create_review === "true" || req.body.create_review === true,
    };

    // Debug logging
    logger.info("🎤 Voice input form data:", formData);
    logger.info("🎤 Raw request body:", req.body);

    const { error, value } = voiceInputSchema.validate(formData);
    if (error) {
      logger.error("❌ Voice input validation failed:", error.details);
      return res.status(400).json({
        error: "Validation failed",
        details: error.details[0].message,
        code: "VALIDATION_ERROR",
        formData: formData, // Include form data for debugging
      });
    }

    // Destructure validated values
    const { product_id, rating, title, text, language, create_review } = value;

    // If no audio file but we have text, create review directly
    if (!req.file && text && text.trim()) {
      logger.info("🎤 No audio file provided, creating review from text only");

      try {
        // Create review directly using the text provided
        const review = await Review.create({
          product_id: product_id,
          user_id: null,
          user_name: "Voice User",
          rating: rating,
          title: title || "Voice Review",
          text: text,
          language: language || "en",
          verified_purchase: false,
          source: "voice_input_text",
          device_info: {
            input_method: "voice_text",
            language_detected: language,
          },
          metadata: {
            voice_input: true,
            text_only: true,
          },
        });

        // Update product review statistics
        const product = await Product.findByPk(product_id);
        if (product) {
          await product.updateReviewStats(rating);
        }

        // Queue for AI processing (simplified - in production would be async)
        setTimeout(async () => {
          try {
            // Simple AI processing - extract themes
            const themes = [];
            if (review.text.toLowerCase().includes("quality"))
              themes.push("Product Quality");
            if (review.text.toLowerCase().includes("delivery"))
              themes.push("Delivery Experience");
            if (
              review.text.toLowerCase().includes("price") ||
              review.text.toLowerCase().includes("value")
            )
              themes.push("Value for Money");

            const sentiment =
              review.text.toLowerCase().includes("good") ||
              review.text.toLowerCase().includes("great")
                ? "positive"
                : review.text.toLowerCase().includes("bad") ||
                  review.text.toLowerCase().includes("terrible")
                ? "negative"
                : "neutral";

            await review.update({
              ai_themes: themes,
              ai_sentiment: sentiment,
              ai_sentiment_confidence: 0.8,
              ai_processed: true,
              ai_processing_date: new Date(),
            });
          } catch (error) {
            logger.error("Error in AI processing:", error);
          }
        }, 1000);

        return res.json({
          success: true,
          data: {
            success: true,
            review_created: true,
            review_id: review.id,
            review: review,
            transcription: text,
            detected_language: language || "en",
            confidence: 1.0,
            audio_metadata: null,
            processing_metadata: {
              processed_at: new Date().toISOString(),
              processing_time_ms: 0,
            },
          },
          metadata: {
            product_id,
            processing_timestamp: new Date().toISOString(),
          },
        });
      } catch (reviewError) {
        logger.error("Error creating review from text:", reviewError);
        return res.status(500).json({
          error: "Failed to create review from text",
          code: "TEXT_REVIEW_CREATE_ERROR",
        });
      }
    }

    if (!req.file) {
      return res.status(400).json({
        error: "No audio file provided and no text provided",
        code: "NO_AUDIO_OR_TEXT",
      });
    }

    logger.info(`🎤 Processing voice input for product ${product_id}`);

    // Process voice input using VoiceBotService
    const voiceResult = await VoiceBotService.processVoiceInput(req.file, {
      language,
      productId: product_id,
      createReview: create_review,
      reviewRating: rating,
      reviewTitle: title,
      reviewText: text,
    });

    // Track voice input analytics
    await AnalyticsEvent.create({
      event_type: "voice_input_processed",
      event_category: "user_behavior",
      event_name: "Voice Input Processed",
      product_id: product_id,
      event_data: {
        success: voiceResult.success,
        detected_language: voiceResult.detected_language,
        transcription_confidence: voiceResult.confidence,
        review_created: voiceResult.review_created || false,
        processing_timestamp: new Date().toISOString(),
      },
    });

    res.json({
      success: true,
      data: voiceResult,
      metadata: {
        product_id,
        processing_timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    logger.error("❌ Error processing voice input:", error);
    res.status(500).json({
      error: "Failed to process voice input",
      code: "VOICE_PROCESSING_ERROR",
    });
  }
});

/**
 * POST /api/enhanced-reviews/import-dataset
 * Import review dataset from JSON file or JSON data
 */
router.post("/import-dataset", upload.single("dataset"), async (req, res) => {
  try {
    const {
      product_id,
      auto_create_products = true,
      trigger_ai_analysis = true,
      translate_reviews = false,
      target_language = "en",
      replace_existing = false,
    } = req.query;

    let importResult;

    if (req.file) {
      // File upload path
      logger.info(`📥 Importing dataset from file: ${req.file.originalname}`);

      importResult = await DataImportService.importReviewDataset(
        req.file.path,
        {
          productId: product_id,
          autoCreateProducts: auto_create_products === "true",
          triggerAIAnalysis: trigger_ai_analysis === "true",
          translateReviews: translate_reviews === "true",
          targetLanguage: target_language,
        }
      );
    } else if (req.body && typeof req.body === "object") {
      // JSON data path
      logger.info(`📥 Importing dataset from JSON data`);

      // If replace_existing is true, clear existing data first
      if (replace_existing === "true") {
        logger.info("🗑️ Clearing existing data before import");
        await Review.destroy({ where: {} });
        await Product.destroy({ where: {} });
      }

      // Process JSON data directly
      importResult = await DataImportService.processJsonData(req.body, {
        productId: product_id,
        autoCreateProducts: auto_create_products === "true",
        triggerAIAnalysis: trigger_ai_analysis === "true",
        translateReviews: translate_reviews === "true",
        targetLanguage: target_language,
      });
    } else {
      return res.status(400).json({
        error: "No dataset file or JSON data provided",
        code: "NO_DATASET_PROVIDED",
      });
    }

    // Track import analytics
    await AnalyticsEvent.create({
      event_type: "dataset_imported",
      event_category: "system",
      event_name: "Dataset Imported",
      event_data: {
        filename: req.file?.originalname || "json_data",
        file_size: req.file?.size || JSON.stringify(req.body).length,
        import_success: importResult.success,
        items_processed: importResult.results?.summary?.total_processed || 0,
        import_timestamp: new Date().toISOString(),
      },
    });

    res.json({
      success: true,
      data: importResult,
      metadata: {
        filename: req.file?.originalname || "json_data",
        file_size: req.file?.size || JSON.stringify(req.body).length,
        import_timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    logger.error("❌ Error importing dataset:", error);
    res.status(500).json({
      error: "Failed to import dataset",
      code: "IMPORT_ERROR",
    });
  }
});

/**
 * GET /api/enhanced-reviews/themes/:productId/clickable
 * Get clickable themes with positive/negative review counts
 */
router.get("/themes/:productId/clickable", async (req, res) => {
  try {
    const { productId } = req.params;
    const { category, min_frequency = 5 } = req.query;

    logger.info(`🏷️ Getting clickable themes for product: ${productId}`);

    // Get themes with sentiment distribution
    const whereClause = {
      product_id: productId,
      is_active: true,
      frequency: { [require("sequelize").Op.gte]: parseInt(min_frequency) },
    };

    if (category) {
      whereClause.theme_category = category;
    }

    const themes = await ReviewTheme.findAll({
      where: whereClause,
      order: [["frequency", "DESC"]],
    });

    // Format themes for clickable interface
    const clickableThemes = themes.map((theme) => ({
      id: theme.id,
      name: theme.theme_name,
      category: theme.theme_category,
      frequency: theme.frequency,
      frequency_percent: theme.frequency_percent,
      sentiment_distribution: {
        positive: theme.positive_mentions,
        negative: theme.negative_mentions,
        neutral: theme.neutral_mentions,
        total:
          theme.positive_mentions +
          theme.negative_mentions +
          theme.neutral_mentions,
      },
      sentiment_percentages: {
        positive:
          theme.positive_mentions > 0
            ? Math.round(
                (theme.positive_mentions /
                  (theme.positive_mentions +
                    theme.negative_mentions +
                    theme.neutral_mentions)) *
                  100
              )
            : 0,
        negative:
          theme.negative_mentions > 0
            ? Math.round(
                (theme.negative_mentions /
                  (theme.positive_mentions +
                    theme.negative_mentions +
                    theme.neutral_mentions)) *
                  100
              )
            : 0,
        neutral:
          theme.neutral_mentions > 0
            ? Math.round(
                (theme.neutral_mentions /
                  (theme.positive_mentions +
                    theme.negative_mentions +
                    theme.neutral_mentions)) *
                  100
              )
            : 0,
      },
      sentiment_score: theme.sentiment_score,
      business_impact: theme.business_impact,
      impact_score: theme.impact_score,
      key_phrases: theme.key_phrases,
      is_trending: theme.isTrending ? theme.isTrending() : false,
      needs_attention: theme.needsAttention ? theme.needsAttention() : false,
    }));

    // Track theme view analytics
    await AnalyticsEvent.create({
      event_type: "clickable_themes_viewed",
      event_category: "user_behavior",
      event_name: "Clickable Themes Viewed",
      product_id: productId,
      event_data: {
        themes_count: clickableThemes.length,
        category_filter: category,
        view_timestamp: new Date().toISOString(),
      },
    });

    res.json({
      success: true,
      data: clickableThemes,
      metadata: {
        product_id: productId,
        total_themes: clickableThemes.length,
        category_filter: category,
        min_frequency: parseInt(min_frequency),
      },
    });
  } catch (error) {
    logger.error("❌ Error getting clickable themes:", error);
    res.status(500).json({
      error: "Failed to get clickable themes",
      code: "THEMES_ERROR",
    });
  }
});

/**
 * GET /api/enhanced-reviews/language-stats
 * Get language statistics for reviews
 */
router.get("/language-stats", async (req, res) => {
  try {
    const { productId } = req.query;

    logger.info(
      `🌐 Getting language statistics${
        productId ? ` for product ${productId}` : ""
      }`
    );

    // Get language statistics using LanguageTranslationService
    const languageStats =
      await LanguageTranslationService.getLanguageStatistics(productId);

    res.json({
      success: true,
      data: languageStats,
      metadata: {
        product_id: productId,
        generated_at: new Date().toISOString(),
      },
    });
  } catch (error) {
    logger.error("❌ Error getting language statistics:", error);
    res.status(500).json({
      error: "Failed to get language statistics",
      code: "LANGUAGE_STATS_ERROR",
    });
  }
});

/**
 * GET /api/enhanced-reviews/voice-stats
 * Get voice input statistics
 */
router.get("/voice-stats", async (req, res) => {
  try {
    const { productId } = req.query;

    logger.info(
      `🎤 Getting voice input statistics${
        productId ? ` for product ${productId}` : ""
      }`
    );

    // Get voice statistics using VoiceBotService
    const voiceStats = await VoiceBotService.getVoiceInputStatistics(productId);

    res.json({
      success: true,
      data: voiceStats,
      metadata: {
        product_id: productId,
        generated_at: new Date().toISOString(),
      },
    });
  } catch (error) {
    logger.error("❌ Error getting voice statistics:", error);
    res.status(500).json({
      error: "Failed to get voice statistics",
      code: "VOICE_STATS_ERROR",
    });
  }
});

/**
 * GET /api/enhanced-reviews/supported-languages
 * Get supported languages for translation and voice input
 */
router.get("/supported-languages", async (req, res) => {
  try {
    const translationLanguages =
      LanguageTranslationService.getSupportedLanguages();
    const voiceLanguages = VoiceBotService.getSupportedLanguages();

    res.json({
      success: true,
      data: {
        translation: translationLanguages,
        voice_input: voiceLanguages,
        common_languages: Object.keys(translationLanguages.languages),
      },
      metadata: {
        generated_at: new Date().toISOString(),
      },
    });
  } catch (error) {
    logger.error("❌ Error getting supported languages:", error);
    res.status(500).json({
      error: "Failed to get supported languages",
      code: "LANGUAGES_ERROR",
    });
  }
});

/**
 * GET /api/enhanced-reviews/translation-providers
 * Get current translation provider status
 */
router.get("/translation-providers", async (req, res) => {
  try {
    const MultiProviderTranslationService = require("../services/MultiProviderTranslationService");
    const providerStatus = MultiProviderTranslationService.getProviderStatus();

    res.json({
      success: true,
      data: providerStatus,
      metadata: {
        generated_at: new Date().toISOString(),
      },
    });
  } catch (error) {
    logger.error("❌ Error getting translation providers:", error);
    res.status(500).json({
      error: "Failed to get translation providers",
      code: "PROVIDERS_ERROR",
    });
  }
});

/**
 * GET /api/enhanced-reviews/voice-formats
 * Get supported audio formats for voice input
 */
router.get("/voice-formats", async (req, res) => {
  try {
    const formats = VoiceBotService.getSupportedFormats();

    res.json({
      success: true,
      data: formats,
      metadata: {
        generated_at: new Date().toISOString(),
      },
    });
  } catch (error) {
    logger.error("❌ Error getting voice formats:", error);
    res.status(500).json({
      error: "Failed to get voice formats",
      code: "VOICE_FORMATS_ERROR",
    });
  }
});

/**
 * POST /api/enhanced-reviews/transcribe
 * Transcribe audio file to text
 */
router.post("/transcribe", upload.single("audio"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: "No audio file provided",
        code: "NO_AUDIO_FILE",
      });
    }

    const { language = "en" } = req.body;

    logger.info(`🎤 Transcribing audio file: ${req.file.filename}`);

    // Use VoiceBotService to transcribe the audio
    const transcriptionResult = await VoiceBotService.transcribeAudio(
      req.file.path,
      {
        language: language,
      }
    );

    if (transcriptionResult.success) {
      // If no language was detected from audio, try to detect from text
      let detectedLanguage = transcriptionResult.detected_language || language;
      if (!transcriptionResult.detected_language && transcriptionResult.text) {
        detectedLanguage = await VoiceBotService.detectLanguageFromText(
          transcriptionResult.text
        );
      }

      res.json({
        success: true,
        data: {
          transcription: transcriptionResult.text,
          detected_language: detectedLanguage,
          confidence: transcriptionResult.confidence || 0.8,
          processing_time_ms: transcriptionResult.processing_time_ms || 0,
        },
      });
    } else {
      res.status(500).json({
        error: "Transcription failed",
        code: "TRANSCRIPTION_ERROR",
        details: transcriptionResult.error,
      });
    }
  } catch (error) {
    logger.error("❌ Error transcribing audio:", error);
    res.status(500).json({
      error: "Failed to transcribe audio",
      code: "TRANSCRIPTION_ERROR",
    });
  }
});

// Helper methods

/**
 * Paginate search results
 */
function paginateSearchResults(searchResult, limit, offset) {
  // Use the main results array, not the categorized results
  const allResults = searchResult.results || [];

  logger.info(
    `📄 Paginating ${allResults.length} results with limit: ${limit}, offset: ${offset}`
  );

  // Apply pagination
  const startIndex = offset;
  const endIndex = startIndex + limit;
  const paginatedResults = allResults.slice(startIndex, endIndex);

  logger.info(`📄 Paginated results: ${paginatedResults.length} items`);

  return {
    results: paginatedResults,
    total_matches: searchResult.total_matches,
    categorized_results: searchResult.categorized_results,
    search_metadata: searchResult.search_metadata,
  };
}

module.exports = router;
