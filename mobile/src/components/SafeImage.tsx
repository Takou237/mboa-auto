import React, { useEffect, useState } from 'react';
import {
  Image,
  type ImageResizeMode,
  type ImageStyle,
  type StyleProp,
} from 'react-native';

const PLACEHOLDER_IMAGE = require('../assets/car-placeholder.jpg');

interface SafeImageProps {
  uri?: string | null;
  style?: StyleProp<ImageStyle>;
  resizeMode?: ImageResizeMode;
}

/**
 * Renders a remote image URI and falls back to the bundled car placeholder if loading fails.
 */
export function SafeImage({ uri, style, resizeMode = 'cover' }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [uri]);

  const source = !failed && uri ? { uri } : PLACEHOLDER_IMAGE;

  return (
    <Image
      source={source}
      style={style}
      resizeMode={resizeMode}
      onError={(e) => {
        if (__DEV__ && uri) {
          console.warn('[SafeImage] Failed to load:', uri, e.nativeEvent?.error);
        }
        setFailed(true);
      }}
    />
  );
}
