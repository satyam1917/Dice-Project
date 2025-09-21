const { Product, Review } = require("../models");
const AdvancedReviewClassifier = require("../services/AdvancedReviewClassifier");

async function debugSearch() {
  try {
    console.log("🔍 Debugging search functionality...");

    // Get all reviews
    const reviews = await Review.findAll({
      where: {
        moderation_status: "approved",
        is_spam: false,
        is_inappropriate: false,
      },
    });

    console.log(`📊 Found ${reviews.length} reviews`);

    if (reviews.length > 0) {
      const sampleReview = reviews[0];
      console.log("📝 Sample review text:", sampleReview.text);

      // Test search manually
      const classifier = require("../services/AdvancedReviewClassifier");
      const searchResults = classifier.performTextSearch(
        reviews,
        "excellent",
        {}
      );
      console.log(
        `🔍 Manual search for 'excellent': ${searchResults.length} results`
      );

      const searchResults2 = classifier.performTextSearch(
        reviews,
        "quality",
        {}
      );
      console.log(
        `🔍 Manual search for 'quality': ${searchResults2.length} results`
      );

      const searchResults3 = classifier.performTextSearch(reviews, "good", {});
      console.log(
        `🔍 Manual search for 'good': ${searchResults3.length} results`
      );
    }
  } catch (error) {
    console.error("❌ Error debugging search:", error);
  } finally {
    process.exit(0);
  }
}

debugSearch();
