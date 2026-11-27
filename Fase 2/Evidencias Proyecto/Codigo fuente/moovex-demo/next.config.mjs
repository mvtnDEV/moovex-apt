/** @type {import('next').NextConfig} */
const nextConfig = {
  // La app instalable (PWA) vive en /app/: sin esto Next redirige a /app, fuera del alcance de su service worker.
  skipTrailingSlashRedirect: true,
  // moovex-app exportada a web vive en public/app (la genera scripts/demo.mjs).
  // Al recargar una ruta interna (/app/bodega, /app/conductor/...) se sirve su index.html.
  async rewrites() {
    return {
      fallback: [{ source: "/app/:path*", destination: "/app/index.html" }],
    };
  },
};

export default nextConfig;
