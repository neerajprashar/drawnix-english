import {
  getSelectedElements,
  idCreator,
  isPointInPolygon,
  PlaitBoard,
  PlaitElement,
  Point,
  RectangleClient,
  rotateAntiPointsByElement,
  Selection,
  ThemeColorMode,
} from '@plait/core';
import { Freehand, FreehandShape, FreehandThemeColors } from './type';
import {
  DefaultDrawStyle,
  isClosedCustomGeometry,
  isClosedPoints,
  isHitPolyLine,
  isRectangleHitRotatedPoints,
} from '@plait/draw';

export function getFreehandPointers() {
  return [FreehandShape.feltTipPen];
}

export const createFreehandElement = (
  shape: FreehandShape,
  points: Point[]
): Freehand => {
  const element: Freehand = {
    id: idCreator(),
    type: 'freehand',
    shape,
    points,
  };
  return element;
};

export const isHitFreehand = (
  board: PlaitBoard,
  element: Freehand,
  point: Point
) => {
  const antiPoint = rotateAntiPointsByElement(board, point, element) || point;
  const points = element.points;
  if (isClosedPoints(element.points)) {
    return (
      isPointInPolygon(antiPoint, points) || isHitPolyLine(points, antiPoint)
    );
  } else {
    return isHitPolyLine(points, antiPoint);
  }
};

export const isRectangleHitFreehand = (
  board: PlaitBoard,
  element: Freehand,
  selection: Selection
) => {
  const rangeRectangle = RectangleClient.getRectangleByPoints([
    selection.anchor,
    selection.focus,
  ]);
  return isRectangleHitRotatedPoints(
    rangeRectangle,
    element.points,
    element.angle
  );
};

export const getSelectedFreehandElements = (board: PlaitBoard) => {
  return getSelectedElements(board).filter((ele) => Freehand.isFreehand(ele));
};

export const getFreehandDefaultStrokeColor = (theme: ThemeColorMode) => {
  return FreehandThemeColors[theme].strokeColor;
};

export const getFreehandDefaultFill = (theme: ThemeColorMode) => {
  return FreehandThemeColors[theme].fill;
};

export const getStrokeColorByElement = (
  board: PlaitBoard,
  element: PlaitElement
) => {
  const defaultColor = getFreehandDefaultStrokeColor(
    board.theme.themeColorMode
  );
  const strokeColor = element.strokeColor || defaultColor;
  return strokeColor;
};

export const getFillByElement = (board: PlaitBoard, element: PlaitElement) => {
  const defaultFill =
    Freehand.isFreehand(element) && isClosedCustomGeometry(board, element)
      ? getFreehandDefaultFill(board.theme.themeColorMode)
      : DefaultDrawStyle.fill;
  const fill = element.fill || defaultFill;
  return fill;
};

export function gaussianWeight(x: number, sigma: number) {
  return Math.exp(-(x * x) / (2 * sigma * sigma));
}

export function gaussianSmooth(
  points: Point[],
  sigma: number,
  windowSize: number
) {
  if (points.length < 2) return points;

  const halfWindow = Math.floor(windowSize / 2);
  const smoothedPoints: Point[] = [];

  // Method 1: Endpoint mirroring
  function getMirroredPoint(idx: number): Point {
    if (idx < 0) {
      // Left end mirroring
      const mirrorIdx = -idx - 1;
      if (mirrorIdx < points.length) {
        // Symmetric point centered on the first point
        return [
          2 * points[0][0] - points[mirrorIdx][0],
          2 * points[0][1] - points[mirrorIdx][1],
        ];
      }
    } else if (idx >= points.length) {
      // Right end mirroring
      const mirrorIdx = 2 * points.length - idx - 1;
      if (mirrorIdx >= 0) {
        // Symmetric point centered on the last point
        return [
          2 * points[points.length - 1][0] - points[mirrorIdx][0],
          2 * points[points.length - 1][1] - points[mirrorIdx][1],
        ];
      }
    }
    return points[idx];
  }

  // Method 2: Adaptive window
  function getAdaptiveWindow(i: number): number {
    // Use smaller window at endpoints
    const distToEdge = Math.min(i, points.length - 1 - i);
    return Math.min(halfWindow, distToEdge + Math.floor(halfWindow / 2));
  }

  for (let i = 0; i < points.length; i++) {
    let sumX = 0;
    let sumY = 0;
    let weightSum = 0;

    // Use adaptive window for endpoints
    const adaptiveWindow = getAdaptiveWindow(i);

    for (let j = -adaptiveWindow; j <= adaptiveWindow; j++) {
      const idx = i + j;
      const point = getMirroredPoint(idx);

      // Use gradient weights at endpoints
      let weight = gaussianWeight(j, sigma);

      // Endpoint weight adjustment
      if (i < halfWindow || i >= points.length - halfWindow) {
        // Increase weight of original endpoint values
        const edgeFactor = 1 + 0.5 * (1 - Math.abs(j) / adaptiveWindow);
        weight *= j === 0 ? edgeFactor : 1;
      }

      sumX += point[0] * weight;
      sumY += point[1] * weight;
      weightSum += weight;
    }

    // Special handling for endpoints
    if (i === 0 || i === points.length - 1) {
      // Keep endpoints unchanged
      smoothedPoints.push([points[i][0], points[i][1]]);
    } else {
      // Smooth intermediate points
      smoothedPoints.push([sumX / weightSum, sumY / weightSum]);
    }
  }

  return smoothedPoints;
}
