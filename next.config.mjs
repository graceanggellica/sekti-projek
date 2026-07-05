/** @type {import('next').NextConfig} */
// Bypass self-signed certificate untuk server Glot (compile.sekti.web.id)
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  async headers() {
    return [
      {
        // Cache aset statis Next.js (sudah di-hash, aman immutable)
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        // Cache gambar di folder public
        source: '/images/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        // Cache logo di folder public
        source: '/logo/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/dashboard',
        destination: '/auth/dashboard',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
