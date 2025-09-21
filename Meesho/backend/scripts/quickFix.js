const { sequelize } = require("../models");
const { Product, Review } = require("../models");
const { v4: uuidv4 } = require("uuid");

async function quickFix() {
  try {
    console.log("🔧 Quick Fix: Creating persistent database...");

    // Create database file
    await sequelize.sync({ force: true });
    console.log("✅ Database created");

    // Create sample products
    const products = [
      {
        id: uuidv4(),
        name: "Premium Cotton T-Shirt",
        description: "High-quality cotton t-shirt with modern design",
        category: "fashion",
        subcategory: "clothing",
        price: 599,
        brand: "Meesho Fashion",
        image_url: "https://example.com/tshirt.jpg",
        rating: 4.2,
        review_count: 0,
        is_active: true,
      },
      {
        id: uuidv4(),
        name: "Wireless Bluetooth Headphones",
        description:
          "Noise-cancelling wireless headphones with 30-hour battery",
        category: "electronics",
        subcategory: "audio",
        price: 2999,
        brand: "Meesho Audio",
        image_url: "https://example.com/headphones.jpg",
        rating: 4.5,
        review_count: 0,
        is_active: true,
      },
    ];

    // Create products
    for (const productData of products) {
      await Product.create(productData);
      console.log(`✅ Created product: ${productData.name}`);
    }

    // Create sample reviews
    const reviews = [
      {
        id: uuidv4(),
        product_id: products[0].id,
        user_id: uuidv4(),
        rating: 5,
        title: "Excellent quality!",
        text: "The cotton is very soft and comfortable. Perfect fit and great design. Highly recommended!",
        language: "en",
        ai_sentiment: "positive",
        ai_sentiment_confidence: 0.95,
        ai_themes: ["quality", "comfort", "design"],
        ai_processed: true,
        moderation_status: "approved",
        verified_purchase: true,
      },
      {
        id: uuidv4(),
        product_id: products[0].id,
        user_id: uuidv4(),
        rating: 4,
        title: "Good value for money",
        text: "Nice t-shirt, good material. The color is exactly as shown. Delivery was fast.",
        language: "en",
        ai_sentiment: "positive",
        ai_sentiment_confidence: 0.85,
        ai_themes: ["value", "material", "delivery"],
        ai_processed: true,
        moderation_status: "approved",
        verified_purchase: true,
      },
      {
        id: uuidv4(),
        product_id: products[1].id,
        user_id: uuidv4(),
        rating: 5,
        title: "Amazing sound quality!",
        text: "These headphones have excellent sound quality and the noise cancellation works perfectly. Battery life is great too!",
        language: "en",
        ai_sentiment: "positive",
        ai_sentiment_confidence: 0.95,
        ai_themes: ["sound quality", "noise cancellation", "battery"],
        ai_processed: true,
        moderation_status: "approved",
        verified_purchase: true,
      },
      {
        id: uuidv4(),
        product_id: products[1].id,
        user_id: uuidv4(),
        rating: 2,
        title: "Battery issues",
        text: "The headphones work fine but the battery drains too quickly. Not worth the money.",
        language: "en",
        ai_sentiment: "negative",
        ai_sentiment_confidence: 0.75,
        ai_themes: ["battery", "value"],
        ai_processed: true,
        moderation_status: "approved",
        verified_purchase: true,
      },
    ];

    // Create reviews
    for (const reviewData of reviews) {
      await Review.create(reviewData);
      console.log(`✅ Created review: ${reviewData.title}`);
    }

    // Update product review counts
    for (const product of products) {
      const reviewCount = await Review.count({
        where: { product_id: product.id, moderation_status: "approved" },
      });

      const avgRating = await Review.findOne({
        where: { product_id: product.id, moderation_status: "approved" },
        attributes: [
          [
            Review.sequelize.fn("AVG", Review.sequelize.col("rating")),
            "avgRating",
          ],
        ],
        raw: true,
      });

      await Product.update(
        {
          review_count: reviewCount,
          rating: avgRating ? Math.round(avgRating.avgRating * 10) / 10 : 0,
        },
        { where: { id: product.id } }
      );
    }

    console.log("✅ Quick fix completed!");
    console.log(
      `📊 Created ${products.length} products and ${reviews.length} reviews`
    );
  } catch (error) {
    console.error("❌ Quick fix failed:", error);
  } finally {
    await sequelize.close();
  }
}

quickFix();

