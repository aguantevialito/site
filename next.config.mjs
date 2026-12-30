/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  output: "standalone",
  // Las columnas se leen del disco en runtime; hay que incluirlas en el build standalone
  outputFileTracingIncludes: { "/**": ["./content/columnas/**/*"] },
};

export default nextConfig;

