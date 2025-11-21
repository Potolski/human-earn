/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['ipfs.io', 'gateway.pinata.cloud'], // Add IPFS gateways
  },
};

module.exports = nextConfig;

