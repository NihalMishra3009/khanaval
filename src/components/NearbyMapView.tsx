import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ArrowRight, Star } from 'lucide-react';
import { formatDistance } from '../services/location';
import {
  getGoogleMapsError,
  hasGoogleMapsApiKey,
  loadGoogleMapsApi,
} from '../services/maps';
import { Coordinates, MessWithDistance } from '../types/mess';

maplibregl.setWorkerUrl(workerUrl);

const SATELLITE_HYBRID_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    'esri-satellite': {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      attribution: '© Esri, Maxar',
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
    {
      id: 'satellite-base',
      type: 'raster',
      source: 'esri-satellite',
    },
    {
      id: 'hybrid-labels',
      type: 'raster',
      source: 'carto-labels',
      paint: { 'raster-opacity': 0.92 },
    },
  ],
};

interface NearbyMapViewProps {
  messes: MessWithDistance[];
  userCoords: Coordinates;
  radiusKm: number;
  areaLabel: string;
  onSelectMess: (messId: string) => void;
}

export const NearbyMapView: React.FC<NearbyMapViewProps> = ({
  messes,
  userCoords,
  radiusKm,
  areaLabel,
  onSelectMess,
}) => {
  const [activeMessId, setActiveMessId] = useState<string | null>(
    messes[0]?.id ?? null
  );
  const [isVisible, setIsVisible] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [mapsError, setMapsError] = useState<string | null>(null);
  const [engineLabel, setEngineLabel] = useState<'google-hybrid' | 'satellite'>(
    'satellite'
  );

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const maplibreRef = useRef<maplibregl.Map | null>(null);
  const googleMapRef = useRef<{ panTo: (c: Coordinates) => void } | null>(null);
  const markerElsRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const googleMarkersRef = useRef<
    Map<
      string,
      {
        setLabel: (lbl: Record<string, string>) => void;
        setZIndex: (z: number) => void;
        setIcon: (icon: Record<string, unknown>) => void;
      }
    >
  >(new Map());

  const activeMess = useMemo(
    () => messes.find((m) => m.id === activeMessId) ?? messes[0] ?? null,
    [messes, activeMessId]
  );

  // IntersectionObserver: defer map initialization until visible in viewport
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Initialize map & markers once per (isVisible, userCoords, radiusKm, messes)
  useEffect(() => {
    if (!isVisible) return;
    const container = mapContainerRef.current;
    if (!container) return;

    let cancelled = false;
    setMapReady(false);
    setMapsError(null);
    const createdMarkers: maplibregl.Marker[] = [];
    markerElsRef.current.clear();
    googleMarkersRef.current.clear();

    const initSatelliteFallback = () => {
      if (cancelled || !container) return;
      setEngineLabel('satellite');

      if (maplibreRef.current) {
        maplibreRef.current.remove();
        maplibreRef.current = null;
      }

      const zoomForRadius =
        radiusKm <= 1 ? 14.5 : radiusKm <= 3 ? 13.4 : radiusKm <= 5 ? 12.6 : 11.7;

      const map = new maplibregl.Map({
        container,
        style: SATELLITE_HYBRID_STYLE,
        center: [userCoords.lng, userCoords.lat],
        zoom: zoomForRadius,
        pitch: 42,
        bearing: -12,
        attributionControl: false,
      });

      map.addControl(new maplibregl.NavigationControl(), 'top-right');
      map.addControl(
        new maplibregl.AttributionControl({ compact: true }),
        'bottom-right'
      );

      map.on('load', () => {
        if (!cancelled) setMapReady(true);
      });
      setTimeout(() => {
        if (!cancelled) setMapReady(true);
      }, 900);

      // User position marker
      const userEl = document.createElement('div');
      userEl.style.width = '16px';
      userEl.style.height = '16px';
      userEl.style.borderRadius = '9999px';
      userEl.style.background = '#5C7363';
      userEl.style.border = '3px solid #FFFFFF';
      userEl.style.boxShadow = '0 0 0 6px rgba(92,115,99,0.35)';

      createdMarkers.push(
        new maplibregl.Marker({ element: userEl })
          .setLngLat([userCoords.lng, userCoords.lat])
          .addTo(map)
      );

      // Lightweight DOM price-pill markers (never re-created on click)
      const initialSelectedId = activeMess?.id ?? messes[0]?.id ?? null;
      messes.forEach((mess) => {
        const isSelected = mess.id === initialSelectedId;
        const el = document.createElement('button');
        el.type = 'button';
        el.style.borderRadius = '9999px';
        el.style.padding = '4px 10px';
        el.style.fontSize = '11px';
        el.style.fontWeight = '700';
        el.style.cursor = 'pointer';
        el.style.pointerEvents = 'auto';
        el.style.background = isSelected ? '#C85A32' : '#FFFFFF';
        el.style.color = isSelected ? '#FFFFFF' : '#1F1C19';
        el.style.transform = isSelected ? 'scale(1.14)' : 'scale(1)';
        el.style.zIndex = isSelected ? '10' : '1';
        el.style.transition = 'transform 160ms ease, background-color 160ms ease, color 160ms ease';
        el.style.boxShadow = '0 4px 14px rgba(0,0,0,0.35)';
        el.style.border = '1.5px solid #FFFFFF';
        el.textContent = `₹${mess.pricePerMeal}`;

        el.addEventListener('click', (e) => {
          e.stopPropagation();
          setActiveMessId(mess.id);
        });

        markerElsRef.current.set(mess.id, el);
        createdMarkers.push(
          new maplibregl.Marker({ element: el })
            .setLngLat([mess.coordinates.lng, mess.coordinates.lat])
            .addTo(map)
        );
      });

      maplibreRef.current = map;
    };

    const init = async () => {
      if (hasGoogleMapsApiKey()) {
        const loaded = await loadGoogleMapsApi();
        if (cancelled) return;
        const gmaps = window.google?.maps as
          | {
              Map: new (
                el: HTMLElement,
                opts: Record<string, unknown>
              ) => { panTo: (c: Coordinates) => void };
              Marker?: new (opts: Record<string, unknown>) => {
                addListener: (evt: string, cb: () => void) => void;
                setLabel: (lbl: Record<string, string>) => void;
                setZIndex: (z: number) => void;
                setIcon: (icon: Record<string, unknown>) => void;
              };
            }
          | undefined;

        if (loaded && gmaps && gmaps.Marker) {
          setEngineLabel('google-hybrid');
          const zoomForRadius =
            radiusKm <= 1 ? 15 : radiusKm <= 3 ? 14 : radiusKm <= 5 ? 13 : 12;

          const gMap = new gmaps.Map(container, {
            center: userCoords,
            zoom: zoomForRadius,
            tilt: 45,
            heading: 20,
            mapTypeId: 'hybrid',
            disableDefaultUI: false,
          });
          googleMapRef.current = gMap;

          new gmaps.Marker({
            position: userCoords,
            map: gMap,
            title: areaLabel || 'Your location',
          });

          messes.forEach((mess) => {
            const marker = new gmaps.Marker!({
              position: mess.coordinates,
              map: gMap,
              title: `${mess.name} (₹${mess.pricePerMeal})`,
              icon: {
                path: 'M -22,-12 L 22,-12 A 12,12 0 0 1 22,12 L -22,12 A 12,12 0 0 1 -22,-12 Z',
                fillColor: '#FFFFFF',
                fillOpacity: 1,
                strokeColor: '#1F1C19',
                strokeWeight: 1,
                scale: 1,
              },
              label: {
                text: `₹${mess.pricePerMeal}`,
                color: '#1F1C19',
                fontSize: '11px',
                fontWeight: 'bold',
              },
            });
            marker.addListener('click', () => {
              setActiveMessId(mess.id);
            });
            googleMarkersRef.current.set(mess.id, marker);
          });
          setMapReady(true);
          return;
        }

        const errMsg = getGoogleMapsError();
        if (errMsg) setMapsError(errMsg);
      }

      initSatelliteFallback();
    };

    init();

    return () => {
      cancelled = true;
      createdMarkers.forEach((m) => m.remove());
      markerElsRef.current.clear();
      googleMapRef.current = null;
      if (maplibreRef.current) {
        maplibreRef.current.remove();
        maplibreRef.current = null;
      }
    };
  }, [isVisible, userCoords.lat, userCoords.lng, radiusKm, messes, areaLabel]);

  // Optimistic zero-delay marker highlight + panTo on activeMessId change
  useEffect(() => {
    const selectedId = activeMess?.id ?? null;
    markerElsRef.current.forEach((el, id) => {
      const isSelected = id === selectedId;
      el.style.background = isSelected ? '#C85A32' : '#FFFFFF';
      el.style.color = isSelected ? '#FFFFFF' : '#1F1C19';
      el.style.transform = isSelected ? 'scale(1.14)' : 'scale(1)';
      el.style.zIndex = isSelected ? '10' : '1';
    });

    googleMarkersRef.current.forEach((marker, id) => {
      const isSelected = id === selectedId;
      const mess = messes.find((m) => m.id === id);
      if (!mess) return;
      marker.setIcon({
        path: 'M -22,-12 L 22,-12 A 12,12 0 0 1 22,12 L -22,12 A 12,12 0 0 1 -22,-12 Z',
        fillColor: isSelected ? '#C85A32' : '#FFFFFF',
        fillOpacity: 1,
        strokeColor: '#FFFFFF',
        strokeWeight: 1.5,
        scale: isSelected ? 1.12 : 1,
      });
      marker.setLabel({
        text: `₹${mess.pricePerMeal}`,
        color: isSelected ? '#FFFFFF' : '#1F1C19',
        fontSize: '11px',
        fontWeight: 'bold',
      });
      marker.setZIndex(isSelected ? 10 : 1);
    });

    if (activeMess) {
      if (maplibreRef.current) {
        maplibreRef.current.panTo(
          [activeMess.coordinates.lng, activeMess.coordinates.lat],
          { duration: 350 }
        );
      } else if (googleMapRef.current) {
        googleMapRef.current.panTo(activeMess.coordinates);
      }
    }
  }, [activeMess, messes]);

  return (
    <div
      ref={wrapperRef}
      className="relative min-h-[260px] h-[380px] sm:h-[480px] lg:h-[560px] xl:h-[620px] w-full overflow-hidden rounded-[22px] border border-white/80 shadow-glass bg-[#EFE7DA]"
    >
      {/* Glass Skeleton Shimmer */}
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

      {/* Top Left Legend Pill (no overlap) */}
      <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 items-start">
        <div className="glass-surface rounded-full px-3 py-1.5 flex items-center gap-2 text-xs font-medium text-[#1F1C19]">
          <span className="h-2.5 w-2.5 rounded-full bg-[#5C7363] ring-4 ring-[#5C7363]/20" />
          <span>
            {areaLabel || 'Kalamboli, Navi Mumbai'} • <strong>≤ {radiusKm} km</strong>
          </span>
          <span className="hidden sm:inline-block rounded-full bg-[#F5EFE6] px-2 py-0.5 text-[10px] font-semibold text-[#C85A32]">
            {engineLabel === 'google-hybrid' ? 'Satellite Hybrid' : 'Satellite View'}
          </span>
        </div>
        {mapsError && (
          <div className="rounded-full bg-[#F9ECE7]/95 border border-[#C85A32]/25 px-3 py-1 text-[11px] font-medium text-[#C85A32]">
            {mapsError}
          </div>
        )}
      </div>

      {/* Compact Glass Bottom Preview Card */}
      {activeMess ? (
        <div className="absolute bottom-3 left-3 right-3 z-20 mx-auto max-w-md glass-surface-strong rounded-[20px] p-3 flex items-center gap-3">
          <img
            src={activeMess.photos[0]}
            alt={activeMess.name}
            className="h-14 w-14 rounded-xl object-cover shrink-0 bg-[#F5EFE6]"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h4 className="font-display text-sm sm:text-base font-bold text-[#1F1C19] truncate">
                {activeMess.name}
              </h4>
              <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#1F1C19] shrink-0">
                <Star className="h-3 w-3 fill-[#C85A32] text-[#C85A32]" />
                {activeMess.rating.toFixed(1)}
              </span>
            </div>
            <p className="text-[11px] text-[#6B635B] truncate">
              {activeMess.area} • {formatDistance(activeMess.distanceKm)}
            </p>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-xs font-bold text-[#1F1C19]">
                ₹{activeMess.pricePerMeal}{' '}
                <span className="font-normal text-[#6B635B]">/ meal</span>
              </span>
              <button
                type="button"
                onClick={() => onSelectMess(activeMess.id)}
                className="inline-flex items-center gap-1 rounded-full bg-[#C85A32] hover:bg-[#B04B27] px-3 py-1 text-[11px] font-semibold text-white"
              >
                <span>View menu</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="absolute bottom-3 left-3 right-3 z-20 mx-auto max-w-sm glass-surface-strong rounded-full px-4 py-2 text-center text-xs text-[#6B635B]">
          No messes found within {radiusKm} km. Try expanding up to 10 km.
        </div>
      )}
    </div>
  );
};

export default NearbyMapView;
