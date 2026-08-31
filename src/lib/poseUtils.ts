export type Point = { x: number; y: number };

/**
 * Compute the angle (in degrees) formed by three points: A (point1), B (vertex), C (point2).
 * Returns a value between 0 and 180.
 */
export function angleBetweenPoints(p1: Point, vertex: Point, p2: Point): number {
  const a = Math.hypot(vertex.x - p1.x, vertex.y - p1.y);
  const b = Math.hypot(vertex.x - p2.x, vertex.y - p2.y);
  const c = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  // Law of Cosines
  const cosTheta = (a * a + b * b - c * c) / (2 * a * b);
  const theta = Math.acos(Math.min(1, Math.max(-1, cosTheta)));
  return (theta * 180) / Math.PI;
}

/**
 * Evaluate a single PoseCriterion against the current pose keypoints.
 * Returns true if the angle is within tolerance.
 */
export function evaluateCriterion(
  criterion: import("../constants/poseReferenceData").PoseCriterion,
  keypoints: import("../constants/poseReferenceData").PoseKeypoints
): boolean {
  const [p1Name, vertexName, p2Name] = criterion.points;
  const p1 = keypoints[p1Name];
  const vertex = keypoints[vertexName];
  const p2 = keypoints[p2Name];
  if (!p1 || !vertex || !p2) return false;
  const angle = angleBetweenPoints({ x: p1[0], y: p1[1] }, { x: vertex[0], y: vertex[1] }, { x: p2[0], y: p2[1] });
  return Math.abs(angle - criterion.target) <= criterion.tolerance;
}
