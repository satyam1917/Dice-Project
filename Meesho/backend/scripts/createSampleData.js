const { Product, Review, User } = require("../models");
const { v4: uuidv4 } = require("uuid");

async function createSampleData() {
  try {
    console.log("🚀 Creating sample data...");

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
      {
        id: uuidv4(),
        name: "Organic Green Tea",
        description: "Premium organic green tea leaves from Darjeeling",
        category: "home",
        subcategory: "food",
        price: 299,
        brand: "Meesho Organic",
        image_url: "https://example.com/greentea.jpg",
        rating: 4.0,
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
      // T-Shirt reviews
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
        product_id: products[0].id,
        user_id: uuidv4(),
        rating: 3,
        title: "Average quality",
        text: "The t-shirt is okay but the fabric feels a bit thin. Size is correct though.",
        language: "en",
        ai_sentiment: "neutral",
        ai_sentiment_confidence: 0.7,
        ai_themes: ["quality", "size"],
        ai_processed: true,
        moderation_status: "approved",
        verified_purchase: true,
      },
      {
        id: uuidv4(),
        product_id: products[0].id,
        user_id: uuidv4(),
        rating: 2,
        title: "Poor quality",
        text: "The fabric is very cheap and the stitching is not good. Would not recommend.",
        language: "en",
        ai_sentiment: "negative",
        ai_sentiment_confidence: 0.9,
        ai_themes: ["quality", "stitching"],
        ai_processed: true,
        moderation_status: "approved",
        verified_purchase: true,
      },
      // Headphones reviews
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
        rating: 4,
        title: "Good headphones",
        text: "Sound is clear and crisp. Comfortable to wear for long periods. Good value for the price.",
        language: "en",
        ai_sentiment: "positive",
        ai_sentiment_confidence: 0.8,
        ai_themes: ["sound", "comfort", "value"],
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
      // Green Tea reviews
      {
        id: uuidv4(),
        product_id: products[2].id,
        user_id: uuidv4(),
        rating: 5,
        title: "Perfect green tea!",
        text: "This is the best green tea I have ever tasted. Fresh, aromatic, and very healthy. Will definitely order again!",
        language: "en",
        ai_sentiment: "positive",
        ai_sentiment_confidence: 0.95,
        ai_themes: ["taste", "freshness", "health"],
        ai_processed: true,
        moderation_status: "approved",
        verified_purchase: true,
      },
      {
        id: uuidv4(),
        product_id: products[2].id,
        user_id: uuidv4(),
        rating: 4,
        title: "Good quality tea",
        text: "Nice green tea with good aroma. Packaging was good and delivery was on time.",
        language: "en",
        ai_sentiment: "positive",
        ai_sentiment_confidence: 0.8,
        ai_themes: ["quality", "aroma", "packaging", "delivery"],
        ai_processed: true,
        moderation_status: "approved",
        verified_purchase: true,
      },
      {
        id: uuidv4(),
        product_id: products[2].id,
        user_id: uuidv4(),
        rating: 3,
        title: "Average tea",
        text: "The tea is okay but not exceptional. Price is reasonable for the quality.",
        language: "en",
        ai_sentiment: "neutral",
        ai_sentiment_confidence: 0.65,
        ai_themes: ["quality", "price"],
        ai_processed: true,
        moderation_status: "approved",
        verified_purchase: true,
      },
      // Hindi reviews
      {
        id: uuidv4(),
        product_id: products[0].id,
        user_id: uuidv4(),
        rating: 5,
        title: "बहुत अच्छी क्वालिटी!",
        text: "यह टी-शर्ट बहुत अच्छी क्वालिटी की है। कपड़ा नरम और आरामदायक है। डिजाइन भी बहुत सुंदर है।",
        language: "hi",
        ai_sentiment: "positive",
        ai_sentiment_confidence: 0.9,
        ai_themes: ["quality", "comfort", "design"],
        ai_processed: true,
        moderation_status: "approved",
        verified_purchase: true,
      },
      {
        id: uuidv4(),
        product_id: products[1].id,
        user_id: uuidv4(),
        rating: 4,
        title: "अच्छे हेडफोन",
        text: "साउंड क्वालिटी अच्छी है और आरामदायक भी हैं। बैटरी लाइफ भी ठीक है।",
        language: "hi",
        ai_sentiment: "positive",
        ai_sentiment_confidence: 0.85,
        ai_themes: ["sound quality", "comfort", "battery"],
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

    console.log("✅ Sample data created successfully!");
    console.log(
      `📊 Created ${products.length} products and ${reviews.length} reviews`
    );
  } catch (error) {
    console.error("❌ Error creating sample data:", error);
    throw error;
  }
}

// Run if called directly
if (require.main === module) {
  createSampleData()
    .then(() => {
      console.log("🎉 Sample data creation completed!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 Sample data creation failed:", error);
      process.exit(1);
    });
}

module.exports = createSampleData;
