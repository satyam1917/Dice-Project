const fs = require("fs");
const path = require("path");

async function clearCaches() {
  console.log("🧹 Clearing caches...");

  const cacheDirs = [
    "../frontend/node_modules/.cache",
    "../frontend/.next",
    "../frontend/dist",
    "../frontend/build",
    "./logs",
  ];

  for (const dir of cacheDirs) {
    const fullPath = path.join(__dirname, dir);
    if (fs.existsSync(fullPath)) {
      try {
        fs.rmSync(fullPath, { recursive: true, force: true });
        console.log(`✅ Cleared: ${dir}`);
      } catch (error) {
        console.log(`⚠️ Could not clear ${dir}: ${error.message}`);
      }
    } else {
      console.log(`ℹ️ Directory not found: ${dir}`);
    }
  }

  console.log("✅ Cache clearing completed!");
}

clearCaches().catch(console.error);
