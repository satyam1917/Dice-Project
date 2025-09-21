const fs = require("fs");
const { v4: uuidv4 } = require("uuid");
const { Product, Review } = require("./backend/models");

async function addDataset() {
  try {
    console.log("🚀 Adding dataset to existing data...");
    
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

    // Import products
    console.log("📦 Adding products...");
    const productMap = new Map();

    for (const productData of jsonData.products) {
      try {
        // Check if product already exists
        let product = await Product.findOne({
          where: { id: productData.product_id }
        });

        if (!product) {
          product = await Product.create({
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
          console.log(`✅ Created product: ${product.name}`);
        } else {
          console.log(`⚠️ Product already exists: ${product.name}`);
        }

        productMap.set(productData.product_id, product.id);
      } catch (error) {
        console.error(
          `❌ Error with product ${productData.name}:`,
          error.message
        );
      }
    }

    // Import reviews
    console.log("💬 Adding reviews...");
    let reviewCount = 0;
    let skippedCount = 0;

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

        // Check if review already exists
        const existingReview = await Review.findOne({
          where: {
            product_id: productId,
            text: reviewData.text,
            user_name: reviewData.user_name || "Anonymous"
          }
        });

        if (existingReview) {
          skippedCount++;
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
            import_session: "add_dataset",
            original_language: reviewData.language || "en",
          },
        });

        reviewCount++;
        if (reviewCount % 100 === 0) {
          console.log(`📈 Added ${reviewCount} reviews...`);
        }
      } catch (error) {
        console.error(`❌ Error creating review:`, error.message);
      }
    }

    console.log(
      `✅ Dataset added! Created ${productMap.size} products and ${reviewCount} reviews (${skippedCount} skipped)`
    );

    // Update product statistics
    console.log("📊 Updating product statistics...");
    const products = await Product.findAll();
    for (const product of products) {
      await product.updateReviewStats();
    }

    console.log("🎉 Dataset addition completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Dataset addition failed:", error);
    process.exit(1);
  }
}

// Run the import
addDataset();
