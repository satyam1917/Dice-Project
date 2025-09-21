const { Product, Review } = require("../models");
const AdvancedReviewClassifier = require("../services/AdvancedReviewClassifier");

async function testSearch() {
  try {
    console.log("🔍 Testing search functionality...");

    // Check if data exists
    const productCount = await Product.count();
    const reviewCount = await Review.count();

    console.log(`📊 Products: ${productCount}`);
    console.log(`📊 Reviews: ${reviewCount}`);

    if (reviewCount === 0) {
      console.log("❌ No reviews found. Creating sample data...");

      // Create a simple product
      const product = await Product.create({
        name: "Test Product",
        description: "A test product for search",
        category: "fashion",
        price: 100,
        is_active: true,
      });

      // Create a simple review
      await Review.create({
        product_id: product.id,
        user_id: "test-user",
        rating: 5,
        title: "Great quality product",
        text: "This is an excellent product with amazing quality and great design.",
        language: "en",
        ai_sentiment: "positive",
        moderation_status: "approved",
      });

      console.log("✅ Sample data created");
    }

    // Test search
    const reviews = await Review.findAll({
      where: {
        moderation_status: "approved",
        is_spam: false,
        is_inappropriate: false,
      },
    });

    console.log(`📊 Found ${reviews.length} reviews for search`);

    if (reviews.length > 0) {
      const classifier = require("../services/AdvancedReviewClassifier");
      const searchResults = classifier.performTextSearch(
        reviews,
        "quality",
        {}
      );
      console.log(`🔍 Search for 'quality': ${searchResults.length} results`);

      if (searchResults.length > 0) {
        console.log("✅ Search is working!");
        console.log("Sample result:", searchResults[0].text);
      } else {
        console.log("❌ Search returned 0 results");
      }
    }
  } catch (error) {
    console.error("❌ Test failed:", error);
  } finally {
    process.exit(0);
  }
}

testSearch();

