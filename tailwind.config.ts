import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#0f172a",
        mist: "#f8fafc",
        brand: {
          50: "#f3f7ff",
          100: "#dfe9ff",
          500: "#3b82f6",
          600: "#2563eb",
          700: "#1d4ed8"
        },
        accent: "#f97316",
        success: "#10b981",
        warn: "#f59e0b",
        danger: "#ef4444"
      },
      boxShadow: {
        soft: "0 24px 80px rgba(15, 23, 42, 0.10)"
      },
      backgroundImage: {
        hero: "radial-gradient(circle at top left, rgba(59,130,246,0.24), transparent 36%), radial-gradient(circle at top right, rgba(249,115,22,0.18), transparent 28%), linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)"
      }
    }
  },
  plugins: []
};

export default config;
