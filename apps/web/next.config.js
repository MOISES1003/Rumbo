const path = require("path");
const { loadEnvConfig } = require("@next/env");

const rootDir = path.resolve(__dirname, "../../");

// Cargar variables de entorno desde Rumbo/.env
loadEnvConfig(rootDir);

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Conserva aquí tu configuración actual
};

module.exports = nextConfig;