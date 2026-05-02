/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0B0B0B",
        surface: "#1A1A1A",
        brand: "#0F3D3E",
        "brand-hover": "#145456",
        "text-main": "#EDEDED",
        "text-muted": "#9A9A9A",
        success: "#22C55E",
        danger: "#EF4444",
        warning: "#F59E0B",
        "border-main": "#2A2A2A",
        background: "#0B0B0B",
        foreground: "#EDEDED",
        card: {
          DEFAULT: "#1A1A1A",
          foreground: "#EDEDED",
        },
        popover: {
          DEFAULT: "#1A1A1A",
          foreground: "#EDEDED",
        },
        primary: {
          DEFAULT: "#0F3D3E",
          foreground: "#EDEDED",
        },
        secondary: {
          DEFAULT: "#2A2A2A",
          foreground: "#EDEDED",
        },
        muted: {
          DEFAULT: "#2A2A2A",
          foreground: "#9A9A9A",
        },
        accent: {
          DEFAULT: "#145456",
          foreground: "#EDEDED",
        },
        destructive: {
          DEFAULT: "#EF4444",
          foreground: "#EDEDED",
        },
        input: "#2A2A2A",
        ring: "#0F3D3E",
        border: "#2A2A2A",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
};
