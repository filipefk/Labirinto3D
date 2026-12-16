import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Uma só cópia do React (os links do pnpm no Windows podem gerar caminhos diferentes).
  resolve: { dedupe: ["react", "react-dom"] },
  server: { port: 5173, open: true },
});
