import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        appBg: "#F3F6FB",
        sidebarBg: "#101E36",
        sidebarActive: "#263B5C",
        mainText: "#17243B",
        secondaryText: "#52627A",
        mutedText: "#71809A",
        tableHeaderText: "#26364D",
        tableHeaderBg: "#F1F5F9",
        cardBg: "#FFFFFF",
        borderCol: "#E2E8F1",
        "page-bg": "#f3f6fb",
        surface: "#ffffff",
        sidebar: {
          DEFAULT: "#101e36",
          hover: "#263b5c",
          nav: "#b8c6df",
          subtitle: "#9fb1cf",
        },
        "table-header": "#f9fbfe",
        insight: "#f8fafc",
        preview: {
          DEFAULT: "#f0f4fa",
          placeholder: "#e8eef7",
        },
        "asset-placeholder": "#eaf0f8",
        ink: {
          DEFAULT: "#17243b",
          secondary: "#243855",
          label: "#51617a",
          metric: "#334155",
          muted: "#71809a",
          subtle: "#64748b",
        },
        brand: {
          DEFAULT: "#2563eb",
          hover: "#1d4ed8",
          bar: "#3b82f6",
          "active-border": "#60a5fa",
          "pill-bg": "#e5f1ff",
          "pill-text": "#2160b5",
          "tab-bg": "#eaf2ff",
          "soft-bg": "#dbeafe",
          "soft-text": "#1d4ed8",
        },
        danger: {
          bg: "#fff0f0",
          text: "#bb2222",
          border: "#f2c9c9",
        },
        notice: {
          bg: "#fff8e8",
          text: "#805c17",
          border: "#f6e4ae",
        },
        "border-card": "#e2e8f1",
        "border-insight": "#e2e8f0",
        "border-table": "#e8edf5",
        "border-input": "#d7dfec",
        "border-button": "#d6deea",
        "border-tab": "#d8e2ef",
        "border-metric": "#dbe3ee",
        "border-preview": "#b7c7db",
        track: {
          bar: "#e7edf7",
          barline: "#e9eff8",
        },
      },
      boxShadow: {
        card: "0 2px 9px rgba(21, 36, 60, 0.024)",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        mono: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
