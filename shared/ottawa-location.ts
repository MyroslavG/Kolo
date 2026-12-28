import ottawaBoundary from "./ottawa-boundary.json";

// Use the municipal polygon here: downtown Hull is closer to the Ottawa
// centre than to the Gatineau centre, and Kanata is well beyond both.
export function isInOttawa({ latitude, longitude }: { latitude: number; longitude: number }) {
  const [west, south, east, north] = ottawaBoundary.bbox;
  if (longitude < west || longitude > east || latitude < south || latitude > north) return false;
  let inside = false;
  const ring = ottawaBoundary.ring;
  for (let i = 1; i < ring.length; i++) {
    const [x1, y1] = ring[i - 1];
    const [x2, y2] = ring[i];
    if ((y1 > latitude) !== (y2 > latitude) &&
        longitude < x1 + (latitude - y1) * (x2 - x1) / (y2 - y1)) inside = !inside;
  }
  return inside;
}
