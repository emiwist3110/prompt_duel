/** @type {import('next').NextConfig} */
const nextConfig = {
  // Image Optimization is off: Next 14 has open security advisories against it
  // and the app does not use next/image yet.
  images: { unoptimized: true },
};

export default nextConfig;
