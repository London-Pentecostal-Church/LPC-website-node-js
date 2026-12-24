// Map projection for the stylised London and Essex atlas.
export const ATLAS_BOUNDS = { width: 1000, height: 620, minLng: -0.45, maxLng: 1.0, minLat: 51.32, maxLat: 51.88 };
export function projectPlace(place, bounds = ATLAS_BOUNDS) {
  return [
    ((place[1] - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * bounds.width,
    ((bounds.maxLat - place[0]) / (bounds.maxLat - bounds.minLat)) * bounds.height,
  ];
}
export function isOnAtlas(place, bounds = ATLAS_BOUNDS) {
  return place[0] >= bounds.minLat && place[0] <= bounds.maxLat && place[1] >= bounds.minLng && place[1] <= bounds.maxLng;
}
export const smoothPath = (places) => {
  const points = places.map((place) => projectPlace(place));
  let path = 'M' + points[0].map((value) => value.toFixed(1)).join(' ');
  for (let i = 1; i < points.length - 1; i++) {
    const middle = [(points[i][0] + points[i + 1][0]) / 2, (points[i][1] + points[i + 1][1]) / 2];
    path += ` Q${points[i][0].toFixed(1)} ${points[i][1].toFixed(1)} ${middle[0].toFixed(1)} ${middle[1].toFixed(1)}`;
  }
  const last = points[points.length - 1];
  return path + ` L${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
};
export const thames = [[51.43, -1.2], [51.455, -0.45], [51.47, -0.32], [51.49, -0.23], [51.485, -0.17], [51.507, -0.12], [51.508, -0.06], [51.487, -0.02], [51.503, 0.02], [51.495, 0.08], [51.51, 0.13], [51.48, 0.21], [51.465, 0.27], [51.452, 0.33], [51.45, 0.4]];
export const estuary = [[51.458, 0.38], [51.475, 0.44], [51.505, 0.5], [51.51, 0.58], [51.535, 0.65], [51.53, 0.72], [51.525, 0.8], [51.555, 0.87], [51.62, 0.95], [51.7, 0.955], [51.74, 0.93], [51.79, 1.0], [52.0, 1.7], [51.2, 1.7], [51.4, 1.0], [51.445, 0.9], [51.44, 0.76], [51.46, 0.71], [51.48, 0.62], [51.47, 0.52], [51.445, 0.44], [51.442, 0.38]];
