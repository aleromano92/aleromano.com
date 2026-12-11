export const HORIZON = 2;
export const PHOTON_SPHERE = 3;
export const INNERMOST_STABLE_ORBIT = 6;
export const CRITICAL_IMPACT = Math.sqrt(27);

const CLOSEST_CAMERA = 3.05;
const FARTHEST_CAMERA = 1e6;
const BISECTIONS = 60;

export function lapse(radius: number): number {
  return Math.sqrt(Math.max(0, 1 - HORIZON / radius));
}

export function impactParameter(cameraRadius: number, viewAngle: number): number {
  return (cameraRadius * Math.sin(viewAngle)) / lapse(cameraRadius);
}

export function shadowAngle(cameraRadius: number): number {
  return Math.asin(Math.min(1, (CRITICAL_IMPACT / cameraRadius) * lapse(cameraRadius)));
}

export function cameraRadiusForShadow(shadowTangent: number): number {
  let near = CLOSEST_CAMERA;
  let far = FARTHEST_CAMERA;
  for (let step = 0; step < BISECTIONS; step++) {
    const middle = Math.sqrt(near * far);
    if (Math.tan(shadowAngle(middle)) > shadowTangent) near = middle;
    else far = middle;
  }
  return Math.sqrt(near * far);
}

export function discFlux(radius: number): number {
  if (radius <= INNERMOST_STABLE_ORBIT) return 0;
  return (1 - Math.sqrt(INNERMOST_STABLE_ORBIT / radius)) / radius ** 3;
}
