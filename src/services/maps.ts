import { Coordinates, RouteResult, RouteStep, TravelMode } from '../types/mess';
import { calculateHaversineKm } from './location';

interface GoogleMapsGlobal {
  maps?: {
    DirectionsService: new () => {
      route: (
        request: Record<string, unknown>,
        callback: (result: GoogleDirectionsResponse | null, status: string) => void
      ) => void;
    };
    DirectionsRenderer: new (opts?: Record<string, unknown>) => {
      setMap: (map: unknown) => void;
      setDirections: (result: GoogleDirectionsResponse) => void;
    };
    Map: new (el: HTMLElement, opts: Record<string, unknown>) => unknown;
    TravelMode: {
      DRIVING: string;
      TWO_WHEELER: string;
      WALKING: string;
    };
  };
}

interface GoogleDirectionsResponse {
  routes: Array<{
    legs: Array<{
      distance?: { value: number; text: string };
      duration?: { value: number; text: string };
      steps?: Array<{
        instructions?: string;
        distance?: { text: string };
        duration?: { text: string };
      }>;
    }>;
  }>;
}

declare global {
  interface Window {
    google?: GoogleMapsGlobal;
    gm_authFailure?: () => void;
  }
}

let mapsScriptPromise: Promise<boolean> | null = null;
let mapsLoadError: string | null = null;

export function getGoogleMapsError(): string | null {
  return mapsLoadError;
}

const directionsCache = new Map<
  string,
  {
    origin: Coordinates;
    result: { route: RouteResult; googleDirections?: GoogleDirectionsResponse };
  }
>();

export function hasGoogleMapsApiKey(): boolean {
  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  return typeof key === 'string' && key.trim().length > 0;
}

export function loadGoogleMapsApi(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (mapsLoadError) return Promise.resolve(false);
  if (window.google?.maps) return Promise.resolve(true);

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return Promise.resolve(false);
  }

  if (mapsScriptPromise) return mapsScriptPromise;

  mapsScriptPromise = new Promise((resolve) => {
    window.gm_authFailure = () => {
      mapsLoadError = 'Google Maps authentication failed — using Satellite fallback.';
      resolve(false);
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-nearbite-gmaps="true"]'
    );
    if (existing) {
      existing.addEventListener('load', () =>
        resolve(Boolean(window.google?.maps) && !mapsLoadError)
      );
      existing.addEventListener('error', () => {
        mapsLoadError = 'Google Maps script failed to load — using Satellite fallback.';
        resolve(false);
      });
      return;
    }

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey.trim()
    )}`;
    script.async = true;
    script.defer = true;
    script.dataset.nearbiteGmaps = 'true';
    script.onload = () => {
      window.setTimeout(() => {
        resolve(Boolean(window.google?.maps) && !mapsLoadError);
      }, 60);
    };
    script.onerror = () => {
      mapsLoadError = 'Google Maps script failed to load — using Satellite fallback.';
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return mapsScriptPromise;
}

function formatArrivalTime(durationMins: number): string {
  const arrival = new Date(Date.now() + durationMins * 60_000);
  return arrival.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function stripHtml(raw: string): string {
  return raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

const FALLBACK_SPEEDS_KMH: Record<TravelMode, number> = {
  car: 35,
  bike: 28,
  walking: 4.8,
};

export function buildFallbackRoute(
  origin: Coordinates,
  destination: Coordinates,
  mode: TravelMode,
  destinationName: string,
  reason?: string
): RouteResult {
  const straightKm = calculateHaversineKm(origin, destination);
  // Road winding factor ~1.28x for urban streets
  const routeKm = Math.max(0.2, straightKm * 1.28);
  const speed = FALLBACK_SPEEDS_KMH[mode];
  const durationMins = Math.max(2, Math.round((routeKm / speed) * 60));

  const distanceText =
    routeKm < 1 ? `${Math.round(routeKm * 1000)} m` : `${routeKm.toFixed(1)} km`;

  const modeVerb =
    mode === 'walking' ? 'Walk' : mode === 'bike' ? 'Ride' : 'Drive';

  const steps: RouteStep[] = [
    {
      instruction: `${modeVerb} northeast toward the main sector connector road`,
      distanceText: `${Math.max(120, Math.round(routeKm * 280))} m`,
      durationText: `${Math.max(1, Math.round(durationMins * 0.25))} min`,
    },
    {
      instruction: `Continue straight past the local market chowk for ${Math.max(
        0.2,
        Number((routeKm * 0.5).toFixed(1))
      )} km`,
      distanceText: `${(routeKm * 0.5).toFixed(1)} km`,
      durationText: `${Math.max(1, Math.round(durationMins * 0.5))} min`,
    },
    {
      instruction: `Turn onto the lane for ${destinationName} — destination on your left`,
      distanceText: `${Math.max(80, Math.round(routeKm * 220))} m`,
      durationText: `${Math.max(1, Math.round(durationMins * 0.25))} min`,
    },
  ];

  return {
    mode,
    distanceKm: routeKm,
    distanceText,
    durationMins,
    arrivalTimeText: formatArrivalTime(durationMins),
    steps,
    isFallback: true,
    fallbackReason: reason,
  };
}

export async function computeDirections(
  origin: Coordinates,
  destination: Coordinates,
  mode: TravelMode,
  destinationName: string,
  messId?: string
): Promise<{
  route: RouteResult;
  googleDirections?: GoogleDirectionsResponse;
}> {
  const cacheKey = `${messId || destinationName}:${mode}`;
  const cached = directionsCache.get(cacheKey);
  if (cached && calculateHaversineKm(cached.origin, origin) < 0.025) {
    return cached.result;
  }

  const loaded = await loadGoogleMapsApi();
  const gmaps = window.google?.maps;

  if (!loaded || !gmaps) {
    return {
      route: buildFallbackRoute(
        origin,
        destination,
        mode,
        destinationName,
        hasGoogleMapsApiKey()
          ? 'Google Maps API failed to load — showing offline route preview.'
          : 'Add VITE_GOOGLE_MAPS_API_KEY in .env for live Google Maps turn-by-turn routing.'
      ),
    };
  }

  const service = new gmaps.DirectionsService();

  const requestMode = (targetMode: TravelMode): Promise<GoogleDirectionsResponse> =>
    new Promise((resolve, reject) => {
      const gmMode =
        targetMode === 'walking'
          ? gmaps.TravelMode.WALKING
          : targetMode === 'bike'
          ? gmaps.TravelMode.TWO_WHEELER || gmaps.TravelMode.DRIVING
          : gmaps.TravelMode.DRIVING;

      service.route(
        {
          origin,
          destination,
          travelMode: gmMode,
        },
        (result, status) => {
          if (status === 'OK' && result && result.routes.length > 0) {
            resolve(result);
          } else {
            reject(new Error(status));
          }
        }
      );
    });

  try {
    let response: GoogleDirectionsResponse;
    try {
      response = await requestMode(mode);
    } catch {
      // Graceful fallback for TWO_WHEELER if unsupported in region
      if (mode === 'bike') {
        response = await requestMode('car');
      } else {
        throw new Error('Directions unavailable');
      }
    }

    const leg = response.routes[0]?.legs[0];
    if (!leg) {
      throw new Error('No route leg');
    }

    const distanceKm = (leg.distance?.value ?? 1000) / 1000;
    const durationMins = Math.max(1, Math.round((leg.duration?.value ?? 300) / 60));

    const steps: RouteStep[] = (leg.steps ?? []).map((s) => ({
      instruction: stripHtml(s.instructions ?? 'Continue straight'),
      distanceText: s.distance?.text ?? '',
      durationText: s.duration?.text ?? '',
    }));

    const out = {
      route: {
        mode,
        distanceKm,
        distanceText: leg.distance?.text ?? `${distanceKm.toFixed(1)} km`,
        durationMins,
        arrivalTimeText: formatArrivalTime(durationMins),
        steps,
        isFallback: false,
      },
      googleDirections: response,
    };
    directionsCache.set(cacheKey, { origin, result: out });
    return out;
  } catch {
    return {
      route: buildFallbackRoute(
        origin,
        destination,
        mode,
        destinationName,
        'Live Google Directions unavailable for this route — showing estimated preview.'
      ),
    };
  }
}

export function buildGoogleMapsExternalUrl(
  origin: Coordinates | null,
  destination: Coordinates,
  mode: TravelMode
): string {
  const travelmode =
    mode === 'walking' ? 'walking' : mode === 'bike' ? 'two-wheeler' : 'driving';

  const params = new URLSearchParams({
    api: '1',
    destination: `${destination.lat},${destination.lng}`,
    travelmode,
  });

  if (origin) {
    params.set('origin', `${origin.lat},${origin.lng}`);
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function buildWhatsAppUrl(
  whatsappNumber: string,
  messName: string,
  mealSlot: string,
  menuSummary?: string
): string {
  const digits = whatsappNumber.replace(/\D/g, '');
  const summaryPart = menuSummary ? ` (${menuSummary})` : '';
  const message = `Hi ${messName}! I found you on Khanaval. Is today's ${mealSlot}${summaryPart} available?`;
  const encoded = encodeURIComponent(message);

  const isMobile =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  if (isMobile) {
    return `https://wa.me/${digits}?text=${encoded}`;
  }
  return `https://web.whatsapp.com/send?phone=${digits}&text=${encoded}`;
}

export async function recordWhatsAppSession(payload: {
  messId: string;
  messName: string;
  phone: string;
  mealSlot: string;
  message: string;
}): Promise<void> {
  try {
    await fetch('/api/v1/whatsapp/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Non-blocking n8n webhook/session log
  }
}
