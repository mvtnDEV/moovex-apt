// Config dinámica: igual que app.json, pero si MOOVEX_BASE_URL está definida
// (ej. "/app") la app web se exporta para servirse bajo esa ruta. Sin la variable
// no cambia nada (capturas y `expo start` siguen igual).
module.exports = ({ config }) => ({
  ...config,
  experiments: {
    ...config.experiments,
    ...(process.env.MOOVEX_BASE_URL ? { baseUrl: process.env.MOOVEX_BASE_URL } : {}),
  },
});
