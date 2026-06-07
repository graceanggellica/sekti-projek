const { PrismaClient } = require("@prisma/client");
const fs = require("fs");
const path = require("path");

// Load .env manually
const envPath = path.join(__dirname, "../.env");
const envContent = fs.readFileSync(envPath, "utf-8");
envContent.split("\n").forEach(line => {
  const match = line.match(/^\s*([\w.\-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    const key = match[1];
    let value = match[2] || "";
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
});

console.log("Using DATABASE_URL:", process.env.DATABASE_URL);

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL
    }
  }
});

async function main() {
  console.log("Connecting to DB...");
  try {
    const res = await prisma.$queryRaw`SELECT 1 as test`;
    console.log("Connection successful! Query result:", res);
    
    const userId = "0fcd6545-a57d-401d-bccf-fa93cc5a48b2";
    console.log(`Checking user: ${userId}`);
    const user = await prisma.users.findUnique({
      where: { id: userId }
    });
    console.log("User record found in 'users' table:", user);
  } catch (err) {
    console.error("Error during DB test:", err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
