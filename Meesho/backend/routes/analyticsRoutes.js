const express = require('express');
const router = express.Router();
const winston = require('winston');
const { Op } = require('sequelize');

// Import models
const { 
  Product, Review, ReviewSummary, ReviewTheme, 
  UserInteraction, AnalyticsEvent 
} = require('../models');

// Configure logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [new winston.transports.Console()]
});

/**
 * GET /api/analytics/dashboard
 * Get comprehensive dashboard analytics
 */
router.get('/dashboard', async (req, res) => {
  try {
    const { timeframe = '7d' } = req.query;
    
    logger.info(`📊 Dashboard analytics requested for timeframe: ${timeframe}`);

    // Calculate date range
    const startDate = getStartDate(timeframe);

    // Get all dashboard metrics in parallel
    const [
      systemHealth,
      aiPerformance,
      userEngagement,
      businessMetrics,
      contentStats,
      errorAnalysis
    ] = await Promise.all([
      getSystemHealthMetrics(startDate),
      getAIPerformanceMetrics(startDate),
      getUserEngagementMetrics(startDate),
      getBusinessMetrics(startDate),
      getContentStats(startDate),
      getErrorAnalysis(startDate)
    ]);

    res.json({
      success: true,
      data: {
        timeframe,
        generated_at: new Date().toISOString(),
        system_health: systemHealth,
        ai_performance: aiPerformance,
        user_engagement: userEngagement,
        business_metrics: businessMetrics,
        content_stats: contentStats,
        error_analysis: errorAnalysis
      }
    });

  } catch (error) {
    logger.error('❌ Error generating dashboard analytics:', error);
    res.status(500).json({
      error: 'Failed to generate dashboard analytics',
      code: 'DASHBOARD_ANALYTICS_ERROR'
    });
  }
});

/**
 * GET /api/analytics/ai-performance
 * Detailed AI system performance analytics
 */
router.get('/ai-performance', async (req, res) => {
  try {
    const { timeframe = '7d', model_version, workflow_version } = req.query;
    const startDate = getStartDate(timeframe);

    const whereClause = {
      event_timestamp: { [Op.gte]: startDate },
      event_category: 'ai_system'
    };

    if (model_version) {
      whereClause.model_version = model_version;
    }

    if (workflow_version) {
      whereClause.workflow_version = workflow_version;
    }

    // Get AI system events
    const aiEvents = await AnalyticsEvent.findAll({
      where: whereClause,
      attributes: [
        'event_type', 'processing_time_ms', 'tokens_consumed', 
        'cost_estimate', 'confidence_score', 'quality_score',
        'error_message', 'event_timestamp'
      ]
    });

    // Process metrics
    const performanceMetrics = processAIPerformanceData(aiEvents);
    
    // Get model usage statistics
    const modelStats = await getModelUsageStats(startDate);
    
    // Get workflow success rates
    const workflowStats = await getWorkflowSuccessRates(startDate);

    res.json({
      success: true,
      data: {
        timeframe,
        performance_metrics: performanceMetrics,
        model_statistics: modelStats,
        workflow_statistics: workflowStats,
        recommendations: generateAIRecommendations(performanceMetrics)
      }
    });

  } catch (error) {
    logger.error('❌ Error fetching AI performance analytics:', error);
    res.status(500).json({
      error: 'Failed to fetch AI performance analytics',
      code: 'AI_PERFORMANCE_ERROR'
    });
  }
});

/**
 * GET /api/analytics/user-engagement
 * User engagement and behavior analytics
 */
router.get('/user-engagement', async (req, res) => {
  try {
    const { 
      timeframe = '7d', 
      segment, 
      device_type,
      interaction_type 
    } = req.query;
    
    const startDate = getStartDate(timeframe);

    const whereClause = {
      interaction_timestamp: { [Op.gte]: startDate }
    };

    if (segment) {
      whereClause.customer_type = segment;
    }

    if (device_type) {
      whereClause.device_type = device_type;
    }

    if (interaction_type) {
      whereClause.interaction_type = interaction_type;
    }

    // Get user interactions
    const interactions = await UserInteraction.findAll({
      where: whereClause,
      include: [{
        model: Product,
        as: 'product',
        attributes: ['category', 'brand', 'price_range']
      }]
    });

    // Process engagement data
    const engagementAnalytics = processEngagementData(interactions);
    
    // Get conversion funnel
    const funnelAnalytics = buildConversionFunnel(interactions);
    
    // Get user journey insights
    const journeyInsights = analyzeUserJourneys(interactions);
    
    // Get engagement trends
    const trends = calculateEngagementTrends(interactions, timeframe);

    res.json({
      success: true,
      data: {
        timeframe,
        total_interactions: interactions.length,
        engagement_analytics: engagementAnalytics,
        conversion_funnel: funnelAnalytics,
        user_journey: journeyInsights,
        trends: trends,
        segments: analyzeUserSegments(interactions)
      }
    });

  } catch (error) {
    logger.error('❌ Error fetching engagement analytics:', error);
    res.status(500).json({
      error: 'Failed to fetch engagement analytics',
      code: 'ENGAGEMENT_ANALYTICS_ERROR'
    });
  }
});

/**
 * GET /api/analytics/business-intelligence
 * Business intelligence and revenue insights
 */
router.get('/business-intelligence', async (req, res) => {
  try {
    const { timeframe = '30d', category, brand } = req.query;
    const startDate = getStartDate(timeframe);

    // Get products with filters
    const whereClause = { is_active: true };
    if (category) whereClause.category = category;
    if (brand) whereClause.brand = brand;

    const products = await Product.findAll({
      where: whereClause,
      include: [
        {
          model: ReviewSummary,
          as: 'reviewSummary',
          required: false,
          where: { is_active: true }
        },
        {
          model: Review,
          as: 'reviews',
          required: false,
          where: {
            review_date: { [Op.gte]: startDate },
            moderation_status: 'approved'
          }
        }
      ]
    });

    // Generate business insights
    const insights = generateBusinessIntelligence(products);
    
    // Get market positioning data
    const marketPosition = analyzeMarketPosition(products);
    
    // Get competitive intelligence
    const competitiveIntel = extractCompetitiveIntelligence(products);
    
    // Get growth opportunities
    const growthOpportunities = identifyGrowthOpportunities(products);

    res.json({
      success: true,
      data: {
        timeframe,
        filters: { category, brand },
        business_insights: insights,
        market_position: marketPosition,
        competitive_intelligence: competitiveIntel,
        growth_opportunities: growthOpportunities,
        performance_summary: summarizeBusinessPerformance(products)
      }
    });

  } catch (error) {
    logger.error('❌ Error generating business intelligence:', error);
    res.status(500).json({
      error: 'Failed to generate business intelligence',
      code: 'BUSINESS_INTELLIGENCE_ERROR'
    });
  }
});

/**
 * GET /api/analytics/themes
 * Theme analysis and trending insights
 */
router.get('/themes', async (req, res) => {
  try {
    const { 
      timeframe = '30d', 
      category, 
      sentiment,
      trend_direction,
      min_frequency = 10
    } = req.query;

    const startDate = getStartDate(timeframe);

    // Build where clause for themes
    const whereClause = {
      is_active: true,
      frequency: { [Op.gte]: parseInt(min_frequency) },
      last_updated: { [Op.gte]: startDate }
    };

    if (sentiment) {
      if (sentiment === 'positive') {
        whereClause.sentiment_score = { [Op.gt]: 0.3 };
      } else if (sentiment === 'negative') {
        whereClause.sentiment_score = { [Op.lt]: -0.3 };
      }
    }

    if (trend_direction) {
      whereClause.trend_direction = trend_direction;
    }

    if (category) {
      // Join with products to filter by category
      whereClause['$product.category$'] = category;
    }

    const themes = await ReviewTheme.findAll({
      where: whereClause,
      include: [{
        model: Product,
        as: 'product',
        attributes: ['category', 'brand', 'name']
      }],
      order: [
        ['frequency', 'DESC'],
        ['impact_score', 'DESC']
      ]
    });

    // Analyze theme patterns
    const themeAnalytics = analyzeThemePatterns(themes);
    
    // Get trending themes
    const trendingThemes = themes.filter(t => t.trend_direction === 'increasing');
    
    // Get critical themes needing attention
    const criticalThemes = themes.filter(t => t.needsAttention());
    
    // Generate theme insights
    const themeInsights = generateThemeInsights(themes);

    res.json({
      success: true,
      data: {
        timeframe,
        total_themes: themes.length,
        theme_analytics: themeAnalytics,
        trending_themes: trendingThemes.slice(0, 10),
        critical_themes: criticalThemes.slice(0, 10),
        theme_insights: themeInsights,
        category_breakdown: groupThemesByCategory(themes)
      }
    });

  } catch (error) {
    logger.error('❌ Error fetching theme analytics:', error);
    res.status(500).json({
      error: 'Failed to fetch theme analytics',
      code: 'THEME_ANALYTICS_ERROR'
    });
  }
});

/**
 * GET /api/analytics/conversion
 * Conversion analytics and optimization insights
 */
router.get('/conversion', async (req, res) => {
  try {
    const { timeframe = '30d', category, device_type } = req.query;
    const startDate = getStartDate(timeframe);

    const whereClause = {
      interaction_timestamp: { [Op.gte]: startDate }
    };

    if (device_type) {
      whereClause.device_type = device_type;
    }

    // Get all interactions for conversion analysis
    const interactions = await UserInteraction.findAll({
      where: whereClause,
      include: [{
        model: Product,
        as: 'product',
        attributes: ['category', 'brand', 'price_range'],
        where: category ? { category } : {}
      }],
      order: [['interaction_timestamp', 'ASC']]
    });

    // Build conversion funnel
    const conversionFunnel = buildDetailedConversionFunnel(interactions);
    
    // Analyze conversion patterns
    const conversionPatterns = analyzeConversionPatterns(interactions);
    
    // Get conversion optimization opportunities
    const optimizationOpportunities = identifyOptimizationOpportunities(interactions);
    
    // Calculate conversion rates by segment
    const segmentConversions = calculateSegmentConversions(interactions);

    res.json({
      success: true,
      data: {
        timeframe,
        conversion_funnel: conversionFunnel,
        conversion_patterns: conversionPatterns,
        optimization_opportunities: optimizationOpportunities,
        segment_analysis: segmentConversions,
        conversion_insights: generateConversionInsights(interactions)
      }
    });

  } catch (error) {
    logger.error('❌ Error fetching conversion analytics:', error);
    res.status(500).json({
      error: 'Failed to fetch conversion analytics',
      code: 'CONVERSION_ANALYTICS_ERROR'
    });
  }
});

/**
 * POST /api/analytics/events
 * Log custom analytics event
 */
router.post('/events', async (req, res) => {
  try {
    const {
      event_type,
      event_category,
      event_name,
      event_data = {},
      product_id,
      user_id,
      session_id
    } = req.body;

    // Validate required fields
    if (!event_type || !event_category || !event_name) {
      return res.status(400).json({
        error: 'Missing required fields',
        required: ['event_type', 'event_category', 'event_name'],
        code: 'VALIDATION_ERROR'
      });
    }

    // Create analytics event
    const event = await AnalyticsEvent.create({
      event_type,
      event_category,
      event_name,
      event_data,
      product_id,
      user_id,
      session_id,
      source_system: 'api_client'
    });

    res.status(201).json({
      success: true,
      data: {
        event_id: event.id,
        message: 'Analytics event logged successfully'
      }
    });

  } catch (error) {
    logger.error('❌ Error logging analytics event:', error);
    res.status(500).json({
      error: 'Failed to log analytics event',
      code: 'EVENT_LOGGING_ERROR'
    });
  }
});

// Helper Functions

function getStartDate(timeframe) {
  const date = new Date();
  switch (timeframe) {
    case '1d': date.setDate(date.getDate() - 1); break;
    case '7d': date.setDate(date.getDate() - 7); break;
    case '30d': date.setDate(date.getDate() - 30); break;
    case '90d': date.setDate(date.getDate() - 90); break;
    default: date.setDate(date.getDate() - 7);
  }
  return date;
}

async function getSystemHealthMetrics(startDate) {
  const errorRate = await AnalyticsEvent.getErrorRate('24h');
  const performanceMetrics = await AnalyticsEvent.getPerformanceMetrics('24h');
  
  return {
    error_rate: errorRate,
    avg_response_time: performanceMetrics?.avg_processing_time_ms || 0,
    system_uptime: 0.999, // Would be calculated from monitoring system
    health_score: (1 - errorRate) * 0.6 + (performanceMetrics ? 0.4 : 0)
  };
}

async function getAIPerformanceMetrics(startDate) {
  const aiEvents = await AnalyticsEvent.findAll({
    where: {
      event_category: 'ai_system',
      event_timestamp: { [Op.gte]: startDate }
    }
  });

  const successfulAnalyses = aiEvents.filter(e => e.event_type === 'ai_analysis_completed');
  const failedAnalyses = aiEvents.filter(e => e.event_type === 'ai_analysis_failed');
  
  const totalAnalyses = successfulAnalyses.length + failedAnalyses.length;
  const successRate = totalAnalyses > 0 ? successfulAnalyses.length / totalAnalyses : 0;
  
  const avgProcessingTime = successfulAnalyses.length > 0 ?
    successfulAnalyses.reduce((sum, e) => sum + (e.processing_time_ms || 0), 0) / successfulAnalyses.length : 0;
  
  const avgConfidence = successfulAnalyses.length > 0 ?
    successfulAnalyses.reduce((sum, e) => sum + (e.confidence_score || 0), 0) / successfulAnalyses.length : 0;

  return {
    success_rate: successRate,
    avg_processing_time_ms: avgProcessingTime,
    avg_confidence_score: avgConfidence,
    total_analyses: totalAnalyses,
    total_tokens_consumed: aiEvents.reduce((sum, e) => sum + (e.tokens_consumed || 0), 0),
    estimated_cost: aiEvents.reduce((sum, e) => sum + parseFloat(e.cost_estimate || 0), 0)
  };
}

async function getUserEngagementMetrics(startDate) {
  const interactions = await UserInteraction.findAll({
    where: {
      interaction_timestamp: { [Op.gte]: startDate }
    }
  });

  const uniqueUsers = new Set(interactions.map(i => i.user_id || i.session_id)).size;
  const totalInteractions = interactions.length;
  const conversions = interactions.filter(i => i.led_to_conversion).length;
  
  const avgEngagement = interactions.length > 0 ?
    interactions.reduce((sum, i) => sum + (i.time_on_page || 0), 0) / interactions.length : 0;

  return {
    unique_users: uniqueUsers,
    total_interactions: totalInteractions,
    avg_interactions_per_user: uniqueUsers > 0 ? totalInteractions / uniqueUsers : 0,
    conversion_rate: totalInteractions > 0 ? conversions / totalInteractions : 0,
    avg_engagement_time: avgEngagement
  };
}

async function getBusinessMetrics(startDate) {
  const products = await Product.findAll({
    include: [{
      model: Review,
      as: 'reviews',
      where: {
        review_date: { [Op.gte]: startDate }
      },
      required: false
    }]
  });

  const totalProducts = products.length;
  const productsWithReviews = products.filter(p => p.reviews.length > 0).length;
  const avgRating = products.reduce((sum, p) => sum + (p.average_rating || 0), 0) / totalProducts;
  const totalReviews = products.reduce((sum, p) => sum + p.total_reviews, 0);

  return {
    total_products: totalProducts,
    products_with_reviews: productsWithReviews,
    coverage_rate: totalProducts > 0 ? productsWithReviews / totalProducts : 0,
    avg_product_rating: avgRating,
    total_reviews: totalReviews
  };
}

async function getContentStats(startDate) {
  const [summaries, themes, reviews] = await Promise.all([
    ReviewSummary.count({ where: { is_active: true } }),
    ReviewTheme.count({ where: { is_active: true } }),
    Review.count({
      where: {
        review_date: { [Op.gte]: startDate },
        moderation_status: 'approved'
      }
    })
  ]);

  return {
    active_summaries: summaries,
    active_themes: themes,
    recent_reviews: reviews,
    content_freshness: summaries > 0 ? (reviews / summaries) : 0
  };
}

async function getErrorAnalysis(startDate) {
  const errors = await AnalyticsEvent.findAll({
    where: {
      event_timestamp: { [Op.gte]: startDate },
      severity: ['critical', 'high']
    }
  });

  const errorTypes = {};
  errors.forEach(error => {
    errorTypes[error.event_type] = (errorTypes[error.event_type] || 0) + 1;
  });

  return {
    total_errors: errors.length,
    error_types: errorTypes,
    most_common_error: Object.keys(errorTypes).reduce((a, b) => 
      errorTypes[a] > errorTypes[b] ? a : b, 'none')
  };
}

function processAIPerformanceData(events) {
  return {
    total_events: events.length,
    avg_processing_time: events.reduce((sum, e) => sum + (e.processing_time_ms || 0), 0) / events.length,
    avg_confidence: events.reduce((sum, e) => sum + (e.confidence_score || 0), 0) / events.length,
    avg_quality: events.reduce((sum, e) => sum + (e.quality_score || 0), 0) / events.length
  };
}

function processEngagementData(interactions) {
  const interactionTypes = {};
  interactions.forEach(i => {
    interactionTypes[i.interaction_type] = (interactionTypes[i.interaction_type] || 0) + 1;
  });

  return {
    interaction_breakdown: interactionTypes,
    avg_session_length: interactions.reduce((sum, i) => sum + (i.time_on_page || 0), 0) / interactions.length,
    high_engagement_sessions: interactions.filter(i => i.engagement_depth === 'deep').length
  };
}

function generateAIRecommendations(metrics) {
  const recommendations = [];
  
  if (metrics.avg_processing_time > 5000) {
    recommendations.push({
      priority: 'high',
      area: 'performance',
      recommendation: 'Consider optimizing AI workflow - processing time is above 5 seconds',
      impact: 'user_experience'
    });
  }
  
  if (metrics.avg_confidence < 0.7) {
    recommendations.push({
      priority: 'medium',
      area: 'accuracy',
      recommendation: 'Review prompt engineering - confidence scores are below 70%',
      impact: 'analysis_quality'
    });
  }

  return recommendations;
}

// Additional helper functions would continue here...
// (truncated for brevity, but would include all the analysis functions)

function buildConversionFunnel(interactions) {
  const funnel = {
    view_summary: 0,
    click_theme: 0,
    view_reviews: 0,
    add_to_cart: 0,
    conversion: 0
  };

  interactions.forEach(i => {
    if (funnel.hasOwnProperty(i.interaction_type)) {
      funnel[i.interaction_type]++;
    }
    if (i.led_to_conversion) {
      funnel.conversion++;
    }
  });

  return funnel;
}

function analyzeUserJourneys(interactions) {
  // Group by user/session
  const journeys = {};
  interactions.forEach(i => {
    const key = i.user_id || i.session_id;
    if (!journeys[key]) journeys[key] = [];
    journeys[key].push(i);
  });

  const avgJourneyLength = Object.values(journeys).reduce((sum, journey) => 
    sum + journey.length, 0) / Object.keys(journeys).length;

  return {
    total_journeys: Object.keys(journeys).length,
    avg_journey_length: avgJourneyLength,
    conversion_journeys: Object.values(journeys).filter(journey => 
      journey.some(i => i.led_to_conversion)).length
  };
}

module.exports = router;

