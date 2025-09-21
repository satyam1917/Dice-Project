const { GoogleGenerativeAI } = require("@google/generative-ai");
const { ChatGoogleGenerativeAI } = require("@langchain/google-genai");
const winston = require("winston");
const config = require("../config");

// Configure logger
const logger = winston.createLogger({
  level: config.logging.level,
  format: winston.format.json(),
  transports: [new winston.transports.Console()],
});

class GeminiClient {
  constructor() {
    this.genAI = new GoogleGenerativeAI(config.googleApiKey);

    // LangChain integration for advanced workflows
    this.chatModel = new ChatGoogleGenerativeAI({
      modelName: config.geminiModel,
      temperature: config.ai.temperature,
      topP: config.ai.topP,
      maxOutputTokens: config.ai.maxTokens,
      topK: 40,
      apiKey: config.googleApiKey,
    });

    this.model = this.genAI.getGenerativeModel({
      model: config.geminiModel,
      generationConfig: {
        temperature: config.ai.temperature,
        topP: config.ai.topP,
        maxOutputTokens: config.ai.maxTokens,
        topK: 40,
        candidateCount: 1,
      },
      safetySettings: [
        {
          category: "HARM_CATEGORY_HARASSMENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE",
        },
        {
          category: "HARM_CATEGORY_HATE_SPEECH",
          threshold: "BLOCK_MEDIUM_AND_ABOVE",
        },
        {
          category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE",
        },
        {
          category: "HARM_CATEGORY_DANGEROUS_CONTENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE",
        },
      ],
    });

    logger.info("🤖 Gemini AI Client initialized with advanced capabilities");
  }

  /**
   * Advanced review analysis with multi-step reasoning
   */
  async analyzeReviews(reviews, productInfo = {}) {
    try {
      logger.info(
        `🔍 Starting advanced analysis for ${reviews.length} reviews`
      );

      const analysisPrompt = this.buildAdvancedAnalysisPrompt(
        reviews,
        productInfo
      );

      const result = await this.model.generateContent([
        {
          text: analysisPrompt,
        },
      ]);

      const response = await result.response;
      const analysisText = response.text();

      // Parse the JSON response
      const analysis = this.parseAnalysisResponse(analysisText);

      // Enhance with additional insights
      const enhancedAnalysis = await this.enhanceWithAdvancedInsights(
        analysis,
        reviews
      );

      logger.info("✅ Advanced review analysis completed successfully");
      return enhancedAnalysis;
    } catch (error) {
      logger.error("❌ Error in advanced review analysis:", error);
      throw new Error("Failed to analyze reviews: " + error.message);
    }
  }

  /**
   * Build sophisticated analysis prompt with multiple reasoning steps
   */
  buildAdvancedAnalysisPrompt(reviews, productInfo) {
    const reviewsText = reviews
      .map((r) => `Review ${r.id}: "${r.text}" (Rating: ${r.rating})`)
      .join("\n\n");

    return `
# MEESHO SMART REVIEW ANALYSIS SYSTEM
## Advanced AI Review Summarization & Insights Engine

You are an expert e-commerce review analyst with deep understanding of customer psychology, product quality assessment, and actionable business intelligence extraction.

**PRODUCT CONTEXT:**
- Product Name: ${productInfo.name || "Not specified"}
- Category: ${productInfo.category || "General"}
- Price Range: ${productInfo.priceRange || "Not specified"}
- Brand: ${productInfo.brand || "Not specified"}

**REVIEWS TO ANALYZE:**
${reviewsText}

**ANALYSIS FRAMEWORK:**
Perform a comprehensive multi-dimensional analysis following these steps:

### STEP 1: SENTIMENT INTELLIGENCE
- Calculate precise sentiment distribution (positive/neutral/negative percentages)
- Identify sentiment confidence levels and emotional intensity
- Detect sentiment patterns across rating scales
- Flag potential fake or biased reviews

### STEP 2: THEME EXTRACTION & CLUSTERING
- Extract dominant themes using semantic clustering
- Identify emerging patterns and trending topics
- Categorize themes by business impact (critical/important/minor)
- Detect theme sentiment correlations

### STEP 3: QUALITY ASSESSMENT INSIGHTS
- Product quality indicators from reviews
- Durability and reliability signals
- Value-for-money assessment
- Comparison mentions and competitive insights

### STEP 4: CUSTOMER EXPERIENCE ANALYSIS
- Delivery and packaging feedback
- Customer service interactions
- Return/exchange experiences
- Seasonal or temporal patterns

### STEP 5: ACTIONABLE BUSINESS INTELLIGENCE
- Critical issues requiring immediate attention
- Product improvement recommendations
- Marketing message optimization
- Customer segment insights

### STEP 6: SMART SUMMARY GENERATION
- Generate concise, compelling summary for customers
- Highlight most valuable insights for purchase decisions
- Balance authenticity with business objectives

**OUTPUT FORMAT:**
Return a JSON object with the following structure:

{
  "summary": {
    "customer_facing": "80-word compelling summary for potential buyers",
    "business_facing": "Detailed summary for internal teams",
    "confidence_score": 0.95,
    "analysis_timestamp": "${new Date().toISOString()}"
  },
  "sentiment": {
    "overall_sentiment": "positive|neutral|negative",
    "sentiment_confidence": 0.95,
    "distribution": {
      "positive_percent": 70,
      "neutral_percent": 20,
      "negative_percent": 10
    },
    "emotional_intensity": "high|medium|low",
    "sentiment_evolution": "improving|stable|declining"
  },
  "themes": [
    {
      "theme": "Product Quality",
      "frequency": 45,
      "sentiment": "positive",
      "impact_level": "critical|important|minor",
      "key_phrases": ["excellent quality", "durable", "well-made"],
      "business_relevance": "High - direct impact on sales"
    }
  ],
  "quality_insights": {
    "overall_quality_score": 8.5,
    "durability_indicators": ["long-lasting", "sturdy construction"],
    "value_perception": "excellent|good|fair|poor",
    "competitive_mentions": []
  },
  "customer_experience": {
    "delivery_satisfaction": 8.2,
    "packaging_quality": 7.8,
    "service_quality": 8.5,
    "return_rate_indicators": "low|medium|high"
  },
  "action_items": [
    {
      "priority": "high|medium|low",
      "category": "product|service|marketing|logistics",
      "action": "Specific actionable recommendation",
      "expected_impact": "Revenue/satisfaction improvement description",
      "timeline": "immediate|short-term|long-term"
    }
  ],
  "business_intelligence": {
    "purchase_drivers": ["quality", "price", "brand reputation"],
    "concern_areas": ["sizing issues", "color accuracy"],
    "customer_segments": ["budget-conscious", "quality-seekers"],
    "seasonal_patterns": [],
    "cross_sell_opportunities": []
  },
  "metadata": {
    "reviews_analyzed": ${reviews.length},
    "analysis_depth": "comprehensive",
    "model_version": "${config.geminiModel}",
    "processing_time": "timestamps will be added"
  }
}

**CRITICAL INSTRUCTIONS:**
1. Ensure ALL percentages add up to 100%
2. Provide specific, actionable recommendations
3. Maintain objectivity while being business-relevant
4. Use semantic analysis, not just keyword matching
5. Consider cultural and regional context for Indian e-commerce
6. Focus on conversion-impacting insights
7. Return ONLY valid JSON, no additional text

Generate the comprehensive analysis now:
`;
  }

  /**
   * Parse and validate the AI response
   */
  parseAnalysisResponse(responseText) {
    try {
      // Clean the response text
      const cleanedText = responseText
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .replace(/^[^{]*/, "")
        .replace(/[^}]*$/, "");

      const parsed = JSON.parse(cleanedText);

      // Validate required fields
      this.validateAnalysisStructure(parsed);

      return parsed;
    } catch (error) {
      logger.error("Failed to parse analysis response:", error);
      logger.error("Raw response:", responseText);

      // Return fallback analysis
      return this.generateFallbackAnalysis(responseText);
    }
  }

  /**
   * Validate the analysis structure
   */
  validateAnalysisStructure(analysis) {
    const required = ["summary", "sentiment", "themes", "action_items"];

    for (const field of required) {
      if (!analysis[field]) {
        throw new Error(`Missing required field: ${field}`);
      }
    }

    // Validate sentiment percentages add up to 100
    const dist = analysis.sentiment.distribution;
    if (dist) {
      const total =
        (dist.positive_percent || 0) +
        (dist.neutral_percent || 0) +
        (dist.negative_percent || 0);
      if (Math.abs(total - 100) > 1) {
        // Allow 1% tolerance
        logger.warn(`Sentiment percentages don't add up to 100%: ${total}%`);
      }
    }
  }

  /**
   * Enhance analysis with additional insights using chained AI calls
   */
  async enhanceWithAdvancedInsights(baseAnalysis, reviews) {
    try {
      // Add competitive intelligence
      const competitiveInsights = await this.extractCompetitiveIntelligence(
        reviews
      );

      // Add emotional intelligence
      const emotionalProfile = await this.buildEmotionalProfile(reviews);

      // Add predictive insights
      const predictiveInsights = await this.generatePredictiveInsights(
        baseAnalysis,
        reviews
      );

      return {
        ...baseAnalysis,
        competitive_intelligence: competitiveInsights,
        emotional_profile: emotionalProfile,
        predictive_insights: predictiveInsights,
        enhancement_metadata: {
          enhanced_at: new Date().toISOString(),
          enhancement_level: "comprehensive",
        },
      };
    } catch (error) {
      logger.error("Enhancement failed, returning base analysis:", error);
      return baseAnalysis;
    }
  }

  /**
   * Extract competitive intelligence from reviews
   */
  async extractCompetitiveIntelligence(reviews) {
    const competitivePrompt = `
Analyze these reviews for competitive intelligence:

${reviews.map((r) => r.text).join("\n\n")}

Extract:
1. Competitor brand mentions
2. Price comparisons
3. Feature comparisons
4. Switching reasons
5. Market positioning insights

Return JSON format:
{
  "competitor_mentions": [],
  "price_positioning": "premium|mid-range|budget",
  "competitive_advantages": [],
  "competitive_disadvantages": [],
  "market_insights": []
}
`;

    try {
      const result = await this.model.generateContent([
        { text: competitivePrompt },
      ]);
      const response = await result.response;
      return JSON.parse(this.cleanJsonResponse(response.text()));
    } catch (error) {
      logger.error("Competitive intelligence extraction failed:", error);
      return {
        competitor_mentions: [],
        competitive_advantages: [],
        competitive_disadvantages: [],
      };
    }
  }

  /**
   * Build emotional profile of customers
   */
  async buildEmotionalProfile(reviews) {
    const emotionalPrompt = `
Analyze the emotional patterns in these reviews:

${reviews.map((r) => r.text).join("\n\n")}

Build an emotional profile including:
1. Dominant emotions (joy, satisfaction, disappointment, anger, etc.)
2. Emotional triggers (what causes strong reactions)
3. Emotional journey (pre-purchase expectations vs reality)
4. Trust indicators and trust barriers

Return JSON:
{
  "dominant_emotions": [],
  "emotional_triggers": [],
  "trust_level": "high|medium|low",
  "emotional_journey": {},
  "satisfaction_drivers": []
}
`;

    try {
      const result = await this.model.generateContent([
        { text: emotionalPrompt },
      ]);
      const response = await result.response;
      return JSON.parse(this.cleanJsonResponse(response.text()));
    } catch (error) {
      logger.error("Emotional profile generation failed:", error);
      return {
        dominant_emotions: [],
        trust_level: "medium",
        satisfaction_drivers: [],
      };
    }
  }

  /**
   * Generate predictive insights
   */
  async generatePredictiveInsights(analysis, reviews) {
    return {
      trend_prediction: "stable", // Would use time-series analysis in production
      satisfaction_trajectory: "improving",
      potential_issues:
        analysis.action_items
          ?.filter((item) => item.priority === "high")
          .map((item) => item.action) || [],
      growth_opportunities: ["feature enhancements", "market expansion"],
      risk_factors: ["quality concerns", "competitive pressure"],
    };
  }

  /**
   * Clean JSON response from AI
   */
  cleanJsonResponse(text) {
    return text
      .replace(/```json\n?/g, "")
      .replace(/```\n?/g, "")
      .replace(/^[^{]*/, "")
      .replace(/[^}]*$/, "");
  }

  /**
   * Generate fallback analysis when parsing fails
   */
  generateFallbackAnalysis(rawText) {
    logger.warn("Generating fallback analysis due to parsing failure");

    return {
      summary: {
        customer_facing:
          "Mixed reviews with both positive and negative feedback. Check detailed reviews for specific insights.",
        business_facing: "Analysis parsing failed. Manual review recommended.",
        confidence_score: 0.3,
      },
      sentiment: {
        overall_sentiment: "neutral",
        sentiment_confidence: 0.3,
        distribution: {
          positive_percent: 40,
          neutral_percent: 30,
          negative_percent: 30,
        },
      },
      themes: [
        {
          theme: "General Feedback",
          frequency: 100,
          sentiment: "mixed",
          impact_level: "important",
        },
      ],
      action_items: [
        {
          priority: "high",
          category: "system",
          action: "Review AI analysis system - parsing failed",
          timeline: "immediate",
        },
      ],
      metadata: {
        analysis_status: "fallback",
        raw_response_length: rawText.length,
      },
    };
  }

  /**
   * Test the AI connection
   */
  async testConnection() {
    try {
      const result = await this.model.generateContent([
        {
          text: 'Respond with: "Gemini AI connected successfully for Meesho Review Analysis"',
        },
      ]);

      const response = await result.response;
      const text = response.text();

      logger.info("🔗 Gemini connection test:", text);
      return { success: true, response: text };
    } catch (error) {
      logger.error("❌ Gemini connection test failed:", error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new GeminiClient();
