const { Product, Review } = require("../models");

async function testData() {
  try {
    console.log("🔍 Testing database data...");

    const productCount = await Product.count();
    const reviewCount = await Review.count();

    console.log(`📊 Products: ${productCount}`);
    console.log(`📊 Reviews: ${reviewCount}`);

    if (reviewCount > 0) {
      const sampleReview = await Review.findOne();
      console.log("📝 Sample review:", {
        id: sampleReview.id,
        text: sampleReview.text.substring(0, 100) + "...",
        rating: sampleReview.rating,
      });
    }

    if (productCount > 0) {
      const sampleProduct = await Product.findOne();
      console.log("📦 Sample product:", {
        id: sampleProduct.id,
        name: sampleProduct.name,
        category: sampleProduct.category,
      });
    }
  } catch (error) {
    console.error("❌ Error testing data:", error);
  } finally {
    process.exit(0);
  }
}

testData();

