import { DEFAULT_COLOR } from '@plait/core';
import { TRANSPARENT, NO_COLOR, WHITE } from '../constants/color';

// Convert 0-100 transparency to 0-255 integer
export const convertTransparencyToAlpha = (transparency: number): number => {
  return Math.round((100 - transparency) * 255 / 100);
};

// Convert 0-255 alpha value to 0-100 transparency
export const convertAlphaToTransparency = (alpha: number): number => {
  return Math.round((255 - alpha) * 100 / 255);
};

export function applyOpacityToHex(hexColor: string, opacity: number) {
  const alpha = convertTransparencyToAlpha(100 - opacity);
  const alphaHex = alpha.toString(16).padStart(2, '0');
  return `${hexColor}${alphaHex}`;
}

export function hexAlphaToOpacity(hexColor: string) {
  // Remove # prefix if it exists
  hexColor = hexColor.replace(/^#/, '');

  let alpha;
  if (hexColor.length === 8) {
    // 8-digit hex, extract last two digits as alpha value
    alpha = parseInt(hexColor.slice(6, 8), 16);
  } else if (hexColor.length === 4) {
    // 4-digit hex (shorthand), extract last digit and repeat
    alpha = parseInt(hexColor.slice(3, 4).repeat(2), 16);
  } else {
    // If no alpha channel, assume fully opaque
    return 100;
  }

  return 100 - convertAlphaToTransparency(alpha);
}

export function isValidColor(color: string) {
  if (color === 'none') {
    return false;
  }
  return true;
}

export function removeHexAlpha(hexColor: string) {
  // Remove # prefix if it exists and convert to uppercase
  const hexColorClone = hexColor.replace(/^#/, '').toUpperCase();

  if (hexColorClone.length === 8) {
    // 8-digit hex, remove last two digits
    return '#' + hexColorClone.slice(0, 6);
  } else if (hexColorClone.length === 4) {
    // 4-digit hex (shorthand), remove last digit
    return '#' + hexColorClone.slice(0, 3);
  } else if (hexColorClone.length === 6 || hexColorClone.length === 3) {
    // Already standard 6-digit or 3-digit format, return directly
    return '#' + hexColorClone;
  } else {
    return hexColor;
  }
}

export function isTransparent(color?: string) {
  return color === TRANSPARENT;
}

export function isWhite(color?: string) {
  return color === WHITE;
}

export function isFullyTransparent(opacity: number) {
  return opacity === 0;
}

export function isFullyOpaque(opacity: number) {
  return opacity === 100;
}

export function isNoColor(value: string) {
  return value === NO_COLOR;
}

export function isDefaultStroke(color?: string) {
  return !color || color === DEFAULT_COLOR;
}
