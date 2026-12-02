"use client";

// Fires only when the root layout itself breaks. It replaces the layout, so it brings its own
// <html>, <body> and plain styles (the app's CSS and fonts are not available here).
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="es">
      <body style={{ margin: 0, fontFamily: "ui-sans-serif, system-ui, sans-serif", background: "#FFF8F2", color: "#0B1530" }}>
        <main style={{ minHeight: "100svh", display: "grid", placeItems: "center", padding: "24px", textAlign: "center" }}>
          <div style={{ maxWidth: 420 }}>
            <h1 style={{ fontSize: 28, fontWeight: 800, margin: "0 0 12px" }}>ventti no pudo abrirse</h1>
            <p style={{ color: "#475569", lineHeight: 1.5, margin: "0 0 20px" }}>
              Tus datos están guardados. Recarga la página; si sigue igual, escríbenos por WhatsApp.
            </p>
            <button type="button" onClick={() => retry()}
              style={{ height: 48, padding: "0 24px", border: 0, borderRadius: 8, background: "#C2410C", color: "#fff", fontSize: 16, fontWeight: 600, cursor: "pointer" }}>
              Intentar de nuevo
            </button>
            {error.digest && <p style={{ color: "#64748B", fontSize: 12, marginTop: 16 }}>Código: {error.digest}</p>}
          </div>
        </main>
      </body>
    </html>
  );
}
