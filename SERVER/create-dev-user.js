const prisma = require("./prisma");

async function main() {
  const user = await prisma.user.upsert({
    where: {
      email: "dev@example.com"
    },
    update: {},
    create: {
      name: "Development User",
      email: "dev@example.com",
      password: "temporary-password"
    }
  });

  console.log("Development user created successfully!");
  console.log("User ID:", user.id);
}

main()
  .catch((error) => {
    console.error("Error creating development user:", error);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });