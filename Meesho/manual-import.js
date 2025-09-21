const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");

// Import database models
const { Product, Review } = require("./backend/models");

async function importData() {
  try {
    console.log("🚀 Starting manual data import...");

    // Read the JSON file
    const jsonData = JSON.parse(
      fs.readFileSync(
        "C:\\Users\\hemna\\Downloads\\Meesho\\Meesho\\reviews.json",
        "utf8"
      )
    );

    console.log(
      `📊 Found ${jsonData.products.length} products and ${jsonData.reviews.length} reviews`
    );

    // Clear existing data (reviews first due to foreign key constraints)
    console.log("🗑️ Clearing existing data...");
    await Review.destroy({ where: {} });
    await Product.destroy({ where: {} });

    // Import products
    console.log("📦 Importing products...");
    const productMap = new Map();

    for (const productData of jsonData.products) {
      try {
        const product = await Product.create({
          id: productData.product_id || uuidv4(),
          name: productData.name,
          description: productData.description || "Imported product",
          category: productData.category || "General",
          brand: productData.brand || "Unknown",
          price: productData.price || 0,
          price_range: productData.price_range || "budget",
          image_url: productData.image_url || "",
          is_active: true,
          ai_analysis_enabled: true,
        });

        productMap.set(productData.product_id, product.id);
        console.log(`✅ Created product: ${product.name}`);
      } catch (error) {
        console.error(
          `❌ Error creating product ${productData.name}:`,
          error.message
        );
      }
    }

    // Import reviews
    console.log("💬 Importing reviews...");
    let reviewCount = 0;

    for (const reviewData of jsonData.reviews) {
      try {
        // Find the product ID
        let productId = reviewData.product_id;
        if (productMap.has(productId)) {
          productId = productMap.get(productId);
        } else {
          console.warn(
            `⚠️ Product not found for review: ${reviewData.product_id}`
          );
          continue;
        }

        const review = await Review.create({
          product_id: productId,
          user_name: reviewData.user_name || "Anonymous",
          rating: reviewData.rating || 5,
          title: reviewData.title || "Review",
          text: reviewData.text,
          language: reviewData.language || "en",
          verified_purchase: reviewData.verified_purchase || false,
          helpful_votes: reviewData.helpful_votes || 0,
          total_votes: reviewData.total_votes || 0,
          images: reviewData.images || [],
          review_date: reviewData.review_date
            ? new Date(reviewData.review_date)
            : new Date(),
          source: "import",
          metadata: {
            import_session: "manual_import",
            original_language: reviewData.language || "en",
          },
        });

        reviewCount++;
        if (reviewCount % 100 === 0) {
          console.log(`📈 Imported ${reviewCount} reviews...`);
        }
      } catch (error) {
        console.error(`❌ Error creating review:`, error.message);
      }
    }

    console.log(
      `✅ Import completed! Created ${productMap.size} products and ${reviewCount} reviews`
    );

    // Update product statistics
    console.log("📊 Updating product statistics...");
    const products = await Product.findAll();
    for (const product of products) {
      await product.updateReviewStats();
    }

    console.log("🎉 Data import completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Import failed:", error);
    process.exit(1);
  }
}

// Run the import
importData();
