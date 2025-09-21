const winston = require('winston');
const cron = require('node-cron');

// Import models and AI services
const { Product, Review, ReviewSummary, ReviewTheme, AnalyticsEvent } = require('../models');
const geminiClient = require('../ai/geminiClient');
const ReviewAnalysisWorkflow = require('../ai/reviewAnalysisWorkflow');

// Configure logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [new winston.transports.Console()]
});

class ReviewProcessor {
  constructor() {
    this.isProcessing = false;
    this.batchSize = 50;
    this.aiWorkflow = new ReviewAnalysisWorkflow();
    
    // Initialize scheduled processing
    this.initializeScheduler();
    
    logger.info('🏭 Review Processing Pipeline initialized');
  }

  /**
   * Initialize automated processing scheduler
   */
  initializeScheduler() {
    // Process pending reviews every 10 minutes
    cron.schedule('*/10 * * * *', () => {
      this.processNewReviews();
    });

    // Generate AI summaries for products every hour
    cron.schedule('0 * * * *', () => {
      this.generateAISummaries();
    });

    // Cleanup old data every day at 3 AM
    cron.schedule('0 3 * * *', () => {
      this.cleanupOldData();
    });

    logger.info('⏰ Scheduled processing jobs initialized');
  }

  /**
   * Process individual reviews that haven't been processed by AI yet
   */
  async processNewReviews() {
    if (this.isProcessing) {
      logger.info('⏳ Review processing already in progress, skipping...');
      return;
    }

    try {
      this.isProcessing = true;
      logger.info('🔄 Starting new review processing...');

      // Get unprocessed reviews
      const unprocessedReviews = await Review.findAll({
        where: {
          ai_processed: false,
          moderation_status: 'approved',
          is_spam: false,
          is_inappropriate: false
        },
        limit: this.batchSize,
        include: [{
          model: Product,
          as: 'product',
          attributes: ['id', 'name', 'category', 'brand']
        }]
      });

      if (unprocessedReviews.length === 0) {
        logger.info('✅ No unprocessed reviews found');
        return;
      }

      logger.info(`📋 Processing ${unprocessedReviews.length} individual reviews`);

      let processedCount = 0;
      let errorCount = 0;

      // Process reviews in batches to avoid overwhelming the API
      for (let i = 0; i < unprocessedReviews.length; i += 10) {
        const batch = unprocessedReviews.slice(i, i + 10);
        
        await Promise.all(batch.map(async (review) => {
          try {
            await this.processIndividualReview(review);
            processedCount++;
          } catch (error) {
            logger.error(`❌ Error processing review ${review.id}:`, error);
            errorCount++;
          }
        }));

        // Add delay between batches to respect rate limits
        if (i + 10 < unprocessedReviews.length) {
          await this.delay(1000); // 1 second delay
        }
      }

      // Log batch processing results
      await AnalyticsEvent.create({
        event_type: 'batch_review_processing',
        event_category: 'ai_system',
        event_name: 'Batch Review Processing Completed',
        event_data: {
          processed_count: processedCount,
          error_count: errorCount,
          batch_size: unprocessedReviews.length
        }
      });

      logger.info(`✅ Batch processing completed: ${processedCount} processed, ${errorCount} errors`);

    } catch (error) {
      logger.error('❌ Error in batch review processing:', error);
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Process individual review to extract themes and sentiment
   */
  async processIndividualReview(review) {
    try {
      const startTime = Date.now();
      
      // Use Gemini for individual review analysis
      const analysisPrompt = `
Analyze this single product review and extract:

1. Primary sentiment (positive/neutral/negative) with confidence
2. Key themes mentioned (max 5)
3. Emotional indicators
4. Quality signals

Review: "${review.text}"
Product: ${review.product?.name}
Rating: ${review.rating}/5

Return JSON:
{
  "sentiment": "positive|neutral|negative",
  "sentiment_confidence": 0.85,
  "themes": ["Product Quality", "Value for Money"],
  "emotional_indicators": ["satisfaction", "excitement"],
  "quality_signals": ["durable", "well-made"],
  "key_points": ["Main positive/negative points"]
}
`;

      const result = await geminiClient.model.generateContent([{ text: analysisPrompt }]);
      const response = await result.response;
      const analysisText = response.text();
      
      // Parse response
      const analysis = this.parseReviewAnalysis(analysisText);
      
      // Update review with AI analysis
      await review.update({
        ai_sentiment: analysis.sentiment,
        ai_sentiment_confidence: analysis.sentiment_confidence,
        ai_themes: analysis.themes || [],
        ai_emotion_scores: {
          emotional_indicators: analysis.emotional_indicators || [],
          key_points: analysis.key_points || []
        },
        ai_quality_indicators: {
          quality_signals: analysis.quality_signals || []
        },
        ai_processed: true,
        ai_processing_date: new Date()
      });

      // Track processing time
      const processingTime = Date.now() - startTime;
      
      logger.info(`✅ Processed review ${review.id} in ${processingTime}ms`);
      
      return analysis;

    } catch (error) {
      logger.error(`❌ Error processing individual review ${review.id}:`, error);
      
      // Mark as processed with error to avoid reprocessing
      await review.update({
        ai_processed: true,
        ai_processing_date: new Date(),
        ai_sentiment: 'neutral',
        ai_sentiment_confidence: 0.1
      });
      
      throw error;
    }
  }

  /**
   * Generate AI summaries for products that need them
   */
  async generateAISummaries() {
    try {
      logger.info('🤖 Starting AI summary generation...');

      // Find products that need AI analysis
      const products = await Product.findAll({
        where: {
          is_active: true,
          ai_analysis_enabled: true,
          total_reviews: { [require('sequelize').Op.gte]: 5 } // Minimum 5 reviews
        },
        include: [{
          model: ReviewSummary,
          as: 'reviewSummary',
          required: false,
          where: { is_active: true }
        }]
      });

      const productsNeedingAnalysis = products.filter(product => {
        return !product.reviewSummary || 
               product.reviewSummary.shouldRefresh() ||
               product.needsAIAnalysis();
      });

      if (productsNeedingAnalysis.length === 0) {
        logger.info('✅ No products need AI analysis');
        return;
      }

      logger.info(`🎯 ${productsNeedingAnalysis.length} products need AI analysis`);

      let successCount = 0;
      let errorCount = 0;

      // Process products one by one to manage resources
      for (const product of productsNeedingAnalysis.slice(0, 5)) { // Limit to 5 at a time
        try {
          await this.generateProductAISummary(product);
          successCount++;
          
          // Delay between products
          await this.delay(2000); // 2 seconds
          
        } catch (error) {
          logger.error(`❌ Error generating summary for product ${product.id}:`, error);
          errorCount++;
        }
      }

      logger.info(`✅ AI summary generation completed: ${successCount} success, ${errorCount} errors`);

    } catch (error) {
      logger.error('❌ Error in AI summary generation:', error);
    }
  }

  /**
   * Generate comprehensive AI summary for a single product
   */
  async generateProductAISummary(product) {
    const startTime = Date.now();
    
    try {
      logger.info(`🤖 Generating AI summary for product: ${product.name}`);

      // Get reviews for analysis
      const reviews = await Review.getReviewsForAIAnalysis(product.id, 100);
      
      if (reviews.length < 3) {
        logger.warn(`⚠️ Product ${product.id} has insufficient reviews (${reviews.length})`);
        return;
      }

      // Product context for AI
      const productInfo = {
        name: product.name,
        category: product.category,
        brand: product.brand,
        price: product.price,
        priceRange: product.price_range,
        averageRating: product.average_rating,
        totalReviews: product.total_reviews
      };

      // Execute multi-agent workflow
      const analysisResult = await this.aiWorkflow.executeWorkflow(reviews, productInfo);
      
      if (!analysisResult.success) {
        throw new Error('Multi-agent workflow failed');
      }

      // Save or update summary
      await this.saveProductSummary(product, analysisResult, reviews.length);

      // Update product metadata
      await product.update({
        last_ai_analysis: new Date(),
        ai_analysis_version: analysisResult.workflow_metadata?.workflow_version || '1.0'
      });

      // Extract and save themes
      await this.extractAndSaveThemes(product.id, analysisResult);

      // Log success analytics
      await AnalyticsEvent.logAIAnalysis(product.id, {
        success: true,
        processing_time_ms: Date.now() - startTime,
        reviews_count: reviews.length,
        confidence_score: analysisResult.analysis?.executive_summary?.confidence_score,
        model_version: 'gemini-1.5-pro-latest',
        workflow_version: analysisResult.workflow_metadata?.workflow_version,
        agent_success_rate: analysisResult.workflow_metadata?.success_rate
      });

      logger.info(`✅ AI summary generated for ${product.name} (${reviews.length} reviews analyzed)`);
      
    } catch (error) {
      // Log failure analytics
      await AnalyticsEvent.logAIAnalysis(product.id, {
        success: false,
        processing_time_ms: Date.now() - startTime,
        error_message: error.message,
        reviews_count: 0
      });
      
      throw error;
    }
  }

  /**
   * Save comprehensive product summary from multi-agent analysis
   */
  async saveProductSummary(product, analysisResult, reviewCount) {
    const analysis = analysisResult.analysis;
    const agentDetails = analysisResult.agent_details;
    
    // Check if summary exists
    let summary = await ReviewSummary.findOne({
      where: { product_id: product.id }
    });

    const summaryData = {
      product_id: product.id,
      customer_facing_summary: analysis.executive_summary?.customer_facing || 'Summary not available',
      business_facing_summary: analysis.executive_summary?.business_facing || 'Business analysis not available',
      key_differentiators: analysis.executive_summary?.key_differentiators || [],
      purchase_recommendation: analysis.executive_summary?.purchase_recommendation || 'neutral',
      confidence_score: analysis.executive_summary?.confidence_score || 0.5,
      
      // Sentiment data from sentiment agent
      overall_sentiment: agentDetails.sentiment_analysis?.primary_sentiment?.overall || 'neutral',
      sentiment_confidence: agentDetails.sentiment_analysis?.primary_sentiment?.confidence || 0.5,
      positive_percent: agentDetails.sentiment_analysis?.primary_sentiment?.distribution?.positive_percent || 33,
      neutral_percent: agentDetails.sentiment_analysis?.primary_sentiment?.distribution?.neutral_percent || 33,
      negative_percent: agentDetails.sentiment_analysis?.primary_sentiment?.distribution?.negative_percent || 33,
      emotional_intensity: agentDetails.sentiment_analysis?.emotional_intelligence?.emotional_intensity || 5,
      emotional_profile: agentDetails.sentiment_analysis?.emotional_intelligence || {},
      
      // Theme data from theme agent
      primary_themes: agentDetails.theme_analysis?.primary_themes || [],
      theme_count: agentDetails.theme_analysis?.theme_intelligence?.total_themes_identified || 0,
      critical_themes: agentDetails.theme_analysis?.theme_intelligence?.critical_themes || [],
      emerging_themes: agentDetails.theme_analysis?.emerging_themes || [],
      
      // Quality data from quality agent
      overall_quality_score: agentDetails.quality_assessment?.quality_score?.overall_quality || 5,
      build_quality_score: agentDetails.quality_assessment?.quality_score?.build_quality || 5,
      material_quality_score: agentDetails.quality_assessment?.quality_score?.material_quality || 5,
      durability_score: agentDetails.quality_assessment?.quality_score?.durability_score || 5,
      value_perception: agentDetails.quality_assessment?.quality_intelligence?.value_proposition || 'good',
      quality_trend: agentDetails.quality_assessment?.quality_indicators?.quality_trend || 'stable',
      
      // Business intelligence from business agent
      strategic_insights: agentDetails.business_intelligence?.strategic_insights || {},
      competitive_intelligence: analysisResult.competitive_intelligence || {},
      customer_segments: agentDetails.business_intelligence?.strategic_insights?.customer_segments || [],
      growth_opportunities: agentDetails.business_intelligence?.growth_strategies?.product_development || [],
      
      // Action items from synthesis agent
      action_items: analysis.prioritized_action_items || [],
      critical_actions: analysis.prioritized_action_items?.filter(item => item.priority === 'critical') || [],
      improvement_areas: agentDetails.quality_assessment?.improvement_areas || [],
      
      // Metadata
      reviews_analyzed_count: reviewCount,
      analysis_date: new Date(),
      ai_model_version: 'gemini-1.5-pro-latest',
      workflow_version: analysisResult.workflow_metadata?.workflow_version || '1.0',
      processing_time_ms: analysisResult.workflow_metadata?.processing_time_ms,
      agent_success_rate: analysisResult.workflow_metadata?.success_rate || 1.0,
      is_active: true,
      needs_refresh: false
    };

    if (summary) {
      await summary.update(summaryData);
      logger.info(`📝 Updated existing summary for product ${product.id}`);
    } else {
      summary = await ReviewSummary.create(summaryData);
      logger.info(`✨ Created new summary for product ${product.id}`);
    }

    return summary;
  }

  /**
   * Extract and save individual themes from analysis
   */
  async extractAndSaveThemes(productId, analysisResult) {
    try {
      const themes = analysisResult.agent_details?.theme_analysis?.primary_themes || [];
      
      if (themes.length === 0) {
        logger.info(`⚠️ No themes found for product ${productId}`);
        return;
      }

      // Deactivate old themes
      await ReviewTheme.update(
        { is_active: false },
        { where: { product_id: productId } }
      );

      // Create new themes
      for (const themeData of themes) {
        const theme = await ReviewTheme.create({
          product_id: productId,
          theme_name: themeData.theme || 'Unknown Theme',
          theme_category: this.categorizeTheme(themeData.theme),
          frequency: themeData.frequency || 0,
          frequency_percent: themeData.frequency_percent || 0,
          positive_mentions: Math.round((themeData.sentiment_distribution?.positive || 0) * (themeData.frequency || 0) / 100),
          neutral_mentions: Math.round((themeData.sentiment_distribution?.neutral || 0) * (themeData.frequency || 0) / 100),
          negative_mentions: Math.round((themeData.sentiment_distribution?.negative || 0) * (themeData.frequency || 0) / 100),
          sentiment_score: this.calculateSentimentScore(themeData.sentiment_distribution),
          business_impact: themeData.business_impact?.impact_type === 'conversion_driver' ? 'high' : 'medium',
          impact_score: themeData.business_impact?.score || 5,
          key_phrases: themeData.key_phrases || [],
          semantic_cluster: themeData.semantic_cluster || [],
          sub_themes: themeData.sub_themes || [],
          positive_examples: [],
          negative_examples: [],
          improvement_signals: themeData.improvement_signals || [],
          confidence_score: 0.8,
          is_active: true,
          analysis_version: '1.0',
          extraction_method: 'ai_semantic'
        });

        logger.info(`🏷️ Created theme: ${theme.theme_name} for product ${productId}`);
      }

    } catch (error) {
      logger.error(`❌ Error extracting themes for product ${productId}:`, error);
    }
  }

  /**
   * Cleanup old data to manage storage
   */
  async cleanupOldData() {
    try {
      logger.info('🧹 Starting data cleanup...');

      // Cleanup old analytics events (keep last 90 days)
      const deletedEvents = await AnalyticsEvent.cleanup(90);
      
      // Deactivate old summaries that haven't been viewed in 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const deactivatedSummaries = await ReviewSummary.update(
        { is_active: false },
        {
          where: {
            analysis_date: { [require('sequelize').Op.lt]: thirtyDaysAgo },
            view_count: 0
          }
        }
      );

      logger.info(`🧹 Cleanup completed: ${deletedEvents} events deleted, ${deactivatedSummaries[0]} summaries deactivated`);

    } catch (error) {
      logger.error('❌ Error during data cleanup:', error);
    }
  }

  /**
   * Manual trigger for processing specific product
   */
  async processProduct(productId, forceRefresh = false) {
    try {
      const product = await Product.findByPk(productId);
      if (!product) {
        throw new Error(`Product ${productId} not found`);
      }

      if (!forceRefresh && !product.needsAIAnalysis()) {
        logger.info(`⏩ Product ${productId} doesn't need analysis`);
        return { skipped: true };
      }

      await this.generateProductAISummary(product);
      return { success: true };

    } catch (error) {
      logger.error(`❌ Error processing product ${productId}:`, error);
      throw error;
    }
  }

  /**
   * Get processing status and statistics
   */
  async getProcessingStats() {
    try {
      const [
        unprocessedReviews,
        activeSummaries,
        recentAnalyses,
        totalProducts
      ] = await Promise.all([
        Review.count({ where: { ai_processed: false, moderation_status: 'approved' } }),
        ReviewSummary.count({ where: { is_active: true } }),
        AnalyticsEvent.count({
          where: {
            event_type: 'ai_analysis_completed',
            event_timestamp: {
              [require('sequelize').Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000)
            }
          }
        }),
        Product.count({ where: { is_active: true, ai_analysis_enabled: true } })
      ]);

      return {
        unprocessed_reviews: unprocessedReviews,
        active_summaries: activeSummaries,
        analyses_last_24h: recentAnalyses,
        total_products: totalProducts,
        coverage_percentage: totalProducts > 0 ? (activeSummaries / totalProducts) * 100 : 0,
        is_processing: this.isProcessing
      };

    } catch (error) {
      logger.error('❌ Error getting processing stats:', error);
      throw error;
    }
  }

  // Helper methods

  parseReviewAnalysis(analysisText) {
    try {
      const cleanedText = analysisText
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .replace(/^[^{]*/, '')
        .replace(/[^}]*$/, '');

      return JSON.parse(cleanedText);
    } catch (error) {
      logger.error('Failed to parse review analysis:', error);
      return {
        sentiment: 'neutral',
        sentiment_confidence: 0.5,
        themes: [],
        emotional_indicators: [],
        quality_signals: [],
        key_points: []
      };
    }
  }

  categorizeTheme(themeName) {
    const name = themeName.toLowerCase();
    if (name.includes('quality') || name.includes('build') || name.includes('material')) {
      return 'product_quality';
    } else if (name.includes('delivery') || name.includes('shipping')) {
      return 'delivery';
    } else if (name.includes('service') || name.includes('support')) {
      return 'customer_service';
    } else if (name.includes('package') || name.includes('packaging')) {
      return 'packaging';
    } else if (name.includes('value') || name.includes('price') || name.includes('money')) {
      return 'value_for_money';
    } else if (name.includes('design') || name.includes('appearance') || name.includes('look')) {
      return 'design';
    } else if (name.includes('function') || name.includes('feature')) {
      return 'functionality';
    } else if (name.includes('durable') || name.includes('lasting')) {
      return 'durability';
    } else if (name.includes('experience') || name.includes('use')) {
      return 'user_experience';
    } else {
      return 'other';
    }
  }

  calculateSentimentScore(distribution) {
    if (!distribution) return 0;
    const positive = distribution.positive || 0;
    const negative = distribution.negative || 0;
    const total = positive + (distribution.neutral || 0) + negative;
    return total > 0 ? (positive - negative) / total : 0;
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Export singleton instance
module.exports = new ReviewProcessor();

