import { prisma } from './lib/prisma.js';

async function test() {
  try {
    const user = await prisma.user.findFirst();
    console.log("Prisma connection successful! Found user:", user ? "yes" : "no");
  } catch (e) {
    console.error("Prisma connection failed:", e);
  }
}

test();
