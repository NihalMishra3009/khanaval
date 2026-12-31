import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  Bike,
  Car,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Footprints,
  Navigation,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_LOCATION } from '../services/location';
import {
  buildGoogleMapsExternalUrl,
  computeDirections,
  getGoogleMapsError,
  hasGoogleMapsApiKey,
} from '../services/maps';
import { RouteResult, TravelMode } from '../types/mess';
import { CurvedTabs } from './CurvedTabs';

maplibregl.setWorkerUrl(workerUrl);

const SATELLITE_ROUTE_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    'esri-satellite': {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
    },
    'carto-labels': {
      type: 'raster',
      tiles: [
        'https://basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}@2x.png',
      ],
      tileSize: 256,
    },
  },
  layers: [
    { id: 'sat', type: 'raster', source: 'esri-satellite' },
    { id: 'lbl', type: 'raster', source: 'carto-labels' },
  ],
};

export const DirectionsModal: React.FC = () => {
  const { directionsMess, location, closeDirections } = useApp();
  const [travelMode, setTravelMode] = useState<TravelMode>('car');
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [stepsOpen, setStepsOpen] = useState(false);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const fallbackMapRef = useRef<maplibregl.Map | null>(null);

  const origin = location.coordinates ?? DEMO_LOCATION.coordinates;

  useEffect(() => {
    if (!directionsMess) return;
    let cancelled = false;
    setLoading(true);
    setMapReady(false);

    computeDirections(
      origin,
      directionsMess.coordinates,
      travelMode,
      directionsMess.name,
      directionsMess.id
    ).then(({ route: computed, googleDirections }) => {
      if (cancelled) return;
      setRoute(computed);
      setLoading(false);

      const container = mapContainerRef.current;
      if (!container) return;

      if (fallbackMapRef.current) {
        fallbackMapRef.current.remove();
        fallbackMapRef.current = null;
      }

      if (
        !computed.isFallback &&
        googleDirections &&
        window.google?.maps
      ) {
        const gmaps = window.google.maps;
        const map = new gmaps.Map(container, {
          center: origin,
          zoom: 14,
          mapTypeId: 'hybrid',
          tilt: 45,
          disableDefaultUI: true,
          zoomControl: true,
        });
        const renderer = new gmaps.DirectionsRenderer({
          suppressMarkers: false,
          polylineOptions: {
            strokeColor: '#C85A32',
            strokeWeight: 5,
          },
        });
        renderer.setMap(map);
        renderer.setDirections(googleDirections);
        setMapReady(true);
        return;
      }

      // Satellite MapLibre live route polyline fallback
      const midLng = (origin.lng + directionsMess.coordinates.lng) / 2;
      const midLat = (origin.lat + directionsMess.coordinates.lat) / 2;

      const map = new maplibregl.Map({
        container,
        style: SATELLITE_ROUTE_STYLE,
        center: [midLng, midLat],
        zoom: 13.2,
        pitch: 40,
        attributionControl: false,
      });

      map.on('load', () => {
        if (cancelled) return;
        map.addSource('route-line', {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'LineString',
              coordinates: [
                [origin.lng, origin.lat],
                [
                  (origin.lng + directionsMess.coordinates.lng) / 2,
                  origin.lat + (directionsMess.coordinates.lat - origin.lat) * 0.65,
                ],
                [
                  directionsMess.coordinates.lng,
                  directionsMess.coordinates.lat,
                ],
              ],
            },
          },
        });

        map.addLayer({
          id: 'route-line-layer',
          type: 'line',
          source: 'route-line',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#C85A32',
            'line-width': 5,
          },
        });

        const bounds = new maplibregl.LngLatBounds(
          [origin.lng, origin.lat],
          [origin.lng, origin.lat]
        );
        bounds.extend([
          directionsMess.coordinates.lng,
          directionsMess.coordinates.lat,
        ]);
        map.fitBounds(bounds, { padding: 48, maxZoom: 15 });
        setMapReady(true);
      });

      setTimeout(() => {
        if (!cancelled) setMapReady(true);
      }, 900);

      // Origin & destination markers
      const originEl = document.createElement('div');
      originEl.style.width = '14px';
      originEl.style.height = '14px';
      originEl.style.borderRadius = '9999px';
      originEl.style.background = '#5C7363';
      originEl.style.border = '2.5px solid #FFFFFF';

      const destEl = document.createElement('div');
      destEl.style.width = '16px';
      destEl.style.height = '16px';
      destEl.style.borderRadius = '9999px';
      destEl.style.background = '#C85A32';
      destEl.style.border = '2.5px solid #FFFFFF';

      new maplibregl.Marker({ element: originEl })
        .setLngLat([origin.lng, origin.lat])
        .addTo(map);
      new maplibregl.Marker({ element: destEl })
        .setLngLat([
          directionsMess.coordinates.lng,
          directionsMess.coordinates.lat,
        ])
        .addTo(map);

      fallbackMapRef.current = map;
    });

    return () => {
      cancelled = true;
      if (fallbackMapRef.current) {
        fallbackMapRef.current.remove();
        fallbackMapRef.current = null;
      }
    };
  }, [directionsMess, origin.lat, origin.lng, travelMode]);

  if (!directionsMess) return null;

  const externalUrl = buildGoogleMapsExternalUrl(
    origin,
    directionsMess.coordinates,
    travelMode
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Directions to ${directionsMess.name}`}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1F1C19]/45 backdrop-blur-sm p-0 sm:p-4"
      onClick={closeDirections}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-xl glass-surface-strong rounded-t-[26px] sm:rounded-[26px] p-4 sm:p-6 max-h-[92vh] overflow-y-auto shadow-glass-lg"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#C85A32]">
              <Navigation className="h-3.5 w-3.5" />
              Live Route Preview
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1F1C19] mt-0.5">
              {directionsMess.name}
            </h2>
            <p className="text-xs text-[#6B635B] mt-0.5">
              {directionsMess.address}
            </p>
          </div>
          <button
            type="button"
            onClick={closeDirections}
            aria-label="Close directions"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/80 hover:bg-white text-[#1F1C19] border border-[#1F1C19]/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3 Curved Travel Mode Tabs */}
        <div className="mt-3.5">
          <CurvedTabs<TravelMode>
            fullWidth
            size="sm"
            value={travelMode}
            onChange={setTravelMode}
            options={[
              {
                value: 'car',
                label: 'Car',
                icon: <Car className="h-3.5 w-3.5" />,
              },
              {
                value: 'bike',
                label: 'Bike',
                icon: <Bike className="h-3.5 w-3.5" />,
              },
              {
                value: 'walking',
                label: 'Walking',
                icon: <Footprints className="h-3.5 w-3.5" />,
              },
            ]}
          />
        </div>

        {/* Live Route Summary Pill */}
        <div className="mt-3.5 rounded-full bg-white/85 border border-white px-4 py-2 flex flex-wrap items-center justify-between gap-2 shadow-sm">
          {loading || !route ? (
            <div className="flex items-center gap-2 text-xs text-[#6B635B]">
              <span className="h-3 w-3 rounded-full border-2 border-[#C85A32] border-t-transparent animate-spin" />
              Calculating best route...
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF0EC] px-2.5 py-0.5 text-xs font-bold text-[#5C7363]">
                  <Clock className="h-3.5 w-3.5" />
                  {route.durationMins} min
                </span>
                <span className="text-sm font-semibold text-[#1F1C19]">
                  {route.distanceText}
                </span>
              </div>
              <span className="text-xs text-[#6B635B]">
                Arrive around{' '}
                <strong className="text-[#1F1C19]">
                  {route.arrivalTimeText}
                </strong>
              </span>
            </>
          )}
        </div>

        {/* Satellite Map Route Container (reserved min-h-[260px]) */}
        <div className="mt-3.5 relative min-h-[260px] h-[260px] w-full overflow-hidden rounded-[20px] border border-white/80 bg-[#EFE7DA]">
          {!mapReady && (
            <div
              aria-hidden="true"
              className="absolute inset-0 z-10 animate-pulse bg-gradient-to-br from-[#EFE7DA] via-[#FAF6F0] to-[#E5DBCC]"
            />
          )}
          <div
            ref={mapContainerRef}
            className={`h-full w-full transition-opacity duration-500 ${
              mapReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>

        {/* Only show error notice on real Google Maps script/auth failure */}
        {route?.isFallback && hasGoogleMapsApiKey() && getGoogleMapsError() && (
          <p className="mt-2 rounded-xl bg-[#F9ECE7] border border-[#C85A32]/20 px-3 py-1.5 text-[11px] font-medium text-[#C85A32]">
            {getGoogleMapsError()}
          </p>
        )}

        {/* Collapsible Turn-by-Turn Steps */}
        {route && route.steps.length > 0 && (
          <div className="mt-3.5 rounded-2xl bg-white/75 border border-white overflow-hidden">
            <button
              type="button"
              onClick={() => setStepsOpen((prev) => !prev)}
              className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-[#1F1C19]"
            >
              <span>Turn-by-turn steps ({route.steps.length})</span>
              {stepsOpen ? (
                <ChevronUp className="h-4 w-4 text-[#6B635B]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#6B635B]" />
              )}
            </button>

            {stepsOpen && (
              <ol className="px-4 pb-3 space-y-2 border-t border-[#1F1C19]/5 pt-2.5">
                {route.steps.map((step, i) => (
                  <li
                    key={i}
                    className="flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="flex items-start gap-2 text-[#1F1C19]">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F5EFE6] text-[10px] font-bold text-[#C85A32]">
                        {i + 1}
                      </span>
                      <span>{step.instruction}</span>
                    </div>
                    <span className="shrink-0 text-[11px] text-[#6B635B]">
                      {step.distanceText}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        {/* Primary CTA: Open in Google Maps */}
        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#C85A32] hover:bg-[#B04B27] text-white px-6 py-3 text-sm font-semibold shadow-sm transition-all"
        >
          <span>Open in Google Maps</span>
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>
    </div>
  );
};
