const { Product, Review, sequelize } = require("../models");

async function verifyData() {
  try {
    console.log("🔍 Verifying imported data...");

    // Connect to database
    await sequelize.authenticate();
    console.log("✅ Database connection established");

    // Get product count
    const productCount = await Product.count();
    console.log(`📦 Total products in database: ${productCount}`);

    // Get review count
    const reviewCount = await Review.count();
    console.log(`📝 Total reviews in database: ${reviewCount}`);

    // Get products with review counts
    const products = await Product.findAll({
      include: [
        {
          model: Review,
          as: "reviews",
          required: false,
        },
      ],
      attributes: ["id", "name", "category", "brand", "price"],
    });

    console.log("\n📊 PRODUCT DETAILS:");
    console.log("==================");

    for (const product of products) {
      const reviewCount = product.reviews ? product.reviews.length : 0;
      console.log(`📦 ${product.name}`);
      console.log(`   Category: ${product.category}`);
      console.log(`   Brand: ${product.brand}`);
      console.log(`   Price: ₹${product.price}`);
      console.log(`   Reviews: ${reviewCount}`);
      console.log("");
    }

    // Get review statistics
    const reviewStats = await Review.findAll({
      attributes: [
        [sequelize.fn("COUNT", sequelize.col("id")), "total_reviews"],
        [sequelize.fn("AVG", sequelize.col("rating")), "average_rating"],
        [
          sequelize.fn(
            "COUNT",
            sequelize.literal("CASE WHEN rating = 5 THEN 1 END")
          ),
          "five_star",
        ],
        [
          sequelize.fn(
            "COUNT",
            sequelize.literal("CASE WHEN rating = 4 THEN 1 END")
          ),
          "four_star",
        ],
        [
          sequelize.fn(
            "COUNT",
            sequelize.literal("CASE WHEN rating = 3 THEN 1 END")
          ),
          "three_star",
        ],
        [
          sequelize.fn(
            "COUNT",
            sequelize.literal("CASE WHEN rating = 2 THEN 1 END")
          ),
          "two_star",
        ],
        [
          sequelize.fn(
            "COUNT",
            sequelize.literal("CASE WHEN rating = 1 THEN 1 END")
          ),
          "one_star",
        ],
      ],
      raw: true,
    });

    console.log("📊 REVIEW STATISTICS:");
    console.log("====================");
    console.log(`Total reviews: ${reviewStats[0].total_reviews}`);
    console.log(
      `Average rating: ${parseFloat(reviewStats[0].average_rating).toFixed(2)}`
    );
    console.log(`5-star reviews: ${reviewStats[0].five_star}`);
    console.log(`4-star reviews: ${reviewStats[0].four_star}`);
    console.log(`3-star reviews: ${reviewStats[0].three_star}`);
    console.log(`2-star reviews: ${reviewStats[0].two_star}`);
    console.log(`1-star reviews: ${reviewStats[0].one_star}`);

    // Get language distribution
    const languageStats = await Review.findAll({
      attributes: [
        "language",
        [sequelize.fn("COUNT", sequelize.col("id")), "count"],
      ],
      group: ["language"],
      raw: true,
    });

    console.log("\n🌐 LANGUAGE DISTRIBUTION:");
    console.log("=========================");
    for (const stat of languageStats) {
      console.log(`${stat.language}: ${stat.count} reviews`);
    }

    // Get verified purchase stats
    const verifiedStats = await Review.findAll({
      attributes: [
        [
          sequelize.fn(
            "COUNT",
            sequelize.literal("CASE WHEN verified_purchase = true THEN 1 END")
          ),
          "verified",
        ],
        [
          sequelize.fn(
            "COUNT",
            sequelize.literal("CASE WHEN verified_purchase = false THEN 1 END")
          ),
          "unverified",
        ],
      ],
      raw: true,
    });

    console.log("\n✅ VERIFIED PURCHASE STATS:");
    console.log("===========================");
    console.log(`Verified purchases: ${verifiedStats[0].verified}`);
    console.log(`Unverified purchases: ${verifiedStats[0].unverified}`);

    console.log("\n✅ Data verification completed successfully!");
  } catch (error) {
    console.error("❌ Error verifying data:", error);
  } finally {
    await sequelize.close();
    console.log("🔌 Database connection closed");
  }
}

// Run verification
verifyData().catch(console.error);
