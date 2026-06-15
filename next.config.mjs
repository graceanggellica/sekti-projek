/** @type {import('next').NextConfig} */
// Bypass self-signed certificate untuk server Glot (compile.sekti.web.id)
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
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
