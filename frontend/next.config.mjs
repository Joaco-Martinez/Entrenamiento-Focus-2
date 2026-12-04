/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [{ source: "/knno", destination: "/knno-presupuesto", permanent: true }];
  },
  async rewrites() {
    return [{ source: "/knno-presupuesto", destination: "/presupuesto/knno" }, { source: "/presupuestomati\\.mixer", destination: "/presupuesto/presupuestomati.mixer" }];
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
  remotePatterns: [
    {
      protocol: "https",
      hostname: "res.cloudinary.com",
    },
    {
      protocol: "https",
      hostname: "images.unsplash.com",
    },
  ],
},

}

export default nextConfig
