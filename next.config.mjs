/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: [
      '@prisma/adapter-better-sqlite3',
      'better-sqlite3',
      'bindings',
      'argon2',
    ],
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals = [...(config.externals || []), 'better-sqlite3', 'bindings', 'argon2']
    }
    return config
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
