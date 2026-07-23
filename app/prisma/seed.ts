import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Create admin settings
  await prisma.adminSettings.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton", acceptingOrders: true },
  });

  // Check if already seeded
  const count = await prisma.menuItem.count();
  if (count > 0) {
    console.log("Already seeded, skipping.");
    return;
  }

  // Seed sample menu items
  const items = [
    {
      name: "Chicken Biryani",
      description: "Fragrant basmati rice layered with tender chicken, aromatic spices, and fresh herbs. Served with raita.",
      price: 220,
      imageUrl: "",
      isAvailable: true,
    },
    {
      name: "Paneer Butter Masala",
      description: "Soft paneer cubes in a rich, creamy tomato-based gravy with butter and aromatic spices.",
      price: 180,
      imageUrl: "",
      isAvailable: true,
    },
    {
      name: "Mutton Rogan Josh",
      description: "Slow-cooked mutton in a flavorful Kashmiri-style gravy with whole spices and yogurt.",
      price: 320,
      imageUrl: "",
      isAvailable: true,
    },
    {
      name: "Dal Makhani",
      description: "Creamy black lentils slow-cooked overnight with butter, cream, and mild spices.",
      price: 150,
      imageUrl: "",
      isAvailable: true,
    },
    {
      name: "Garlic Naan (3 pcs)",
      description: "Soft, fluffy naan bread topped with garlic butter and fresh coriander.",
      price: 90,
      imageUrl: "",
      isAvailable: true,
    },
    {
      name: "Gulab Jamun (4 pcs)",
      description: "Golden fried milk dumplings soaked in rose-scented sugar syrup. Served warm.",
      price: 100,
      imageUrl: "",
      isAvailable: false,
    },
  ];

  for (const item of items) {
    await prisma.menuItem.create({ data: item });
  }

  console.log("Seed data created successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
