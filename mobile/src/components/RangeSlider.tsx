import React, { useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import { useTheme } from '../providers/ThemeProvider';

interface RangeSliderProps {
  min: number;
  max: number;
  step: number;
  lowValue?: number;
  highValue?: number;
  singleLow?: boolean;
  onChange: (low: number | undefined, high: number | undefined) => void;
}

const THUMB_SIZE = 22;

/**
 * Self-contained dual-thumb range slider styled after the mobile.de purple slider.
 */
export function RangeSlider({
  min,
  max,
  step,
  lowValue,
  highValue,
  singleLow = false,
  onChange,
}: RangeSliderProps) {
  const { colors } = useTheme();
  const [trackWidth, setTrackWidth] = useState(0);

  const curLow = lowValue !== undefined ? Math.max(min, Math.min(max, lowValue)) : min;
  const curHigh = singleLow
    ? max
    : highValue !== undefined
      ? Math.max(curLow, Math.min(max, highValue))
      : max;

  const stateRef = useRef({
    trackWidth,
    curLow,
    curHigh,
    activeThumb: 'low' as 'low' | 'high',
    startLow: curLow,
    startHigh: curHigh,
  });

  stateRef.current.trackWidth = trackWidth;
  stateRef.current.curLow = curLow;
  stateRef.current.curHigh = curHigh;

  const snap = (val: number) => {
    const clamped = Math.max(min, Math.min(max, val));
    const snapped = min + Math.round((clamped - min) / step) * step;
    return Math.max(min, Math.min(max, snapped));
  };

  const emit = (nextLow: number, nextHigh: number) => {
    onChange(
      nextLow <= min ? undefined : nextLow,
      nextHigh >= max ? undefined : nextHigh,
    );
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          const { trackWidth: w, curLow: lo, curHigh: hi } = stateRef.current;
          if (w <= 0) return;
          const x = Math.max(0, Math.min(w, evt.nativeEvent.locationX));
          const lowX = ((lo - min) / (max - min)) * w;
          const highX = ((hi - min) / (max - min)) * w;
          const distLow = Math.abs(x - lowX);
          const distHigh = Math.abs(x - highX);
          stateRef.current.activeThumb = singleLow || distLow <= distHigh ? 'low' : 'high';
          stateRef.current.startLow = lo;
          stateRef.current.startHigh = hi;

          const val = snap(min + (x / w) * (max - min));
          if (stateRef.current.activeThumb === 'low') {
            emit(Math.min(val, hi), hi);
          } else {
            emit(lo, Math.max(val, lo));
          }
        },
        onPanResponderMove: (_evt, gesture) => {
          const {
            trackWidth: w,
            activeThumb,
            startLow,
            startHigh,
          } = stateRef.current;
          if (w <= 0) return;
          const deltaVal = (gesture.dx / w) * (max - min);
          if (activeThumb === 'low') {
            const nextLow = Math.min(snap(startLow + deltaVal), startHigh);
            emit(nextLow, startHigh);
          } else {
            const nextHigh = Math.max(snap(startHigh + deltaVal), startLow);
            emit(startLow, nextHigh);
          }
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [min, max, step, singleLow],
  );

  const usableW = Math.max(1, trackWidth - THUMB_SIZE);
  const lowPct = (curLow - min) / (max - min);
  const highPct = (curHigh - min) / (max - min);
  const lowLeft = lowPct * usableW;
  const highLeft = highPct * usableW;

  return (
    <View
      style={styles.container}
      onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
      {...panResponder.panHandlers}
    >
      {/* Background full rail */}
      <View
        pointerEvents="none"
        style={[styles.rail, { backgroundColor: colors.border }]}
      />

      {/* Active purple selected range */}
      {trackWidth > 0 && (
        <View
          pointerEvents="none"
          style={[
            styles.activeTrack,
            {
              left: THUMB_SIZE / 2 + lowLeft,
              width: Math.max(0, highLeft - lowLeft),
              backgroundColor: colors.purple,
            },
          ]}
        />
      )}

      {/* Low Thumb */}
      {trackWidth > 0 && (
        <View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              left: lowLeft,
              backgroundColor: colors.white,
              borderColor: colors.purple,
            },
          ]}
        />
      )}

      {/* High Thumb */}
      {trackWidth > 0 && !singleLow && (
        <View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              left: highLeft,
              backgroundColor: colors.white,
              borderColor: colors.purple,
            },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 36,
    justifyContent: 'center',
  },
  rail: {
    height: 4,
    borderRadius: 2,
    marginHorizontal: THUMB_SIZE / 2,
  },
  activeTrack: {
    position: 'absolute',
    height: 4,
    borderRadius: 2,
  },
  thumb: {
    position: 'absolute',
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    borderWidth: 2,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
});
