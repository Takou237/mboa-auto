import React, { useMemo } from 'react';
import { View } from 'react-native';
import QRCode from 'qrcode';
import Svg, { Path, Rect } from 'react-native-svg';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  backgroundColor?: string;
  color?: string;
}

export function QrCodeSvg({
  value,
  size = 160,
  backgroundColor = '#FFFFFF',
  color = '#111827',
}: QrCodeSvgProps) {
  const { pathData, moduleCount } = useMemo(() => {
    try {
      const qr = QRCode.create(value || ' ', { errorCorrectionLevel: 'M' });
      const count = qr.modules.size;
      const data = qr.modules.data;
      const segments: string[] = [];
      for (let row = 0; row < count; row++) {
        for (let col = 0; col < count; col++) {
          if (data[row * count + col]) {
            segments.push(`M${col} ${row}h1v1h-1z`);
          }
        }
      }
      return { pathData: segments.join(''), moduleCount: count };
    } catch {
      return { pathData: '', moduleCount: 1 };
    }
  }, [value]);

  const quietZone = 2;
  const viewBoxSize = moduleCount + quietZone * 2;

  return (
    <View
      style={{
        width: size,
        height: size,
        backgroundColor,
        borderRadius: 12,
        overflow: 'hidden',
      }}
    >
      <Svg
        width={size}
        height={size}
        viewBox={`-${quietZone} -${quietZone} ${viewBoxSize} ${viewBoxSize}`}
      >
        <Rect
          x={-quietZone}
          y={-quietZone}
          width={viewBoxSize}
          height={viewBoxSize}
          fill={backgroundColor}
        />
        {pathData ? <Path d={pathData} fill={color} /> : null}
      </Svg>
    </View>
  );
}
