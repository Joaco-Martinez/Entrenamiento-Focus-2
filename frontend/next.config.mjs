/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      { source: "/matias-ledesma", destination: "/mati.mixer", permanent: true },
      { source: "/knno", destination: "/knno-presupuesto", permanent: true },
      { source: "/presupuestomati\\.mixer", destination: "/Mati.mixer-Presupuesto", permanent: true },
    ];
  },
  async rewrites() {
    return [
      { source: "/knno-presupuesto", destination: "/presupuesto/knno" },
      { source: "/Mati\\.mixer-Presupuesto", destination: "/presupuesto/presupuestomati.mixer" },
      ...["ARS", "USD"].map(currency => ({
        source: "/Mati\\.mixer-Presupuesto\\(" + currency + "\\)",
        destination: "/presupuesto/presupuestomati.mixer?moneda=" + currency,
      })),
    ];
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
