/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["@prisma/client", "bcrypt", "better-sqlite3"],
};

export default nextConfig;
