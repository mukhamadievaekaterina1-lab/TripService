import { barcodeBars } from "@/lib/trip-account/barcode";

export interface BarcodeProps {
  code: string;
}

export function Barcode({ code }: BarcodeProps) {
  const bars = barcodeBars(code);
  let x = 0;
  const rects = bars.map((width, index) => {
    const rect =
      index % 2 === 0 ? (
        <rect key={index} x={x} y={0} width={width} height={48} />
      ) : null;
    x += width;
    return rect;
  });

  return (
    <svg
      viewBox={`0 0 ${x} 48`}
      role="img"
      aria-label={`Штрих-код брони ${code}`}
      className="h-16 w-full text-ink"
      fill="currentColor"
      preserveAspectRatio="none"
    >
      {rects}
    </svg>
  );
}
