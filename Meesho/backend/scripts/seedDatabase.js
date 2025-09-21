#!/usr/bin/env node

const winston = require('winston');
const { sequelize, Product, Review, ReviewSummary, ReviewTheme, AnalyticsEvent } = require('../models');
const sampleData = require('../data/sampleData');
const ReviewProcessor = require('../services/ReviewProcessor');

// Configure logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.colorize(),
    winston.format.simple()
  ),
  transports: [new winston.transports.Console()]
});

class DatabaseSeeder {
  constructor() {
    this.stats = {
      productsCreated: 0,
      reviewsCreated: 0,
      summariesGenerated: 0,
      themesExtracted: 0,
      errors: 0
    };
  }

  async seedDatabase(options = {}) {
    const { 
      clearExisting = false, 
      generateAI = true,
      skipExistingProducts = true 
    } = options;

    try {
      logger.info('🌱 Starting database seeding process...');
      
      // Initialize database
      await this.initializeDatabase(clearExisting);
      
      // Get complete dataset
      const { products, reviews, scenarios } = sampleData.getCompleteDataset();
      
      logger.info(`📊 Dataset loaded: ${products.length} products, ${reviews.length} reviews`);
      
      // Seed products
      await this.seedProducts(products, skipExistingProducts);
      
      // Seed reviews
      await this.seedReviews(reviews);
      
      // Generate AI analysis if requested
      if (generateAI) {
        await this.generateAIAnalysis(products);
      }
      
      // Log demo scenarios
      await this.logDemoScenarios(scenarios);
      
      // Display final statistics
      this.displayFinalStats();
      
      logger.info('✅ Database seeding completed successfully!');
      
      return this.stats;
      
    } catch (error) {
      logger.error('❌ Database seeding failed:', error);
      throw error;
    }
  }

  async initializeDatabase(clearExisting) {
    try {
      logger.info('🗄️ Initializing database...');
      
      // Test connection
      await sequelize.authenticate();
      logger.info('✅ Database connection established');
      
      if (clearExisting) {
        logger.warn('🗑️ Clearing existing data...');
        
        // Drop and recreate tables
        await sequelize.sync({ force: true });
        logger.info('✅ Database tables recreated');
      } else {
        // Just sync without clearing
        await sequelize.sync({ alter: true });
        logger.info('✅ Database tables synchronized');
      }
      
    } catch (error) {
      logger.error('❌ Database initialization failed:', error);
      throw error;
    }
  }

  async seedProducts(products, skipExisting) {
    try {
      logger.info(`📦 Seeding ${products.length} products...`);
      
      for (const productData of products) {
        try {
          if (skipExisting) {
            const existing = await Product.findByPk(productData.id);
            if (existing) {
              logger.info(`⏩ Skipping existing product: ${productData.name}`);
              continue;
            }
          }
          
          const product = await Product.create({
            ...productData,
            is_active: true,
            ai_analysis_enabled: true,
            total_reviews: 0,
            average_rating: 0
          });
          
          this.stats.productsCreated++;
          logger.info(`✅ Created product: ${product.name} (${product.category})`);
          
        } catch (error) {
          this.stats.errors++;
          logger.error(`❌ Failed to create product ${productData.name}:`, error.message);
        }
      }
      
      logger.info(`📦 Product seeding completed: ${this.stats.productsCreated} products created`);
      
    } catch (error) {
      logger.error('❌ Product seeding failed:', error);
      throw error;
    }
  }

  async seedReviews(reviews) {
    try {
      logger.info(`📝 Seeding ${reviews.length} reviews...`);
      
      // Group reviews by product for batch processing
      const reviewsByProduct = reviews.reduce((acc, review) => {
        if (!acc[review.product_id]) {
          acc[review.product_id] = [];
        }
        acc[review.product_id].push(review);
        return acc;
      }, {});
      
      for (const [productId, productReviews] of Object.entries(reviewsByProduct)) {
        try {
          const product = await Product.findByPk(productId);
          if (!product) {
            logger.warn(`⚠️ Product ${productId} not found, skipping reviews`);
            continue;
          }
          
          logger.info(`📝 Adding ${productReviews.length} reviews for ${product.name}`);
          
          let successCount = 0;
          for (const reviewData of productReviews) {
            try {
              const review = await Review.create({
                ...reviewData,
                product_id: productId,
                ai_processed: false // Will be processed by AI later
              });
              
              successCount++;
              this.stats.reviewsCreated++;
              
            } catch (error) {
              this.stats.errors++;
              logger.error(`❌ Failed to create review:`, error.message);
            }
          }
          
          // Update product statistics
          await this.updateProductStats(product);
          
          logger.info(`✅ Added ${successCount}/${productReviews.length} reviews for ${product.name}`);
          
        } catch (error) {
          this.stats.errors++;
          logger.error(`❌ Failed to process reviews for product ${productId}:`, error);
        }
      }
      
      logger.info(`📝 Review seeding completed: ${this.stats.reviewsCreated} reviews created`);
      
    } catch (error) {
      logger.error('❌ Review seeding failed:', error);
      throw error;
    }
  }

  async updateProductStats(product) {
    try {
      const reviews = await Review.findAll({
        where: { 
          product_id: product.id,
          moderation_status: 'approved'
        }
      });
      
      if (reviews.length === 0) return;
      
      const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
      const averageRating = (totalRating / reviews.length).toFixed(2);
      
      await product.update({
        total_reviews: reviews.length,
        average_rating: parseFloat(averageRating)
      });
      
    } catch (error) {
      logger.error(`❌ Failed to update product stats for ${product.id}:`, error);
    }
  }

  async generateAIAnalysis(products) {
    try {
      logger.info('🤖 Starting AI analysis generation...');
      
      let analysisCount = 0;
      let failCount = 0;
      
      for (const productData of products) {
        try {
          const product = await Product.findByPk(productData.id);
          if (!product) continue;
          
          // Check if product has enough reviews
          const reviewCount = await Review.count({
            where: { 
              product_id: product.id,
              moderation_status: 'approved'
            }
          });
          
          if (reviewCount < 3) {
            logger.info(`⏩ Skipping AI analysis for ${product.name} (insufficient reviews: ${reviewCount})`);
            continue;
          }
          
          logger.info(`🤖 Generating AI analysis for ${product.name} (${reviewCount} reviews)...`);
          
          // Process individual reviews first
          await this.processProductReviews(product.id);
          
          // Generate comprehensive summary
          const result = await ReviewProcessor.processProduct(product.id, true);
          
          if (result.success) {
            analysisCount++;
            this.stats.summariesGenerated++;
            
            // Count themes generated
            const themeCount = await ReviewTheme.count({
              where: { product_id: product.id, is_active: true }
            });
            this.stats.themesExtracted += themeCount;
            
            logger.info(`✅ AI analysis completed for ${product.name} (${themeCount} themes extracted)`);
          } else {
            failCount++;
            logger.warn(`⚠️ AI analysis skipped for ${product.name}`);
          }
          
          // Add delay to respect API limits
          await this.delay(3000);
          
        } catch (error) {
          failCount++;
          this.stats.errors++;
          logger.error(`❌ AI analysis failed for ${productData.name}:`, error.message);
          
          // Continue with next product
          await this.delay(1000);
        }
      }
      
      logger.info(`🤖 AI analysis completed: ${analysisCount} successful, ${failCount} failed`);
      
    } catch (error) {
      logger.error('❌ AI analysis generation failed:', error);
      throw error;
    }
  }

  async processProductReviews(productId) {
    try {
      const reviews = await Review.findAll({
        where: {
          product_id: productId,
          ai_processed: false,
          moderation_status: 'approved'
        },
        limit: 20 // Process a subset for demo
      });
      
      for (const review of reviews) {
        try {
          // Simple sentiment analysis for demo
          const sentiment = this.analyzeSentiment(review.text, review.rating);
          const themes = this.extractThemes(review.text);
          
          await review.update({
            ai_sentiment: sentiment.overall,
            ai_sentiment_confidence: sentiment.confidence,
            ai_themes: themes,
            ai_processed: true,
            ai_processing_date: new Date()
          });
          
        } catch (error) {
          logger.error(`❌ Failed to process review ${review.id}:`, error);
        }
      }
      
    } catch (error) {
      logger.error(`❌ Failed to process reviews for product ${productId}:`, error);
    }
  }

  async logDemoScenarios(scenarios) {
    try {
      logger.info('📋 Logging demo scenarios...');
      
      for (const scenario of scenarios) {
        await AnalyticsEvent.create({
          event_type: 'demo_scenario_created',
          event_category: 'system',
          event_name: 'Demo Scenario Logged',
          event_data: {
            scenario_name: scenario.name,
            description: scenario.description,
            expected_insights: scenario.expected_insights
          }
        });
      }
      
      logger.info(`📋 ${scenarios.length} demo scenarios logged`);
      
    } catch (error) {
      logger.error('❌ Failed to log demo scenarios:', error);
    }
  }

  displayFinalStats() {
    logger.info('\n📊 DATABASE SEEDING STATISTICS');
    logger.info('=====================================');
    logger.info(`✅ Products Created: ${this.stats.productsCreated}`);
    logger.info(`📝 Reviews Created: ${this.stats.reviewsCreated}`);
    logger.info(`🤖 AI Summaries Generated: ${this.stats.summariesGenerated}`);
    logger.info(`🏷️ Themes Extracted: ${this.stats.themesExtracted}`);
    logger.info(`❌ Errors Encountered: ${this.stats.errors}`);
    logger.info('=====================================\n');
    
    if (this.stats.summariesGenerated > 0) {
      logger.info('🎯 DEMO READY! You can now test the following endpoints:');
      logger.info('• GET /api/products - List all products');
      logger.info('• GET /api/reviews/product/:id/summary - Get AI summary');
      logger.info('• GET /api/reviews/product/:id/themes - Get extracted themes');
      logger.info('• GET /api/analytics/dashboard - View analytics dashboard');
      logger.info('• GET /api/demo - Access demo scenarios\n');
    }
  }

  // Helper methods for basic AI processing
  analyzeSentiment(text, rating) {
    // Simple rule-based sentiment analysis
    const positiveWords = ['good', 'great', 'excellent', 'amazing', 'love', 'perfect', 'happy', 'satisfied'];
    const negativeWords = ['bad', 'terrible', 'awful', 'hate', 'worst', 'disappointed', 'poor', 'waste'];
    
    const lowerText = text.toLowerCase();
    const positiveCount = positiveWords.filter(word => lowerText.includes(word)).length;
    const negativeCount = negativeWords.filter(word => lowerText.includes(word)).length;
    
    let overall;
    let confidence = 0.6;
    
    if (rating >= 4 && positiveCount > negativeCount) {
      overall = 'positive';
      confidence = 0.8;
    } else if (rating <= 2 || negativeCount > positiveCount) {
      overall = 'negative';
      confidence = 0.7;
    } else {
      overall = 'neutral';
      confidence = 0.5;
    }
    
    return { overall, confidence };
  }

  extractThemes(text) {
    const themes = [];
    const lowerText = text.toLowerCase();
    
    if (lowerText.includes('quality') || lowerText.includes('build') || lowerText.includes('material')) {
      themes.push('Product Quality');
    }
    if (lowerText.includes('delivery') || lowerText.includes('shipping') || lowerText.includes('fast')) {
      themes.push('Delivery Experience');
    }
    if (lowerText.includes('price') || lowerText.includes('value') || lowerText.includes('money') || lowerText.includes('cost')) {
      themes.push('Value for Money');
    }
    if (lowerText.includes('service') || lowerText.includes('support') || lowerText.includes('help')) {
      themes.push('Customer Service');
    }
    if (lowerText.includes('size') || lowerText.includes('fit') || lowerText.includes('sizing')) {
      themes.push('Size and Fit');
    }
    if (lowerText.includes('design') || lowerText.includes('look') || lowerText.includes('appearance') || lowerText.includes('color')) {
      themes.push('Design and Appearance');
    }
    
    return themes;
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// CLI execution
async function main() {
  const args = process.argv.slice(2);
  const options = {
    clearExisting: args.includes('--clear'),
    generateAI: !args.includes('--no-ai'),
    skipExistingProducts: !args.includes('--force-products')
  };
  
  logger.info('🚀 Meesho Smart Review Summary - Database Seeder');
  logger.info('================================================');
  
  if (options.clearExisting) {
    logger.warn('⚠️ WARNING: This will clear all existing data!');
    logger.warn('⚠️ Press Ctrl+C to cancel or wait 5 seconds to continue...');
    await new Promise(resolve => setTimeout(resolve, 5000));
  }
  
  const seeder = new DatabaseSeeder();
  
  try {
    await seeder.seedDatabase(options);
    process.exit(0);
  } catch (error) {
    logger.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

// Export for programmatic use
module.exports = DatabaseSeeder;

// Run if called directly
if (require.main === module) {
  main();
}

