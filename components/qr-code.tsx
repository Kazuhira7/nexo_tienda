import QRCode from "qrcode";

/**
 * QR code as a crisp SVG (works on the server, the client and thermal printers).
 * Size comes from className; `quiet` is the white margin in modules.
 */
export function QrCode({ value, className, color = "#000", background = "#fff", quiet = 2, title }: {
  value: string; className?: string; color?: string; background?: string; quiet?: number; title?: string;
}) {
  const { modules } = QRCode.create(value, { errorCorrectionLevel: "M" });
  const n = modules.size;
  let d = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (modules.get(y, x)) d += `M${x} ${y}h1v1h-1z`;
    }
  }
  const box = n + quiet * 2;
  return (
    <svg viewBox={`${-quiet} ${-quiet} ${box} ${box}`} className={className} shapeRendering="crispEdges"
      role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <rect x={-quiet} y={-quiet} width={box} height={box} fill={background} />
      <path d={d} fill={color} />
    </svg>
  );
}
