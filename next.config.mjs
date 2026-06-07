/** @type {import(''next'').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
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
