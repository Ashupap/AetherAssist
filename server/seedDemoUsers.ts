import bcrypt from "bcrypt";
import { storage } from "./storage";
import { nanoid } from "nanoid";

const BCRYPT_ROUNDS = 12;

interface DemoUser {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

const demoUsers: DemoUser[] = [
  {
    email: "admin@demo.com",
    password: "Demo123!",
    firstName: "Admin",
    lastName: "User",
  },
  {
    email: "manager@demo.com",
    password: "Demo123!",
    firstName: "Manager",
    lastName: "User",
  },
  {
    email: "agent@demo.com",
    password: "Demo123!",
    firstName: "Agent",
    lastName: "User",
  },
  {
    email: "test@demo.com",
    password: "Demo123!",
    firstName: "Test",
    lastName: "User",
  },
];

async function seedDemoUsers() {
  console.log("Starting demo user seeding...\n");

  for (const user of demoUsers) {
    try {
      const existingUser = await storage.getUserByEmail(user.email);
      
      if (existingUser) {
        console.log(`✓ User ${user.email} already exists, skipping...`);
        continue;
      }

      const passwordHash = await bcrypt.hash(user.password, BCRYPT_ROUNDS);
      
      const newUser = await storage.createUser({
        id: nanoid(),
        email: user.email,
        passwordHash,
        firstName: user.firstName,
        lastName: user.lastName,
        emailVerified: true,
        emailVerificationToken: null,
      });

      console.log(`✓ Created user: ${user.email}`);
      console.log(`  - Name: ${user.firstName} ${user.lastName}`);
      console.log(`  - Password: ${user.password}`);
      console.log(`  - Email verified: Yes\n`);
    } catch (error) {
      console.error(`✗ Failed to create user ${user.email}:`, error);
    }
  }

  console.log("\n=== Demo Users Created ===");
  console.log("You can log in with any of these accounts:");
  console.log("─".repeat(40));
  for (const user of demoUsers) {
    console.log(`Email: ${user.email}`);
    console.log(`Password: ${user.password}`);
    console.log("─".repeat(40));
  }
}

seedDemoUsers()
  .then(() => {
    console.log("\nSeeding complete!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exit(1);
  });
