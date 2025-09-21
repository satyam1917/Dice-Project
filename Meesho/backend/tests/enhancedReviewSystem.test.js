const request = require("supertest");
const app = require("../server");
const { sequelize } = require("../models");
const { v4: uuidv4 } = require("uuid");

// Test data
const testProduct = {
  id: uuidv4(),
  name: "Test Product for Enhanced Reviews",
  description: "A test product for enhanced review system testing",
  category: "Electronics",
  brand: "TestBrand",
  price: 999.99,
  price_range: "premium",
  image_url: "https://example.com/test-product.jpg",
  is_active: true,
  ai_analysis_enabled: true,
};

const testReviews = [
  {
    id: uuidv4(),
    product_id: testProduct.id,
    user_name: "Test User 1",
    rating: 5,
    title: "Excellent product quality",
    text: "This product has amazing quality and fast delivery. Highly recommended!",
    language: "en",
    ai_sentiment: "positive",
    ai_sentiment_confidence: 0.95,
    ai_themes: ["quality", "delivery"],
    theme_category: "quality",
    voice_input: false,
    moderation_status: "approved",
    is_spam: false,
    is_inappropriate: false,
  },
  {
    id: uuidv4(),
    product_id: testProduct.id,
    user_name: "Test User 2",
    rating: 2,
    title: "Poor delivery experience",
    text: "The product is okay but delivery was very slow and packaging was damaged.",
    language: "hi",
    ai_sentiment: "negative",
    ai_sentiment_confidence: 0.88,
    ai_themes: ["delivery", "packaging"],
    theme_category: "delivery",
    voice_input: true,
    transcription_confidence: 0.85,
    original_language: "hi",
    moderation_status: "approved",
    is_spam: false,
    is_inappropriate: false,
  },
  {
    id: uuidv4(),
    product_id: testProduct.id,
    user_name: "Test User 3",
    rating: 4,
    title: "Good value for money",
    text: "The price is reasonable and the product works as expected.",
    language: "en",
    ai_sentiment: "positive",
    ai_sentiment_confidence: 0.82,
    ai_themes: ["price", "value"],
    theme_category: "price",
    voice_input: false,
    moderation_status: "approved",
    is_spam: false,
    is_inappropriate: false,
  },
];

const testThemes = [
  {
    id: uuidv4(),
    product_id: testProduct.id,
    theme_name: "Product Quality",
    theme_category: "quality",
    frequency: 15,
    frequency_percent: 25.5,
    positive_mentions: 12,
    negative_mentions: 2,
    neutral_mentions: 1,
    sentiment_score: 0.67,
    business_impact: "High customer satisfaction with product quality",
    impact_score: 0.8,
    key_phrases: ["good quality", "durable", "well made"],
    is_active: true,
    is_trending: true,
    needs_attention: false,
  },
  {
    id: uuidv4(),
    product_id: testProduct.id,
    theme_name: "Delivery Speed",
    theme_category: "delivery",
    frequency: 10,
    frequency_percent: 17.0,
    positive_mentions: 3,
    negative_mentions: 6,
    neutral_mentions: 1,
    sentiment_score: -0.3,
    business_impact: "Delivery issues affecting customer satisfaction",
    impact_score: 0.6,
    key_phrases: ["slow delivery", "late arrival", "shipping delay"],
    is_active: true,
    is_trending: false,
    needs_attention: true,
  },
];

describe("Enhanced Review System", () => {
  beforeAll(async () => {
    // Setup test database
    await sequelize.sync({ force: true });

    // Insert test data
    await sequelize.models.Product.create(testProduct);
    await sequelize.models.Review.bulkCreate(testReviews);
    await sequelize.models.ReviewTheme.bulkCreate(testThemes);
  });

  afterAll(async () => {
    // Cleanup
    await sequelize.close();
  });

  describe("Review Classification API", () => {
    test("GET /api/enhanced-reviews/product/:productId/classification - should return classification data", async () => {
      const response = await request(app)
        .get(`/api/enhanced-reviews/product/${testProduct.id}/classification`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.metadata.product_id).toBe(testProduct.id);
      expect(response.body.metadata.total_reviews).toBe(testReviews.length);
    });

    test("GET /api/enhanced-reviews/product/:productId/classification - should return 404 for non-existent product", async () => {
      const nonExistentId = uuidv4();
      const response = await request(app)
        .get(`/api/enhanced-reviews/product/${nonExistentId}/classification`)
        .expect(404);

      expect(response.body.error).toBe("Product not found");
      expect(response.body.code).toBe("PRODUCT_NOT_FOUND");
    });

    test("GET /api/enhanced-reviews/product/:productId/classification - should return 400 for insufficient reviews", async () => {
      // Create a product with no reviews
      const emptyProduct = await sequelize.models.Product.create({
        id: uuidv4(),
        name: "Empty Product",
        description: "Product with no reviews",
        category: "Test",
        brand: "TestBrand",
        price: 100,
        price_range: "budget",
        is_active: true,
        ai_analysis_enabled: true,
      });

      const response = await request(app)
        .get(`/api/enhanced-reviews/product/${emptyProduct.id}/classification`)
        .expect(400);

      expect(response.body.error).toBe("Not enough reviews for classification");
      expect(response.body.code).toBe("INSUFFICIENT_REVIEWS");
    });
  });

  describe("Review Search API", () => {
    test("POST /api/enhanced-reviews/search - should search reviews successfully", async () => {
      const searchQuery = {
        query: "quality delivery",
        filters: {
          rating: 4,
          sentiment: "positive",
          language: "en",
        },
        limit: 10,
        offset: 0,
      };

      const response = await request(app)
        .post("/api/enhanced-reviews/search")
        .send(searchQuery)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.metadata.query).toBe(searchQuery.query);
    });

    test("POST /api/enhanced-reviews/search - should validate search parameters", async () => {
      const invalidQuery = {
        query: "", // Empty query should fail
        filters: {
          rating: 6, // Invalid rating
        },
      };

      const response = await request(app)
        .post("/api/enhanced-reviews/search")
        .send(invalidQuery)
        .expect(400);

      expect(response.body.error).toBe("Validation failed");
      expect(response.body.code).toBe("VALIDATION_ERROR");
    });
  });

  describe("Review Translation API", () => {
    test("POST /api/enhanced-reviews/translate - should translate reviews successfully", async () => {
      const translationRequest = {
        target_language: "hi",
        translate_title: true,
        translate_metadata: false,
      };

      const response = await request(app)
        .post("/api/enhanced-reviews/translate")
        .send(translationRequest)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.metadata.target_language).toBe("hi");
    });

    test("POST /api/enhanced-reviews/translate - should validate translation parameters", async () => {
      const invalidRequest = {
        target_language: "invalid_lang", // Invalid language code
        translate_title: "not_boolean", // Invalid boolean
      };

      const response = await request(app)
        .post("/api/enhanced-reviews/translate")
        .send(invalidRequest)
        .expect(400);

      expect(response.body.error).toBe("Validation failed");
      expect(response.body.code).toBe("VALIDATION_ERROR");
    });
  });

  describe("Voice Input API", () => {
    test("POST /api/enhanced-reviews/voice-input - should process voice input successfully", async () => {
      // Create a mock audio file
      const mockAudioFile = Buffer.from("mock audio data");

      const response = await request(app)
        .post("/api/enhanced-reviews/voice-input")
        .field("product_id", testProduct.id)
        .field("rating", 4)
        .field("title", "Voice Review Test")
        .field("language", "en")
        .field("create_review", "true")
        .attach("audio", mockAudioFile, "test-audio.wav")
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
    });

    test("POST /api/enhanced-reviews/voice-input - should validate voice input parameters", async () => {
      const response = await request(app)
        .post("/api/enhanced-reviews/voice-input")
        .field("product_id", "invalid-uuid")
        .field("rating", 6) // Invalid rating
        .expect(400);

      expect(response.body.error).toBe("Validation failed");
      expect(response.body.code).toBe("VALIDATION_ERROR");
    });

    test("POST /api/enhanced-reviews/voice-input - should return 400 for missing audio file", async () => {
      const response = await request(app)
        .post("/api/enhanced-reviews/voice-input")
        .field("product_id", testProduct.id)
        .field("rating", 4)
        .expect(400);

      expect(response.body.error).toBe("No audio file provided");
      expect(response.body.code).toBe("NO_AUDIO_FILE");
    });
  });

  describe("Dataset Import API", () => {
    test("POST /api/enhanced-reviews/import-dataset - should import dataset successfully", async () => {
      // Create a mock JSON dataset
      const mockDataset = JSON.stringify({
        reviews: [
          {
            user_name: "Imported User",
            rating: 5,
            title: "Imported Review",
            text: "This is an imported review for testing",
            language: "en",
          },
        ],
      });

      const response = await request(app)
        .post("/api/enhanced-reviews/import-dataset")
        .field("product_id", testProduct.id)
        .field("auto_create_products", "true")
        .field("trigger_ai_analysis", "true")
        .field("translate_reviews", "false")
        .field("target_language", "en")
        .attach("dataset", Buffer.from(mockDataset), "test-dataset.json")
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
    });

    test("POST /api/enhanced-reviews/import-dataset - should return 400 for missing dataset file", async () => {
      const response = await request(app)
        .post("/api/enhanced-reviews/import-dataset")
        .field("product_id", testProduct.id)
        .expect(400);

      expect(response.body.error).toBe("No dataset file provided");
      expect(response.body.code).toBe("NO_DATASET_FILE");
    });
  });

  describe("Clickable Themes API", () => {
    test("GET /api/enhanced-reviews/themes/:productId/clickable - should return clickable themes", async () => {
      const response = await request(app)
        .get(`/api/enhanced-reviews/themes/${testProduct.id}/clickable`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.metadata.product_id).toBe(testProduct.id);
    });

    test("GET /api/enhanced-reviews/themes/:productId/clickable - should filter by category", async () => {
      const response = await request(app)
        .get(
          `/api/enhanced-reviews/themes/${testProduct.id}/clickable?category=quality`
        )
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      // All returned themes should be in the quality category
      response.body.data.forEach((theme) => {
        expect(theme.category).toBe("quality");
      });
    });

    test("GET /api/enhanced-reviews/themes/:productId/clickable - should filter by minimum frequency", async () => {
      const response = await request(app)
        .get(
          `/api/enhanced-reviews/themes/${testProduct.id}/clickable?min_frequency=20`
        )
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      // All returned themes should have frequency >= 20
      response.body.data.forEach((theme) => {
        expect(theme.frequency).toBeGreaterThanOrEqual(20);
      });
    });
  });

  describe("Language Statistics API", () => {
    test("GET /api/enhanced-reviews/language-stats - should return language statistics", async () => {
      const response = await request(app)
        .get("/api/enhanced-reviews/language-stats")
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.total_reviews).toBeDefined();
      expect(response.body.data.language_distribution).toBeDefined();
      expect(Array.isArray(response.body.data.language_distribution)).toBe(
        true
      );
    });

    test("GET /api/enhanced-reviews/language-stats - should filter by product ID", async () => {
      const response = await request(app)
        .get(`/api/enhanced-reviews/language-stats?productId=${testProduct.id}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.metadata.product_id).toBe(testProduct.id);
    });
  });

  describe("Voice Statistics API", () => {
    test("GET /api/enhanced-reviews/voice-stats - should return voice input statistics", async () => {
      const response = await request(app)
        .get("/api/enhanced-reviews/voice-stats")
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.total_voice_reviews).toBeDefined();
      expect(response.body.data.language_distribution).toBeDefined();
    });

    test("GET /api/enhanced-reviews/voice-stats - should filter by product ID", async () => {
      const response = await request(app)
        .get(`/api/enhanced-reviews/voice-stats?productId=${testProduct.id}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.metadata.product_id).toBe(testProduct.id);
    });
  });

  describe("Supported Languages API", () => {
    test("GET /api/enhanced-reviews/supported-languages - should return supported languages", async () => {
      const response = await request(app)
        .get("/api/enhanced-reviews/supported-languages")
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.translation).toBeDefined();
      expect(response.body.data.voice_input).toBeDefined();
      expect(response.body.data.common_languages).toBeDefined();
      expect(Array.isArray(response.body.data.common_languages)).toBe(true);
    });
  });

  describe("Voice Formats API", () => {
    test("GET /api/enhanced-reviews/voice-formats - should return supported audio formats", async () => {
      const response = await request(app)
        .get("/api/enhanced-reviews/voice-formats")
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.formats).toBeDefined();
      expect(Array.isArray(response.body.data.formats)).toBe(true);
      expect(response.body.data.max_file_size_mb).toBeDefined();
      expect(response.body.data.max_file_size_bytes).toBeDefined();
    });
  });

  describe("Error Handling", () => {
    test("should handle database connection errors gracefully", async () => {
      // Close the database connection to simulate an error
      await sequelize.close();

      const response = await request(app)
        .get(`/api/enhanced-reviews/themes/${testProduct.id}/clickable`)
        .expect(500);

      expect(response.body.error).toBe("Failed to get clickable themes");
      expect(response.body.code).toBe("THEMES_ERROR");
    });

    test("should handle invalid JSON in request body", async () => {
      const response = await request(app)
        .post("/api/enhanced-reviews/search")
        .set("Content-Type", "application/json")
        .send("invalid json")
        .expect(400);

      expect(response.body.error).toBe("Internal server error");
    });
  });

  describe("Performance Tests", () => {
    test("should handle large number of themes efficiently", async () => {
      // Create many themes for performance testing
      const manyThemes = Array.from({ length: 100 }, (_, i) => ({
        id: uuidv4(),
        product_id: testProduct.id,
        theme_name: `Theme ${i}`,
        theme_category: "test",
        frequency: Math.floor(Math.random() * 100),
        frequency_percent: Math.random() * 100,
        positive_mentions: Math.floor(Math.random() * 50),
        negative_mentions: Math.floor(Math.random() * 50),
        neutral_mentions: Math.floor(Math.random() * 50),
        sentiment_score: Math.random() * 2 - 1,
        business_impact: `Business impact for theme ${i}`,
        impact_score: Math.random(),
        key_phrases: [`phrase${i}`, `keyword${i}`],
        is_active: true,
        is_trending: Math.random() > 0.5,
        needs_attention: Math.random() > 0.8,
      }));

      await sequelize.models.ReviewTheme.bulkCreate(manyThemes);

      const startTime = Date.now();
      const response = await request(app)
        .get(`/api/enhanced-reviews/themes/${testProduct.id}/clickable`)
        .expect(200);
      const endTime = Date.now();

      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
      expect(endTime - startTime).toBeLessThan(5000); // Should complete within 5 seconds
    });

    test("should handle concurrent requests", async () => {
      const concurrentRequests = Array.from({ length: 10 }, () =>
        request(app)
          .get(`/api/enhanced-reviews/themes/${testProduct.id}/clickable`)
          .expect(200)
      );

      const startTime = Date.now();
      const responses = await Promise.all(concurrentRequests);
      const endTime = Date.now();

      responses.forEach((response) => {
        expect(response.body.success).toBe(true);
      });

      expect(endTime - startTime).toBeLessThan(10000); // Should complete within 10 seconds
    });
  });

  describe("Data Validation", () => {
    test("should validate theme data structure", async () => {
      const response = await request(app)
        .get(`/api/enhanced-reviews/themes/${testProduct.id}/clickable`)
        .expect(200);

      expect(response.body.success).toBe(true);

      if (response.body.data.length > 0) {
        const theme = response.body.data[0];
        expect(theme).toHaveProperty("id");
        expect(theme).toHaveProperty("name");
        expect(theme).toHaveProperty("category");
        expect(theme).toHaveProperty("frequency");
        expect(theme).toHaveProperty("sentiment_distribution");
        expect(theme).toHaveProperty("sentiment_percentages");
        expect(theme).toHaveProperty("business_impact");
        expect(theme).toHaveProperty("key_phrases");
        expect(Array.isArray(theme.key_phrases)).toBe(true);
      }
    });

    test("should validate search result structure", async () => {
      const searchQuery = {
        query: "test",
        filters: {},
        limit: 10,
        offset: 0,
      };

      const response = await request(app)
        .post("/api/enhanced-reviews/search")
        .send(searchQuery)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty("results");
      expect(response.body.data).toHaveProperty("total_matches");
      expect(response.body.data).toHaveProperty("categorized_results");
      expect(response.body.data).toHaveProperty("search_metadata");
      expect(Array.isArray(response.body.data.results)).toBe(true);
    });
  });
});
