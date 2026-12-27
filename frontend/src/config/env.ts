const apiUrl = import.meta.env.VITE_API_URL?.trim();

if (!apiUrl) {
  throw new Error(
    "Falta VITE_API_URL. Copiá frontend/.env.example a frontend/.env y definí la URL de la API.",
  );
}

try {
  new URL(apiUrl);
} catch {
  throw new Error("VITE_API_URL debe ser una URL absoluta válida.");
}

export const env = {
  apiUrl,
  enableDemoFailures: import.meta.env.VITE_ENABLE_DEMO_FAILURES === "true",
  enableDemoSearchDelays:
    import.meta.env.VITE_ENABLE_DEMO_SEARCH_DELAYS === "true",
} as const;
