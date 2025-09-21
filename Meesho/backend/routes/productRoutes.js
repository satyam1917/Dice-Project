const express = require('express');
const router = express.Router();
const Joi = require('joi');
const winston = require('winston');
const { Op } = require('sequelize');

// Import models
const { Product, Review, ReviewSummary, ReviewTheme, UserInteraction } = require('../models');

// Configure logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [new winston.transports.Console()]
});

// Validation schemas
const productSchema = Joi.object({
  name: Joi.string().min(1).max(500).required(),
  description: Joi.string().optional(),
  category: Joi.string().valid(
    'electronics', 'fashion', 'home', 'beauty', 
    'sports', 'books', 'toys', 'automotive', 'other'
  ).required(),
  subcategory: Joi.string().optional(),
  brand: Joi.string().optional(),
  price: Joi.number().min(0).optional(),
  currency: Joi.string().valid('INR', 'USD', 'EUR', 'GBP').default('INR'),
  image_urls: Joi.array().items(Joi.string().uri()).default([]),
  specifications: Joi.object().default({}),
  seller_name: Joi.string().optional(),
  tags: Joi.array().items(Joi.string()).default([]),
  metadata: Joi.object().default({})
});

/**
 * GET /api/products
 * Get all products with filtering and pagination
 */
router.get('/', async (req, res) => {
  try {
    const {
      category,
      brand,
      price_range,
      search,
      has_ai_summary = false,
      min_rating,
      min_reviews = 0,
      sort_by = 'created_at',
      sort_order = 'DESC',
      limit = 20,
      offset = 0
    } = req.query;

    // Build where clause
    const whereClause = { is_active: true };

    if (category) {
      whereClause.category = category;
    }

    if (brand) {
      whereClause.brand = { [Op.iLike]: `%${brand}%` };
    }

    if (price_range) {
      whereClause.price_range = price_range;
    }

    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
        { brand: { [Op.iLike]: `%${search}%` } }
      ];
    }

    if (min_rating) {
      whereClause.average_rating = { [Op.gte]: parseFloat(min_rating) };
    }

    if (min_reviews) {
      whereClause.total_reviews = { [Op.gte]: parseInt(min_reviews) };
    }

    // Include AI summary if requested
    const includeOptions = [];
    if (has_ai_summary === 'true') {
      includeOptions.push({
        model: ReviewSummary,
        as: 'reviewSummary',
        where: { is_active: true },
        required: true
      });
    }

    // Determine sort order
    let orderBy = [['created_at', 'DESC']];
    if (sort_by === 'name') orderBy = [['name', sort_order]];
    else if (sort_by === 'price') orderBy = [['price', sort_order]];
    else if (sort_by === 'rating') orderBy = [['average_rating', sort_order]];
    else if (sort_by === 'reviews') orderBy = [['total_reviews', sort_order]];
    else if (sort_by === 'updated_at') orderBy = [['updated_at', sort_order]];

    const products = await Product.findAll({
      where: whereClause,
      include: includeOptions,
      order: orderBy,
      limit: parseInt(limit),
      offset: parseInt(offset),
      attributes: [
        'id', 'name', 'description', 'category', 'subcategory', 
        'brand', 'price', 'currency', 'price_range', 
        'image_urls', 'average_rating', 'total_reviews', 
        'seller_name', 'tags', 'created_at', 'updated_at'
      ]
    });

    res.json({
      success: true,
      data: products.map(product => ({
        ...product.toJSON(),
        has_ai_summary: !!product.reviewSummary,
        ai_summary_confidence: product.reviewSummary?.confidence_score,
        needs_ai_analysis: product.needsAIAnalysis()
      })),
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        has_more: products.length === parseInt(limit)
      },
      filters_applied: {
        category, brand, price_range, search, 
        has_ai_summary, min_rating, min_reviews
      }
    });

  } catch (error) {
    logger.error('❌ Error fetching products:', error);
    res.status(500).json({
      error: 'Failed to fetch products',
      code: 'PRODUCTS_FETCH_ERROR'
    });
  }
});

/**
 * GET /api/products/:productId
 * Get detailed product information including AI insights
 */
router.get('/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    const { include_ai_details = false } = req.query;

    const includeOptions = [
      {
        model: ReviewSummary,
        as: 'reviewSummary',
        required: false,
        where: { is_active: true }
      }
    ];

    if (include_ai_details === 'true') {
      includeOptions.push({
        model: ReviewTheme,
        as: 'themes',
        where: { is_active: true },
        required: false,
        limit: 10,
        order: [['frequency', 'DESC']]
      });
    }

    const product = await Product.findByPk(productId, {
      include: includeOptions
    });

    if (!product) {
      return res.status(404).json({
        error: 'Product not found',
        code: 'PRODUCT_NOT_FOUND'
      });
    }

    // Get recent review stats
    const reviewStats = await getRecentReviewStats(productId);

    // Track product view
    await UserInteraction.create({
      session_id: req.headers['x-session-id'] || 'anonymous',
      product_id: productId,
      interaction_type: 'view_product',
      interaction_category: 'engagement',
      page_context: 'product_detail',
      source_component: 'product_detail_page'
    });

    const response = {
      ...product.toJSON(),
      review_stats: reviewStats,
      ai_analysis: {
        has_summary: !!product.reviewSummary,
        needs_refresh: product.reviewSummary?.shouldRefresh() || false,
        last_analysis: product.last_ai_analysis,
        confidence_score: product.reviewSummary?.confidence_score
      }
    };

    if (include_ai_details === 'true' && product.reviewSummary) {
      response.ai_insights = {
        sentiment_summary: product.reviewSummary.getSentimentSummary(),
        top_themes: product.reviewSummary.getTopThemes(10),
        critical_actions: product.reviewSummary.getCriticalActionItems(),
        quality_scores: {
          overall: product.reviewSummary.overall_quality_score,
          build: product.reviewSummary.build_quality_score,
          material: product.reviewSummary.material_quality_score,
          durability: product.reviewSummary.durability_score
        },
        recommendation: product.reviewSummary.purchase_recommendation
      };
    }

    res.json({
      success: true,
      data: response
    });

  } catch (error) {
    logger.error('❌ Error fetching product details:', error);
    res.status(500).json({
      error: 'Failed to fetch product details',
      code: 'PRODUCT_DETAIL_ERROR'
    });
  }
});

/**
 * POST /api/products
 * Create a new product
 */
router.post('/', async (req, res) => {
  try {
    // Validate request body
    const { error, value } = productSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.details[0].message,
        code: 'VALIDATION_ERROR'
      });
    }

    // Create product
    const product = await Product.create({
      ...value,
      seller_id: req.user?.id || null
    });

    logger.info(`✅ New product created: ${product.id} - ${product.name}`);

    res.status(201).json({
      success: true,
      data: {
        id: product.id,
        name: product.name,
        category: product.category,
        message: 'Product created successfully'
      }
    });

  } catch (error) {
    logger.error('❌ Error creating product:', error);
    res.status(500).json({
      error: 'Failed to create product',
      code: 'PRODUCT_CREATE_ERROR'
    });
  }
});

/**
 * PUT /api/products/:productId
 * Update an existing product
 */
router.put('/:productId', async (req, res) => {
  try {
    const { productId } = req.params;

    // Validate request body
    const { error, value } = productSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.details[0].message,
        code: 'VALIDATION_ERROR'
      });
    }

    // Find and update product
    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({
        error: 'Product not found',
        code: 'PRODUCT_NOT_FOUND'
      });
    }

    await product.update(value);

    // If product details changed significantly, mark summary for refresh
    const significantFields = ['name', 'description', 'category', 'price'];
    const hasSignificantChanges = significantFields.some(field => 
      req.body[field] !== undefined && req.body[field] !== product[field]
    );

    if (hasSignificantChanges) {
      const summary = await ReviewSummary.findOne({
        where: { product_id: productId }
      });
      
      if (summary) {
        await summary.update({
          needs_refresh: true,
          refresh_reason: 'Product details updated'
        });
      }
    }

    res.json({
      success: true,
      data: {
        id: product.id,
        message: 'Product updated successfully',
        summary_marked_for_refresh: hasSignificantChanges
      }
    });

  } catch (error) {
    logger.error('❌ Error updating product:', error);
    res.status(500).json({
      error: 'Failed to update product',
      code: 'PRODUCT_UPDATE_ERROR'
    });
  }
});

/**
 * DELETE /api/products/:productId
 * Soft delete a product (mark as inactive)
 */
router.delete('/:productId', async (req, res) => {
  try {
    const { productId } = req.params;

    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({
        error: 'Product not found',
        code: 'PRODUCT_NOT_FOUND'
      });
    }

    // Soft delete by marking as inactive
    await product.update({ is_active: false });

    // Also deactivate associated AI summary
    const summary = await ReviewSummary.findOne({
      where: { product_id: productId }
    });
    
    if (summary) {
      await summary.update({ is_active: false });
    }

    logger.info(`🗑️ Product soft deleted: ${productId} - ${product.name}`);

    res.json({
      success: true,
      data: {
        id: productId,
        message: 'Product deactivated successfully'
      }
    });

  } catch (error) {
    logger.error('❌ Error deleting product:', error);
    res.status(500).json({
      error: 'Failed to delete product',
      code: 'PRODUCT_DELETE_ERROR'
    });
  }
});

/**
 * GET /api/products/:productId/similar
 * Get similar products based on AI analysis and category
 */
router.get('/:productId/similar', async (req, res) => {
  try {
    const { productId } = req.params;
    const { limit = 5 } = req.query;

    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({
        error: 'Product not found',
        code: 'PRODUCT_NOT_FOUND'
      });
    }

    // Find similar products based on category, price range, and brand
    const similarProducts = await Product.findAll({
      where: {
        id: { [Op.ne]: productId },
        is_active: true,
        [Op.or]: [
          { 
            category: product.category,
            price_range: product.price_range
          },
          { 
            category: product.category,
            brand: product.brand
          },
          {
            brand: product.brand,
            price_range: product.price_range
          }
        ]
      },
      include: [{
        model: ReviewSummary,
        as: 'reviewSummary',
        required: false,
        where: { is_active: true }
      }],
      order: [
        ['average_rating', 'DESC'],
        ['total_reviews', 'DESC']
      ],
      limit: parseInt(limit),
      attributes: [
        'id', 'name', 'brand', 'price', 'currency', 
        'price_range', 'image_urls', 'average_rating', 
        'total_reviews'
      ]
    });

    // Track similar products view
    await UserInteraction.create({
      session_id: req.headers['x-session-id'] || 'anonymous',
      product_id: productId,
      interaction_type: 'view_similar_products',
      interaction_category: 'engagement',
      interaction_data: {
        similar_count: similarProducts.length,
        search_criteria: ['category', 'price_range', 'brand']
      }
    });

    res.json({
      success: true,
      data: similarProducts.map(p => ({
        ...p.toJSON(),
        has_ai_summary: !!p.reviewSummary,
        similarity_reason: getSimilarityReason(product, p)
      })),
      metadata: {
        base_product: {
          id: product.id,
          name: product.name,
          category: product.category,
          brand: product.brand,
          price_range: product.price_range
        },
        similarity_factors: ['category', 'price_range', 'brand']
      }
    });

  } catch (error) {
    logger.error('❌ Error fetching similar products:', error);
    res.status(500).json({
      error: 'Failed to fetch similar products',
      code: 'SIMILAR_PRODUCTS_ERROR'
    });
  }
});

/**
 * GET /api/products/:productId/analytics
 * Get product analytics and performance metrics
 */
router.get('/:productId/analytics', async (req, res) => {
  try {
    const { productId } = req.params;
    const { timeframe = '30d' } = req.query;

    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({
        error: 'Product not found',
        code: 'PRODUCT_NOT_FOUND'
      });
    }

    // Calculate date range
    let startDate = new Date();
    if (timeframe === '7d') {
      startDate.setDate(startDate.getDate() - 7);
    } else if (timeframe === '30d') {
      startDate.setDate(startDate.getDate() - 30);
    } else if (timeframe === '90d') {
      startDate.setDate(startDate.getDate() - 90);
    }

    // Get engagement metrics
    const engagementMetrics = await UserInteraction.getEngagementMetrics(productId, timeframe);
    
    // Get conversion funnel
    const conversionFunnel = await UserInteraction.getConversionFunnel(productId);
    
    // Get review analytics
    const reviewAnalytics = await getReviewAnalytics(productId, startDate);
    
    // Get AI summary performance
    const summaryPerformance = await getSummaryPerformance(productId);

    res.json({
      success: true,
      data: {
        product_id: productId,
        timeframe: timeframe,
        engagement: engagementMetrics,
        conversion_funnel: conversionFunnel,
        reviews: reviewAnalytics,
        ai_summary: summaryPerformance,
        generated_at: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('❌ Error fetching product analytics:', error);
    res.status(500).json({
      error: 'Failed to fetch product analytics',
      code: 'PRODUCT_ANALYTICS_ERROR'
    });
  }
});

/**
 * GET /api/products/categories
 * Get all product categories with counts
 */
router.get('/meta/categories', async (req, res) => {
  try {
    const categories = await Product.findAll({
      where: { is_active: true },
      attributes: [
        'category',
        [Product.sequelize.fn('COUNT', Product.sequelize.col('id')), 'count'],
        [Product.sequelize.fn('AVG', Product.sequelize.col('average_rating')), 'avg_rating'],
        [Product.sequelize.fn('SUM', Product.sequelize.col('total_reviews')), 'total_reviews']
      ],
      group: ['category'],
      order: [[Product.sequelize.fn('COUNT', Product.sequelize.col('id')), 'DESC']]
    });

    res.json({
      success: true,
      data: categories.map(cat => ({
        category: cat.category,
        product_count: parseInt(cat.dataValues.count),
        avg_rating: parseFloat(cat.dataValues.avg_rating) || 0,
        total_reviews: parseInt(cat.dataValues.total_reviews) || 0
      }))
    });

  } catch (error) {
    logger.error('❌ Error fetching categories:', error);
    res.status(500).json({
      error: 'Failed to fetch categories',
      code: 'CATEGORIES_FETCH_ERROR'
    });
  }
});

// Helper Functions

async function getRecentReviewStats(productId) {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const recentReviews = await Review.findAll({
    where: {
      product_id: productId,
      review_date: { [Op.gte]: thirtyDaysAgo },
      moderation_status: 'approved'
    },
    attributes: ['rating', 'ai_sentiment', 'review_date']
  });

  if (recentReviews.length === 0) {
    return {
      recent_count: 0,
      recent_avg_rating: null,
      sentiment_trend: 'stable',
      rating_trend: 'stable'
    };
  }

  const avgRating = recentReviews.reduce((sum, r) => sum + r.rating, 0) / recentReviews.length;
  
  const sentiments = recentReviews.map(r => r.ai_sentiment).filter(Boolean);
  const positiveCount = sentiments.filter(s => s === 'positive').length;
  const sentimentTrend = positiveCount / sentiments.length > 0.6 ? 'improving' : 
                        positiveCount / sentiments.length < 0.4 ? 'declining' : 'stable';

  return {
    recent_count: recentReviews.length,
    recent_avg_rating: avgRating.toFixed(2),
    sentiment_trend: sentimentTrend,
    rating_trend: avgRating > 3.5 ? 'positive' : avgRating < 2.5 ? 'negative' : 'stable'
  };
}

async function getReviewAnalytics(productId, startDate) {
  const reviews = await Review.findAll({
    where: {
      product_id: productId,
      review_date: { [Op.gte]: startDate },
      moderation_status: 'approved'
    },
    attributes: ['rating', 'ai_sentiment', 'review_date', 'helpful_votes', 'quality_score']
  });

  const ratingDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  const sentimentDistribution = { positive: 0, neutral: 0, negative: 0 };

  reviews.forEach(review => {
    ratingDistribution[review.rating]++;
    if (review.ai_sentiment) {
      sentimentDistribution[review.ai_sentiment]++;
    }
  });

  return {
    total_reviews: reviews.length,
    avg_rating: reviews.length > 0 ? 
      (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(2) : 0,
    rating_distribution: ratingDistribution,
    sentiment_distribution: sentimentDistribution,
    avg_helpfulness: reviews.length > 0 ?
      (reviews.reduce((sum, r) => sum + (r.helpful_votes || 0), 0) / reviews.length).toFixed(1) : 0,
    avg_quality_score: reviews.length > 0 ?
      (reviews.reduce((sum, r) => sum + (r.quality_score || 0), 0) / reviews.length).toFixed(3) : 0
  };
}

async function getSummaryPerformance(productId) {
  const summary = await ReviewSummary.findOne({
    where: { product_id: productId, is_active: true }
  });

  if (!summary) {
    return { has_summary: false };
  }

  return {
    has_summary: true,
    confidence_score: summary.confidence_score,
    view_count: summary.view_count,
    helpful_votes: summary.helpful_votes,
    last_updated: summary.analysis_date,
    needs_refresh: summary.shouldRefresh(),
    processing_time_ms: summary.processing_time_ms,
    agent_success_rate: summary.agent_success_rate
  };
}

function getSimilarityReason(baseProduct, similarProduct) {
  const reasons = [];
  
  if (baseProduct.category === similarProduct.category) {
    reasons.push('same category');
  }
  if (baseProduct.brand === similarProduct.brand) {
    reasons.push('same brand');
  }
  if (baseProduct.price_range === similarProduct.price_range) {
    reasons.push('similar price range');
  }
  
  return reasons.join(', ') || 'general similarity';
}

module.exports = router;

