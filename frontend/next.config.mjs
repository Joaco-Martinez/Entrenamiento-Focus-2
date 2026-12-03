/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [{ source: "/knno", destination: "/presupuesto/knno" }, { source: "/presupuestomati\\.mixer", destination: "/presupuesto/presupuestomati.mixer" }];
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
