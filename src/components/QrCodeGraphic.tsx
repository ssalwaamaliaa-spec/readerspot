import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeGraphicProps {
  value: string;
  size?: number;
  label?: string;
}

export const QrCodeGraphic: React.FC<QrCodeGraphicProps> = ({
  value,
  size = 132,
  label,
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 1,
      color: {
        dark: '#18181B',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  return (
    <div className="inline-flex flex-col items-center gap-1.5">
      <div
        className="bg-white border border-zinc-200 rounded-xl p-2 flex items-center justify-center"
        style={{ width: size + 16, height: size + 16 }}
      >
        {dataUrl ? (
          <img
            src={dataUrl}
            alt={`QR Code ${value}`}
            width={size}
            height={size}
            className="block rounded"
          />
        ) : (
          <div className="w-full h-full bg-zinc-100 rounded animate-pulse" />
        )}
      </div>
      {label && (
        <span className="font-mono text-xs font-medium text-zinc-600 tabular-nums">
          {label}
        </span>
      )}
    </div>
  );
};
