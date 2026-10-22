/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  // Disable source maps to reduce memory footprint
  productionBrowserSourceMaps: false,
};

module.exports = nextConfig;
