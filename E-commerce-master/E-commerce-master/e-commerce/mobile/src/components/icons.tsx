import React from 'react';
import { Text, View } from 'react-native';

export type IconName =
  | 'search'
  | 'bag'
  | 'user'
  | 'menu'
  | 'close'
  | 'chevron'
  | 'home'
  | 'grid'
  | 'pin'
  | 'chat'
  | 'info'
  | 'box'
  | 'star'
  | 'return'
  | 'sliders'
  | 'heart'
  | 'heart-filled'
  | 'lock'
  | 'check'
  | 'eye'
  | 'eye-off';

export function Icon({
  name,
  size = 20,
  color = '#1C1917',
  stroke = 1.8,
}: {
  name: IconName;
  size?: number;
  color?: string;
  stroke?: number;
}) {
  const s = size;
  const t = stroke;
  const square = (style: Record<string, unknown>) => (
    <View style={[{ position: 'absolute', backgroundColor: color, borderRadius: t }, style]} />
  );

  switch (name) {
    case 'search':
      return (
        <View style={{ width: s, height: s }}>
          <View
            style={{
              position: 'absolute',
              left: s * 0.06,
              top: s * 0.06,
              width: s * 0.6,
              height: s * 0.6,
              borderRadius: s * 0.3,
              borderWidth: t,
              borderColor: color,
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: s * 0.62,
              top: s * 0.72,
              width: s * 0.36,
              height: t,
              borderRadius: t,
              backgroundColor: color,
              transform: [{ rotate: '45deg' }],
            }}
          />
        </View>
      );
    case 'bag':
      return (
        <View style={{ width: s, height: s }}>
          <View
            style={{
              position: 'absolute',
              left: s * 0.12,
              top: s * 0.32,
              width: s * 0.76,
              height: s * 0.6,
              borderWidth: t,
              borderColor: color,
              borderRadius: s * 0.16,
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: s * 0.3,
              top: s * 0.08,
              width: s * 0.4,
              height: s * 0.32,
              borderWidth: t,
              borderBottomWidth: 0,
              borderColor: color,
              borderTopLeftRadius: s * 0.2,
              borderTopRightRadius: s * 0.2,
            }}
          />
        </View>
      );
    case 'user':
      return (
        <View style={{ width: s, height: s }}>
          <View
            style={{
              position: 'absolute',
              left: s * 0.31,
              top: s * 0.08,
              width: s * 0.38,
              height: s * 0.38,
              borderRadius: s * 0.19,
              borderWidth: t,
              borderColor: color,
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: s * 0.14,
              top: s * 0.56,
              width: s * 0.72,
              height: s * 0.34,
              borderWidth: t,
              borderBottomWidth: 0,
              borderColor: color,
              borderTopLeftRadius: s * 0.36,
              borderTopRightRadius: s * 0.36,
            }}
          />
        </View>
      );
    case 'menu':
      return (
        <View style={{ width: s, height: s }}>
          {square({ left: s * 0.12, top: s * 0.26, width: s * 0.76, height: t })}
          {square({ left: s * 0.12, top: s * 0.47, width: s * 0.76, height: t })}
          {square({ left: s * 0.12, top: s * 0.68, width: s * 0.56, height: t })}
        </View>
      );
    case 'close':
      return (
        <View style={{ width: s, height: s }}>
          <View
            style={{
              position: 'absolute',
              left: s * 0.14,
              top: s * 0.5 - t / 2,
              width: s * 0.72,
              height: t,
              borderRadius: t,
              backgroundColor: color,
              transform: [{ rotate: '45deg' }],
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: s * 0.14,
              top: s * 0.5 - t / 2,
              width: s * 0.72,
              height: t,
              borderRadius: t,
              backgroundColor: color,
              transform: [{ rotate: '-45deg' }],
            }}
          />
        </View>
      );
    case 'chevron':
      return (
        <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
          <View
            style={{
              width: s * 0.34,
              height: s * 0.34,
              borderTopWidth: t,
              borderRightWidth: t,
              borderColor: color,
              transform: [{ rotate: '45deg' }],
              marginLeft: -s * 0.08,
            }}
          />
        </View>
      );
    case 'home':
      return (
        <View style={{ width: s, height: s }}>
          <View
            style={{
              position: 'absolute',
              left: s * 0.06,
              top: s * 0.1,
              width: 0,
              height: 0,
              borderLeftWidth: s * 0.44,
              borderRightWidth: s * 0.44,
              borderBottomWidth: s * 0.34,
              borderLeftColor: 'transparent',
              borderRightColor: 'transparent',
              borderBottomColor: color,
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: s * 0.24,
              top: s * 0.43,
              width: s * 0.52,
              height: s * 0.45,
              borderWidth: t,
              borderTopWidth: 0,
              borderColor: color,
              borderBottomLeftRadius: s * 0.08,
              borderBottomRightRadius: s * 0.08,
            }}
          />
        </View>
      );
    case 'grid':
      return (
        <View style={{ width: s, height: s }}>
          {[
            [0.1, 0.1],
            [0.54, 0.1],
            [0.1, 0.54],
            [0.54, 0.54],
          ].map(([left, top], index) => (
            <View
              key={index}
              style={{
                position: 'absolute',
                left: s * left,
                top: s * top,
                width: s * 0.36,
                height: s * 0.36,
                borderWidth: t,
                borderColor: color,
                borderRadius: s * 0.08,
              }}
            />
          ))}
        </View>
      );
    case 'pin':
      return (
        <View style={{ width: s, height: s }}>
          <View
            style={{
              position: 'absolute',
              left: s * 0.2,
              top: s * 0.06,
              width: s * 0.6,
              height: s * 0.6,
              borderRadius: s * 0.3,
              borderWidth: t,
              borderColor: color,
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: s * 0.4,
              top: s * 0.34,
              width: s * 0.2,
              height: s * 0.2,
              borderRadius: s * 0.1,
              backgroundColor: color,
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: s * 0.32,
              top: s * 0.54,
              width: 0,
              height: 0,
              borderLeftWidth: s * 0.18,
              borderRightWidth: s * 0.18,
              borderTopWidth: s * 0.36,
              borderLeftColor: 'transparent',
              borderRightColor: 'transparent',
              borderTopColor: color,
            }}
          />
        </View>
      );
    case 'chat':
      return (
        <View style={{ width: s, height: s }}>
          <View
            style={{
              position: 'absolute',
              left: s * 0.08,
              top: s * 0.14,
              width: s * 0.84,
              height: s * 0.6,
              borderWidth: t,
              borderColor: color,
              borderRadius: s * 0.18,
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: s * 0.24,
              top: s * 0.65,
              width: 0,
              height: 0,
              borderTopWidth: s * 0.22,
              borderRightWidth: s * 0.18,
              borderTopColor: color,
              borderRightColor: 'transparent',
            }}
          />
        </View>
      );
    case 'info':
      return (
        <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
          <View
            style={{
              position: 'absolute',
              width: s * 0.86,
              height: s * 0.86,
              borderRadius: s * 0.43,
              borderWidth: t,
              borderColor: color,
            }}
          />
          <Text style={{ color, fontSize: s * 0.56, lineHeight: s * 0.72, fontWeight: '700' }}>i</Text>
        </View>
      );
    case 'box':
      return (
        <View style={{ width: s, height: s }}>
          <View
            style={{
              position: 'absolute',
              left: s * 0.12,
              top: s * 0.22,
              width: s * 0.76,
              height: s * 0.66,
              borderWidth: t,
              borderColor: color,
              borderRadius: s * 0.12,
            }}
          />
          {square({ left: s * 0.12, top: s * 0.44, width: s * 0.76, height: t })}
        </View>
      );
    case 'star':
      return (
        <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color, fontSize: s * 0.92, lineHeight: s }}>★</Text>
        </View>
      );
    case 'return':
      return (
        <View style={{ width: s, height: s }}>
          <View
            style={{
              position: 'absolute',
              left: s * 0.22,
              top: s * 0.24,
              width: s * 0.52,
              height: s * 0.4,
              borderTopWidth: t,
              borderRightWidth: t,
              borderColor: color,
              borderTopRightRadius: s * 0.24,
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: s * 0.08,
              top: s * 0.48,
              width: 0,
              height: 0,
              borderLeftWidth: s * 0.13,
              borderRightWidth: s * 0.13,
              borderTopWidth: s * 0.18,
              borderLeftColor: 'transparent',
              borderRightColor: 'transparent',
              borderTopColor: color,
            }}
          />
        </View>
      );
    case 'sliders':
      return (
        <View style={{ width: s, height: s }}>
          {square({ left: s * 0.08, top: s * 0.24, width: s * 0.84, height: t })}
          {square({ left: s * 0.08, top: s * 0.49, width: s * 0.84, height: t })}
          {square({ left: s * 0.08, top: s * 0.74, width: s * 0.84, height: t })}
          <View style={{ position: 'absolute', left: s * 0.56, top: s * 0.24 - s * 0.06, width: s * 0.24, height: s * 0.24, borderRadius: s * 0.12, backgroundColor: color }} />
          <View style={{ position: 'absolute', left: s * 0.2, top: s * 0.49 - s * 0.06, width: s * 0.24, height: s * 0.24, borderRadius: s * 0.12, backgroundColor: color }} />
          <View style={{ position: 'absolute', left: s * 0.62, top: s * 0.74 - s * 0.06, width: s * 0.24, height: s * 0.24, borderRadius: s * 0.12, backgroundColor: color }} />
        </View>
      );
    case 'heart':
    case 'heart-filled':
      return (
        <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color, fontSize: s * 0.9, lineHeight: s }}>{name === 'heart-filled' ? '♥' : '♡'}</Text>
        </View>
      );
    case 'lock':
      return (
        <View style={{ width: s, height: s }}>
          <View
            style={{
              position: 'absolute',
              left: s * 0.3,
              top: s * 0.12,
              width: s * 0.4,
              height: s * 0.34,
              borderWidth: t,
              borderBottomWidth: 0,
              borderColor: color,
              borderTopLeftRadius: s * 0.2,
              borderTopRightRadius: s * 0.2,
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: s * 0.16,
              top: s * 0.42,
              width: s * 0.68,
              height: s * 0.46,
              borderWidth: t,
              borderColor: color,
              borderRadius: s * 0.12,
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: s * 0.44,
              top: s * 0.56,
              width: s * 0.12,
              height: s * 0.18,
              borderRadius: s * 0.06,
              backgroundColor: color,
            }}
          />
        </View>
      );
    case 'check':
      return (
        <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
          <View
            style={{
              width: s * 0.5,
              height: s * 0.26,
              borderLeftWidth: t,
              borderBottomWidth: t,
              borderColor: color,
              transform: [{ rotate: '-45deg' }],
              marginTop: -s * 0.08,
            }}
          />
        </View>
      );
    case 'eye':
    case 'eye-off':
      return (
        <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
          <View
            style={{
              width: s * 0.84,
              height: s * 0.48,
              borderWidth: t,
              borderColor: color,
              borderRadius: s * 0.24,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: s * 0.24,
              height: s * 0.24,
              borderRadius: s * 0.12,
              backgroundColor: color,
            }}
          />
          {name === 'eye-off' ? (
            <View
              style={{
                position: 'absolute',
                width: s * 0.92,
                height: t,
                borderRadius: t,
                backgroundColor: color,
                transform: [{ rotate: '45deg' }],
              }}
            />
          ) : null}
        </View>
      );
    default:
      return <View style={{ width: s, height: s }} />;
  }
}
