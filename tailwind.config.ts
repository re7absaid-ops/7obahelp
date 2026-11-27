import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)", card: "var(--card)", primary: "var(--primary)", onp: "var(--onp)",
        sec: "var(--sec)", acc: "var(--acc)", text: "var(--text)", muted: "var(--muted)",
        border: "var(--border)", tint: "var(--tint)", peach: "var(--peach)",
      },
      borderRadius: { xl2: "20px", xl3: "24px" },
    },
  },
  plugins: [],
};
export default config;
