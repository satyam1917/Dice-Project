const express = require("express");
const router = express.Router();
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

// Import AI services
const geminiClient = require("../ai/geminiClient");
const ReviewAnalysisWorkflow = require("../ai/reviewAnalysisWorkflow");

// Configure logger
const logger = winston.createLogger({
  level: "info",
  format: winston.format.json(),
  transports: [new winston.transports.Console()],
});

// Initialize AI workflow
const aiWorkflow = new ReviewAnalysisWorkflow();

// Validation schemas
const reviewSchema = Joi.object({
  user_name: Joi.string().min(1).max(100).optional().allow(""),
  rating: Joi.number().integer().min(1).max(5).required(),
  title: Joi.string().max(200).optional().allow(""),
  text: Joi.string().min(3).max(5000).required(), // Reduced from 10 to 3 characters
  language: Joi.string()
    .valid("en", "hi", "bn", "ta", "te", "ml", "kn", "gu", "mr", "pa")
    .default("en"),
  verified_purchase: Joi.boolean().default(false),
  images: Joi.array().items(Joi.string().uri()).default([]),
});

const bulkReviewSchema = Joi.object({
  reviews: Joi.array().items(reviewSchema).min(1).max(100).required(),
});

/**
 * GET /api/reviews/product/:productId/summary
 * Get AI-generated review summary for a product
 * This is the main endpoint that mobile apps will use
 */
router.get("/product/:productId/summary", async (req, res) => {
  try {
    const { productId } = req.params;
    const { refresh = false, include_details = false } = req.query;

    logger.info(`📱 Summary requested for product: ${productId}`);

    // Check if product exists
    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({
        error: "Product not found",
        code: "PRODUCT_NOT_FOUND",
      });
    }

    // Try to get existing summary
    let summary = await ReviewSummary.findOne({
      where: { product_id: productId, is_active: true },
    });

    // Check if we need to generate/refresh the summary
    const needsRefresh =
      !summary || summary.shouldRefresh() || refresh === "true";

    if (needsRefresh) {
      logger.info(`🤖 Generating new AI summary for product: ${productId}`);

      // Get reviews for analysis
      const reviews = await Review.getReviewsForAIAnalysis(productId);

      if (reviews.length < 3) {
        return res.status(400).json({
          error: "Not enough reviews for AI analysis",
          code: "INSUFFICIENT_REVIEWS",
          minimum_required: 3,
          current_count: reviews.length,
        });
      }

      // Generate AI summary using multi-agent workflow
      const analysisResult = await generateAISummary(product, reviews);

      // Save or update summary
      if (summary) {
        summary = await updateExistingSummary(summary, analysisResult);
      } else {
        summary = await createNewSummary(productId, analysisResult);
      }
    }

    // Track summary view
    await summary.incrementViewCount();

    // Log analytics event
    await AnalyticsEvent.create({
      event_type: "summary_viewed",
      event_category: "user_behavior",
      event_name: "Review Summary Viewed",
      product_id: productId,
      event_data: {
        summary_id: summary.id,
        was_refreshed: needsRefresh,
        include_details: include_details === "true",
      },
    });

    // Format response
    const response = formatSummaryResponse(summary, include_details === "true");

    res.json({
      success: true,
      data: response,
      metadata: {
        generated_at: summary.analysis_date,
        reviews_analyzed: summary.reviews_analyzed_count,
        confidence_score: summary.confidence_score,
        was_refreshed: needsRefresh,
      },
    });
  } catch (error) {
    logger.error("❌ Error fetching review summary:", error);

    await AnalyticsEvent.create({
      event_type: "error_occurred",
      event_category: "system",
      event_name: "Summary Fetch Error",
      product_id: req.params.productId,
      error_message: error.message,
      severity: "high",
    });

    res.status(500).json({
      error: "Failed to fetch review summary",
      code: "SUMMARY_FETCH_ERROR",
    });
  }
});

/**
 * GET /api/reviews/product/:productId/themes
 * Get extracted themes for a product with filtering options
 */
router.get("/product/:productId/themes", async (req, res) => {
  try {
    const { productId } = req.params;
    const {
      category,
      sentiment,
      min_frequency = 5,
      limit = 20,
      sort_by = "frequency",
    } = req.query;

    const whereClause = {
      product_id: productId,
      is_active: true,
      frequency: { [require("sequelize").Op.gte]: parseInt(min_frequency) },
    };

    if (category) {
      whereClause.theme_category = category;
    }

    if (sentiment) {
      if (sentiment === "positive") {
        whereClause.sentiment_score = { [require("sequelize").Op.gt]: 0.3 };
      } else if (sentiment === "negative") {
        whereClause.sentiment_score = { [require("sequelize").Op.lt]: -0.3 };
      } else if (sentiment === "neutral") {
        whereClause.sentiment_score = {
          [require("sequelize").Op.between]: [-0.3, 0.3],
        };
      }
    }

    const orderBy =
      sort_by === "frequency"
        ? ["frequency", "DESC"]
        : sort_by === "sentiment"
        ? ["sentiment_score", "DESC"]
        : sort_by === "impact"
        ? ["impact_score", "DESC"]
        : ["frequency", "DESC"];

    const themes = await ReviewTheme.findAll({
      where: whereClause,
      order: [orderBy],
      limit: parseInt(limit),
    });

    res.json({
      success: true,
      data: themes.map((theme) => ({
        id: theme.id,
        name: theme.theme_name,
        category: theme.theme_category,
        frequency: theme.frequency,
        frequency_percent: theme.frequency_percent,
        sentiment: theme.getOverallSentiment(),
        sentiment_score: theme.sentiment_score,
        sentiment_distribution: theme.getSentimentDistribution(),
        business_impact: theme.business_impact,
        impact_score: theme.impact_score,
        key_phrases: theme.key_phrases,
        is_trending: theme.isTrending(),
        needs_attention: theme.needsAttention(),
      })),
      metadata: {
        total_themes: themes.length,
        filters_applied: { category, sentiment, min_frequency },
      },
    });
  } catch (error) {
    logger.error("❌ Error fetching themes:", error);
    res.status(500).json({
      error: "Failed to fetch themes",
      code: "THEMES_FETCH_ERROR",
    });
  }
});

/**
 * GET /api/reviews/product/:productId
 * Get reviews for a product with advanced filtering
 */
router.get("/product/:productId", async (req, res) => {
  try {
    const { productId } = req.params;
    const {
      sentiment,
      theme,
      rating,
      sort_by = "helpful",
      limit = 20,
      offset = 0,
      verified_only = false,
    } = req.query;

    const whereClause = {
      product_id: productId,
      moderation_status: ["approved", "pending"],
      is_spam: false,
      is_inappropriate: false,
    };

    if (sentiment) {
      whereClause.ai_sentiment = sentiment;
    }

    if (rating) {
      whereClause.rating = parseInt(rating);
    }

    if (verified_only === "true") {
      whereClause.verified_purchase = true;
    }

    // Theme filtering requires JSON search
    if (theme) {
      whereClause.ai_themes = {
        [require("sequelize").Op.contains]: [theme],
      };
    }

    const orderBy =
      sort_by === "helpful"
        ? [
            ["helpful_votes", "DESC"],
            ["quality_score", "DESC"],
          ]
        : sort_by === "recent"
        ? [["review_date", "DESC"]]
        : sort_by === "rating_high"
        ? [["rating", "DESC"]]
        : sort_by === "rating_low"
        ? [["rating", "ASC"]]
        : [["helpful_votes", "DESC"]];

    const reviews = await Review.findAll({
      where: whereClause,
      order: orderBy,
      limit: parseInt(limit),
      offset: parseInt(offset),
      include: [
        {
          model: Product,
          as: "product",
          attributes: ["name", "brand"],
        },
      ],
    });

    // Track user interaction
    await UserInteraction.create({
      session_id: req.headers["x-session-id"] || uuidv4(),
      product_id: productId,
      interaction_type: "view_reviews",
      interaction_category: "engagement",
      interaction_data: {
        filters: { sentiment, theme, rating, verified_only },
        sort_by,
        results_count: reviews.length,
      },
      source_component: "review_list",
    });

    res.json({
      success: true,
      data: reviews.map((review) => ({
        id: review.id,
        user_name: review.user_name,
        rating: review.rating,
        title: review.title,
        text: review.text,
        review_date: review.review_date,
        verified_purchase: review.verified_purchase,
        helpful_votes: review.helpful_votes,
        total_votes: review.total_votes,
        helpfulness_ratio: review.getHelpfulnessRatio(),
        images: review.images,
        ai_sentiment: review.ai_sentiment,
        ai_themes: review.ai_themes,
        quality_score: review.quality_score,
        days_since_purchase: review.getDaysSincePurchase(),
      })),
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        has_more: reviews.length === parseInt(limit),
      },
    });
  } catch (error) {
    logger.error("❌ Error fetching reviews:", error);
    res.status(500).json({
      error: "Failed to fetch reviews",
      code: "REVIEWS_FETCH_ERROR",
    });
  }
});

/**
 * POST /api/reviews/product/:productId
 * Add a new review for a product
 */
router.post("/product/:productId", async (req, res) => {
  try {
    const { productId } = req.params;

    // Add debugging
    logger.info(`📝 Creating review for product ${productId}:`, req.body);

    // Validate request body
    const { error, value } = reviewSchema.validate(req.body);
    if (error) {
      logger.error("❌ Review validation failed:", error.details);
      return res.status(400).json({
        error: "Validation failed",
        details: error.details[0].message,
        code: "VALIDATION_ERROR",
      });
    }

    // Check if product exists
    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({
        error: "Product not found",
        code: "PRODUCT_NOT_FOUND",
      });
    }

    // Create review
    const review = await Review.create({
      product_id: productId,
      user_id: req.user?.id || null,
      user_name: value.user_name || "Anonymous User",
      ...value,
      source: "api",
    });

    // Update product review statistics
    await product.updateReviewStats(value.rating);

    // Queue for AI processing (in a real system, this would be async)
    processReviewAsync(review.id);

    // Log analytics
    await AnalyticsEvent.create({
      event_type: "review_created",
      event_category: "user_behavior",
      event_name: "New Review Added",
      product_id: productId,
      user_id: req.user?.id,
      event_data: {
        review_id: review.id,
        rating: value.rating,
        text_length: value.text.length,
        has_images: value.images.length > 0,
      },
    });

    res.status(201).json({
      success: true,
      data: {
        id: review.id,
        message: "Review created successfully",
        ai_processing_queued: true,
      },
    });
  } catch (error) {
    logger.error("❌ Error creating review:", error);
    res.status(500).json({
      error: "Failed to create review",
      code: "REVIEW_CREATE_ERROR",
    });
  }
});

/**
 * POST /api/reviews/product/:productId/bulk
 * Add multiple reviews for a product (for data import/seeding)
 */
router.post("/product/:productId/bulk", async (req, res) => {
  try {
    const { productId } = req.params;

    // Validate request body
    const { error, value } = bulkReviewSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: "Validation failed",
        details: error.details[0].message,
        code: "VALIDATION_ERROR",
      });
    }

    // Check if product exists
    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({
        error: "Product not found",
        code: "PRODUCT_NOT_FOUND",
      });
    }

    const createdReviews = [];
    const errors = [];

    // Process reviews in batch
    for (let i = 0; i < value.reviews.length; i++) {
      try {
        const review = await Review.create({
          product_id: productId,
          ...value.reviews[i],
          source: "import",
        });
        createdReviews.push(review);
      } catch (reviewError) {
        errors.push({
          index: i,
          error: reviewError.message,
          review_data: value.reviews[i],
        });
      }
    }

    // Update product statistics
    if (createdReviews.length > 0) {
      const avgRating =
        createdReviews.reduce((sum, r) => sum + r.rating, 0) /
        createdReviews.length;
      await product.updateReviewStats(avgRating);

      // Trigger AI analysis if enough reviews
      if (product.needsAIAnalysis()) {
        triggerAIAnalysisAsync(productId);
      }
    }

    res.status(201).json({
      success: true,
      data: {
        created_count: createdReviews.length,
        error_count: errors.length,
        errors: errors,
        message: `Successfully imported ${createdReviews.length} reviews`,
      },
    });
  } catch (error) {
    logger.error("❌ Error bulk creating reviews:", error);
    res.status(500).json({
      error: "Failed to bulk create reviews",
      code: "BULK_REVIEW_CREATE_ERROR",
    });
  }
});

/**
 * POST /api/reviews/product/:productId/analyze
 * Manually trigger AI analysis for a product's reviews
 */
router.post("/product/:productId/analyze", async (req, res) => {
  try {
    const { productId } = req.params;
    const { force = false } = req.body;

    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({
        error: "Product not found",
        code: "PRODUCT_NOT_FOUND",
      });
    }

    // Check if analysis is needed
    if (!force && !product.needsAIAnalysis()) {
      return res.status(400).json({
        error: "AI analysis not needed",
        code: "ANALYSIS_NOT_NEEDED",
        last_analysis: product.last_ai_analysis,
        reason: "Recent analysis exists",
      });
    }

    // Get reviews for analysis
    const reviews = await Review.getReviewsForAIAnalysis(productId);
    if (reviews.length < 3) {
      return res.status(400).json({
        error: "Not enough reviews for analysis",
        code: "INSUFFICIENT_REVIEWS",
        current_count: reviews.length,
        minimum_required: 3,
      });
    }

    // Start analysis
    logger.info(`🚀 Manual AI analysis started for product: ${productId}`);

    const analysisResult = await generateAISummary(product, reviews);

    // Save summary
    let summary = await ReviewSummary.findOne({
      where: { product_id: productId },
    });

    if (summary) {
      summary = await updateExistingSummary(summary, analysisResult);
    } else {
      summary = await createNewSummary(productId, analysisResult);
    }

    // Update product
    product.last_ai_analysis = new Date();
    product.ai_analysis_version =
      analysisResult.workflow_metadata?.workflow_version;
    await product.save();

    res.json({
      success: true,
      data: {
        analysis_id: summary.id,
        reviews_analyzed:
          analysisResult.workflow_metadata?.reviews_analyzed || reviews.length,
        confidence_score:
          analysisResult.analysis?.executive_summary?.confidence_score,
        processing_time_ms:
          analysisResult.workflow_metadata?.processing_time_ms,
        message: "AI analysis completed successfully",
      },
    });
  } catch (error) {
    logger.error("❌ Error in manual AI analysis:", error);

    await AnalyticsEvent.create({
      event_type: "ai_analysis_failed",
      event_category: "ai_system",
      event_name: "Manual AI Analysis Failed",
      product_id: productId,
      error_message: error.message,
      severity: "high",
    });

    res.status(500).json({
      error: "AI analysis failed",
      code: "ANALYSIS_ERROR",
      message: error.message,
    });
  }
});

// Helper Functions

/**
 * Generate AI summary using multi-agent workflow
 */
async function generateAISummary(product, reviews) {
  const startTime = Date.now();

  try {
    logger.info(
      `🤖 Starting multi-agent AI analysis for ${reviews.length} reviews`
    );

    const productInfo = {
      name: product.name,
      category: product.category,
      brand: product.brand,
      price: product.price,
      priceRange: product.price_range,
    };

    // Execute the advanced multi-agent workflow
    const result = await aiWorkflow.executeWorkflow(reviews, productInfo);

    // Log performance metrics
    await AnalyticsEvent.logAIAnalysis(product.id, {
      success: result.success,
      processing_time_ms: Date.now() - startTime,
      reviews_count: reviews.length,
      confidence_score: result.analysis?.executive_summary?.confidence_score,
      model_version: "gemini-1.5-pro-latest",
      workflow_version: "1.0",
      agent_success_rate: result.workflow_metadata?.success_rate,
    });

    return result;
  } catch (error) {
    // Log failure
    await AnalyticsEvent.logAIAnalysis(product.id, {
      success: false,
      processing_time_ms: Date.now() - startTime,
      error_message: error.message,
      reviews_count: reviews.length,
    });

    throw error;
  }
}

/**
 * Create new review summary from AI analysis
 */
async function createNewSummary(productId, analysisResult) {
  const analysis = analysisResult.analysis;
  const agentDetails = analysisResult.agent_details;

  return await ReviewSummary.create({
    product_id: productId,
    customer_facing_summary: analysis.executive_summary.customer_facing,
    business_facing_summary: analysis.executive_summary.business_facing,
    key_differentiators: analysis.executive_summary.key_differentiators || [],
    purchase_recommendation: analysis.executive_summary.purchase_recommendation,
    confidence_score: analysis.executive_summary.confidence_score,

    // Sentiment data
    overall_sentiment:
      agentDetails.sentiment_analysis?.primary_sentiment?.overall || "neutral",
    sentiment_confidence:
      agentDetails.sentiment_analysis?.primary_sentiment?.confidence || 0.5,
    positive_percent:
      agentDetails.sentiment_analysis?.primary_sentiment?.distribution
        ?.positive_percent || 33,
    neutral_percent:
      agentDetails.sentiment_analysis?.primary_sentiment?.distribution
        ?.neutral_percent || 33,
    negative_percent:
      agentDetails.sentiment_analysis?.primary_sentiment?.distribution
        ?.negative_percent || 33,
    emotional_intensity:
      agentDetails.sentiment_analysis?.emotional_intelligence
        ?.emotional_intensity || 5,
    emotional_profile:
      agentDetails.sentiment_analysis?.emotional_intelligence || {},

    // Theme data
    primary_themes: agentDetails.theme_analysis?.primary_themes || [],
    theme_count:
      agentDetails.theme_analysis?.theme_intelligence
        ?.total_themes_identified || 0,
    critical_themes:
      agentDetails.theme_analysis?.theme_intelligence?.critical_themes || [],
    emerging_themes: agentDetails.theme_analysis?.emerging_themes || [],

    // Quality data
    overall_quality_score:
      agentDetails.quality_assessment?.quality_score?.overall_quality || 5,
    build_quality_score:
      agentDetails.quality_assessment?.quality_score?.build_quality || 5,
    material_quality_score:
      agentDetails.quality_assessment?.quality_score?.material_quality || 5,
    durability_score:
      agentDetails.quality_assessment?.quality_score?.durability_score || 5,
    value_perception:
      agentDetails.quality_assessment?.quality_intelligence
        ?.value_proposition || "good",
    quality_trend:
      agentDetails.quality_assessment?.quality_indicators?.quality_trend ||
      "stable",

    // Business intelligence
    strategic_insights:
      agentDetails.business_intelligence?.strategic_insights || {},
    competitive_intelligence: analysisResult.competitive_intelligence || {},
    customer_segments:
      agentDetails.business_intelligence?.strategic_insights
        ?.customer_segments || [],
    growth_opportunities:
      agentDetails.business_intelligence?.growth_strategies
        ?.product_development || [],

    // Action items
    action_items: analysis.prioritized_action_items || [],
    critical_actions:
      analysis.prioritized_action_items?.filter(
        (item) => item.priority === "critical"
      ) || [],
    improvement_areas: agentDetails.quality_assessment?.improvement_areas || [],

    // Metadata
    reviews_analyzed_count:
      analysisResult.workflow_metadata?.reviews_analyzed || 0,
    ai_model_version: "gemini-1.5-pro-latest",
    workflow_version: analysisResult.workflow_metadata?.workflow_version,
    processing_time_ms: analysisResult.workflow_metadata?.processing_time_ms,
    agent_success_rate: analysisResult.workflow_metadata?.success_rate,
  });
}

/**
 * Update existing summary with new analysis
 */
async function updateExistingSummary(summary, analysisResult) {
  const analysis = analysisResult.analysis;
  const agentDetails = analysisResult.agent_details;

  // Update all fields with new analysis data
  await summary.update({
    customer_facing_summary: analysis.executive_summary.customer_facing,
    business_facing_summary: analysis.executive_summary.business_facing,
    key_differentiators: analysis.executive_summary.key_differentiators || [],
    purchase_recommendation: analysis.executive_summary.purchase_recommendation,
    confidence_score: analysis.executive_summary.confidence_score,

    overall_sentiment:
      agentDetails.sentiment_analysis?.primary_sentiment?.overall ||
      summary.overall_sentiment,
    sentiment_confidence:
      agentDetails.sentiment_analysis?.primary_sentiment?.confidence ||
      summary.sentiment_confidence,
    positive_percent:
      agentDetails.sentiment_analysis?.primary_sentiment?.distribution
        ?.positive_percent || summary.positive_percent,
    neutral_percent:
      agentDetails.sentiment_analysis?.primary_sentiment?.distribution
        ?.neutral_percent || summary.neutral_percent,
    negative_percent:
      agentDetails.sentiment_analysis?.primary_sentiment?.distribution
        ?.negative_percent || summary.negative_percent,

    primary_themes:
      agentDetails.theme_analysis?.primary_themes || summary.primary_themes,
    action_items: analysis.prioritized_action_items || summary.action_items,

    reviews_analyzed_count:
      analysisResult.workflow_metadata?.reviews_analyzed || 0,
    analysis_date: new Date(),
    processing_time_ms: analysisResult.workflow_metadata?.processing_time_ms,
    agent_success_rate: analysisResult.workflow_metadata?.success_rate,
    needs_refresh: false,
  });

  return summary;
}

/**
 * Format summary response for API consumption
 */
function formatSummaryResponse(summary, includeDetails) {
  const baseResponse = {
    id: summary.id,
    summary: summary.customer_facing_summary,
    sentiment: summary.getSentimentSummary(),
    themes: summary.getTopThemes(5),
    action_items: summary.getCriticalActionItems(),
    quality_score: summary.overall_quality_score,
    recommendation: summary.purchase_recommendation,
    confidence_score: summary.confidence_score,
  };

  if (includeDetails) {
    baseResponse.detailed_analysis = {
      business_summary: summary.business_facing_summary,
      all_themes: summary.primary_themes,
      all_action_items: summary.action_items,
      quality_breakdown: {
        overall: summary.overall_quality_score,
        build: summary.build_quality_score,
        material: summary.material_quality_score,
        durability: summary.durability_score,
      },
      strategic_insights: summary.strategic_insights,
      competitive_intelligence: summary.competitive_intelligence,
      emotional_profile: summary.emotional_profile,
    };
  }

  return baseResponse;
}

/**
 * Async functions for background processing
 */
async function processReviewAsync(reviewId) {
  try {
    // In a real system, this would be queued for background processing
    const review = await Review.findByPk(reviewId);
    if (review && review.needsAIProcessing()) {
      // Process individual review with AI
      const themes = await extractReviewThemes(review.text);
      const sentiment = await analyzeSentiment(review.text);

      await review.update({
        ai_themes: themes,
        ai_sentiment: sentiment.overall,
        ai_sentiment_confidence: sentiment.confidence,
        ai_processed: true,
        ai_processing_date: new Date(),
      });
    }
  } catch (error) {
    logger.error("Error processing review async:", error);
  }
}

async function triggerAIAnalysisAsync(productId) {
  try {
    // In a real system, this would be queued for background processing
    setTimeout(async () => {
      const product = await Product.findByPk(productId);
      const reviews = await Review.getReviewsForAIAnalysis(productId);

      if (reviews.length >= 3) {
        await generateAISummary(product, reviews);
      }
    }, 5000); // Delay to avoid immediate processing
  } catch (error) {
    logger.error("Error triggering AI analysis async:", error);
  }
}

async function extractReviewThemes(text) {
  // Simplified theme extraction - in production would use full AI pipeline
  const themes = [];
  if (text.toLowerCase().includes("quality")) themes.push("Product Quality");
  if (text.toLowerCase().includes("delivery"))
    themes.push("Delivery Experience");
  if (
    text.toLowerCase().includes("price") ||
    text.toLowerCase().includes("value")
  )
    themes.push("Value for Money");
  return themes;
}

async function analyzeSentiment(text) {
  // Simplified sentiment analysis - in production would use Gemini
  const positiveWords = [
    "good",
    "great",
    "excellent",
    "amazing",
    "love",
    "perfect",
  ];
  const negativeWords = [
    "bad",
    "terrible",
    "awful",
    "hate",
    "worst",
    "disappointed",
  ];

  const lowerText = text.toLowerCase();
  const positiveCount = positiveWords.filter((word) =>
    lowerText.includes(word)
  ).length;
  const negativeCount = negativeWords.filter((word) =>
    lowerText.includes(word)
  ).length;

  if (positiveCount > negativeCount) {
    return { overall: "positive", confidence: 0.7 };
  } else if (negativeCount > positiveCount) {
    return { overall: "negative", confidence: 0.7 };
  } else {
    return { overall: "neutral", confidence: 0.6 };
  }
}

module.exports = router;
