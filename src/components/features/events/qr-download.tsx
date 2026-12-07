'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';

/** A QR code for a link, drawn here in the browser, with a button to save it as a PNG for posters and flyers. */
export default function QrDownload({ url, filename, label }: { url: string; filename: string; label: string }) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    QRCode.toDataURL(url, { width: 1024, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#091426', light: '#ffffff' } })
      .then((data) => live && setSrc(data))
      .catch(() => live && setSrc(null));
    return () => { live = false; };
  }, [url]);

  return (
    <div className="flex items-center gap-3">
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-white p-1 ring-1 ring-(--d-line)">
        {src && (
          // eslint-disable-next-line @next/next/no-img-element -- a data: URL drawn in the browser
          <img src={src} alt={`QR code for ${label}`} className="h-full w-full" />
        )}
      </div>
      {src && (
        <a href={src} download={filename} className="inline-flex items-center gap-1.5 text-sm font-medium text-(--d-accent) hover:underline">
          <Download className="h-4 w-4" aria-hidden="true" /> Download QR code
        </a>
      )}
    </div>
  );
}
