import createNextIntlPlugin from "next-intl/plugin"

const withNextIntl = createNextIntlPlugin("./i18n/request.ts")

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: [
      "@prisma/adapter-better-sqlite3",
      "better-sqlite3",
      "bindings",
      "argon2",
    ],
  },
  webpack: (config, { isServer }) => {
    config.ignoreWarnings = [
      ...(config.ignoreWarnings || []),
      { module: /next-intl/ },
      /Build dependencies behind this expression are ignored/,
    ]
    if (isServer) {
      config.externals = [...(config.externals || []), "better-sqlite3", "bindings", "argon2"]
    }
    return config
  },
  images: {
    unoptimized: true,
  },
}

export default withNextIntl(nextConfig)
