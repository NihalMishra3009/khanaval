import { Coordinates, Mess, MessWithDistance } from '../types/mess';

export const HARD_RADIUS_CAP_KM = 10;

export const DEMO_LOCATION = {
  areaLabel: 'Kalamboli, Navi Mumbai',
  coordinates: { lat: 19.0355, lng: 73.1025 },
};

export interface PresetArea {
  label: string;
  coordinates: Coordinates;
}

export const PRESET_AREAS: PresetArea[] = [
  { label: 'Kalamboli, Navi Mumbai', coordinates: { lat: 19.0355, lng: 73.1025 } },
  { label: 'Kamothe, Navi Mumbai', coordinates: { lat: 19.0196, lng: 73.0897 } },
  { label: 'Kharghar, Navi Mumbai', coordinates: { lat: 19.0473, lng: 73.0699 } },
  { label: 'New Panvel, Navi Mumbai', coordinates: { lat: 18.9936, lng: 73.1175 } },
];

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Exact Haversine distance between two coordinates in kilometers.
 */
export function calculateHaversineKm(a: Coordinates, b: Coordinates): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return EARTH_RADIUS_KM * c;
}

export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    const meters = Math.max(50, Math.round(distanceKm * 1000));
    return `${meters} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

/**
 * If the user's real GPS is outside the Kalamboli/Panvel cluster (> 15 km away),
 * dynamically shift the seeded messes relative to the user's coordinates so
 * the <= 10 km discovery experience works seamlessly anywhere during testing.
 */
export function adaptMessesToUserLocation(
  messes: Mess[],
  userCoords: Coordinates
): Mess[] {
  const distFromDemoCenter = calculateHaversineKm(
    userCoords,
    DEMO_LOCATION.coordinates
  );

  if (distFromDemoCenter <= 15) {
    return messes;
  }

  const latDelta = userCoords.lat - DEMO_LOCATION.coordinates.lat;
  const lngDelta = userCoords.lng - DEMO_LOCATION.coordinates.lng;

  return messes.map((mess) => ({
    ...mess,
    coordinates: {
      lat: Number((mess.coordinates.lat + latDelta).toFixed(6)),
      lng: Number((mess.coordinates.lng + lngDelta).toFixed(6)),
    },
  }));
}

export function filterMessesWithinRadius(
  messes: Mess[],
  userCoords: Coordinates,
  selectedRadiusKm: number
): MessWithDistance[] {
  const effectiveRadius = Math.min(Math.max(selectedRadiusKm, 1), HARD_RADIUS_CAP_KM);

  return messes
    .map((mess) => ({
      ...mess,
      distanceKm: calculateHaversineKm(userCoords, mess.coordinates),
    }))
    .filter((mess) => mess.distanceKm <= effectiveRadius && mess.distanceKm <= HARD_RADIUS_CAP_KM);
}

/**
 * Resolves a human-friendly area label from coordinates using preset proximity.
 * Never exposes raw lat/lng coordinates to the UI.
 */
export function resolveAreaLabel(coords: Coordinates): string {
  let closest: PresetArea | null = null;
  let minKm = Infinity;

  for (const area of PRESET_AREAS) {
    const d = calculateHaversineKm(coords, area.coordinates);
    if (d < minKm) {
      minKm = d;
      closest = area;
    }
  }

  if (closest && minKm <= 8) {
    return closest.label;
  }

  return 'Your Neighborhood';
}

export function requestBrowserLocation(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      reject(new Error('Geolocation is not supported by your browser.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          reject(new Error('Location permission was denied. You can search an area or use the demo location below.'));
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          reject(new Error('Location signal is currently unavailable. Please choose an area manually.'));
        } else if (error.code === error.TIMEOUT) {
          reject(new Error('Location request timed out. Try again or pick a demo area.'));
        } else {
          reject(new Error('Unable to detect your location.'));
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 9000,
        maximumAge: 60000,
      }
    );
  });
}
