import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // PGlite solo se usa en local, cuando no hay DATABASE_URL.
  serverExternalPackages: ['@electric-sql/pglite'],
  outputFileTracingExcludes: { '/*': ['node_modules/@electric-sql/**', '.data/**'] },
  experimental: { optimizePackageImports: ['@phosphor-icons/react'] },
}

export default nextConfig
