const { sequelize } = require("../models");
const createSampleData = require("./createSampleData");

async function setupDatabase() {
  try {
    console.log("🔄 Syncing database...");

    // Sync database with force: true to recreate tables
    await sequelize.sync({ force: true });
    console.log("✅ Database synced successfully");

    // Create sample data
    await createSampleData();

    console.log("🎉 Database setup completed successfully!");
  } catch (error) {
    console.error("❌ Database setup failed:", error);
    throw error;
  } finally {
    await sequelize.close();
  }
}

// Run if called directly
if (require.main === module) {
  setupDatabase()
    .then(() => {
      console.log("✅ Setup completed!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 Setup failed:", error);
      process.exit(1);
    });
}

module.exports = setupDatabase;

