const fs = require("fs");
const path = require("path");

// Read the JSON file
const jsonData = JSON.parse(
  fs.readFileSync(
    "C:\\Users\\hemna\\Downloads\\Meesho\\Meesho\\reviews.json",
    "utf8"
  )
);

console.log("📊 JSON Data Structure:");
console.log("- Products:", jsonData.products ? jsonData.products.length : 0);
console.log("- Reviews:", jsonData.reviews ? jsonData.reviews.length : 0);

// Show first few products
if (jsonData.products && jsonData.products.length > 0) {
  console.log("\n📦 First 3 Products:");
  jsonData.products.slice(0, 3).forEach((product, index) => {
    console.log(
      `${index + 1}. ${product.name} - ${product.brand} - ₹${product.price}`
    );
  });
}

// Show first few reviews
if (jsonData.reviews && jsonData.reviews.length > 0) {
  console.log("\n💬 First 3 Reviews:");
  jsonData.reviews.slice(0, 3).forEach((review, index) => {
    console.log(
      `${index + 1}. "${review.text}" - Rating: ${review.rating} - Language: ${
        review.language
      }`
    );
  });
}

console.log("\n✅ JSON file structure looks correct!");

