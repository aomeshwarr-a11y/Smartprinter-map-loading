import {useEffect, useRef} from 'react';
import L from 'leaflet';
import {SmartPrinterLocation} from '../data/locations';
import {OriginPoint, RouteSummary, TravelMode} from '../types/routing';
import {fetchOsrmRoute} from '../utils/osrmRouting';

export interface CameraTarget {
  center: {lat: number; lng: number};
  zoom: number;
  nonce: number;
}

interface LocatorMapProps {
  locations: SmartPrinterLocation[];
  selectedLocationId: string | null;
  hoveredLocationId: string | null;
  origin: OriginPoint | null;
  routeDestination: SmartPrinterLocation | null;
  travelMode: TravelMode;
  cameraTarget: CameraTarget | null;
  distancesById: Record<string, string>;
  onSelectLocation: (loc: SmartPrinterLocation) => void;
  onRequestDirections: (loc: SmartPrinterLocation) => void;
  onRouteStateChange: (state: {
    loading: boolean;
    error: string | null;
    summary: RouteSummary | null;
  }) => void;
}

function buildGoogleMapsExternalUrl(
  destination: SmartPrinterLocation,
  origin: OriginPoint | null,
  travelMode: TravelMode
): string {
  const modeMap: Record<TravelMode, string> = {
    DRIVING: 'driving',
    CYCLING: 'two-wheeler',
    WALKING: 'walking',
  };
  const params = new URLSearchParams({
    api: '1',
    destination: `${destination.lat},${destination.lng}`,
    travelmode: modeMap[travelMode],
  });
  if (origin) {
    params.set('origin', `${origin.lat},${origin.lng}`);
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

function createPinHtml(
  loc: SmartPrinterLocation,
  isSelected: boolean,
  isHovered: boolean
): string {
  const isKiosk = loc.type === 'kiosk';
  const bg = isSelected
    ? '#0f172a'
    : isKiosk
      ? '#d97706'
      : '#0369a1';
  const border = isSelected
    ? '#0f172a'
    : isKiosk
      ? '#b45309'
      : '#075985';
  const ring = isSelected
    ? 'box-shadow: 0 0 0 3px rgba(2,132,199,0.35), 0 6px 14px rgba(15,23,42,0.28); transform: scale(1.1);'
    : isHovered
      ? 'box-shadow: 0 6px 14px rgba(15,23,42,0.24); transform: scale(1.06);'
      : 'box-shadow: 0 3px 8px rgba(15,23,42,0.22);';

  const iconSvg = isKiosk
    ? `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/></svg>`
    : `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/></svg>`;

  const label = isKiosk ? 'Kiosk' : 'Shop';

  return `<div style="display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border-radius:8px;background:${bg};border:1px solid ${border};color:#ffffff;font-family:'DM Sans',system-ui,sans-serif;font-size:11px;font-weight:700;white-space:nowrap;cursor:pointer;transition:transform 140ms ease;${ring}">${iconSvg}<span>${label}</span></div>`;
}

function createPopupElement(
  loc: SmartPrinterLocation,
  distanceText: string | undefined,
  origin: OriginPoint | null,
  travelMode: TravelMode,
  onDirections: () => void
): HTMLElement {
  const root = document.createElement('div');
  root.className = 'min-w-[230px] max-w-[270px] text-slate-900';

  const kicker = document.createElement('div');
  kicker.className = 'text-[11px] font-medium text-slate-500 mb-0.5';
  kicker.textContent = `${
    loc.type === 'kiosk' ? '24/7 SmartKiosk' : 'SmartPrinter Shop'
  } · ${loc.code}`;
  root.appendChild(kicker);

  const title = document.createElement('h3');
  title.className = 'text-sm font-bold text-slate-900 leading-snug';
  title.textContent = loc.name;
  root.appendChild(title);

  const addr = document.createElement('p');
  addr.className = 'text-xs text-slate-600 mt-1 leading-relaxed';
  addr.textContent = loc.address;
  root.appendChild(addr);

  const meta = document.createElement('div');
  meta.className =
    'mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-600';
  const hoursSpan = document.createElement('span');
  hoursSpan.textContent = loc.hours;
  const priceSpan = document.createElement('span');
  priceSpan.className = 'font-mono-nums font-semibold text-slate-800';
  priceSpan.textContent = distanceText ?? loc.pricingFrom;
  meta.appendChild(hoursSpan);
  meta.appendChild(priceSpan);
  root.appendChild(meta);

  const actions = document.createElement('div');
  actions.className = 'mt-2.5 flex items-center gap-2';

  const dirBtn = document.createElement('button');
  dirBtn.type = 'button';
  dirBtn.className =
    'flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md bg-sky-700 text-white hover:bg-sky-800 transition-colors cursor-pointer';
  dirBtn.textContent = 'Directions';
  dirBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    onDirections();
  });
  actions.appendChild(dirBtn);

  const extLink = document.createElement('a');
  extLink.href = buildGoogleMapsExternalUrl(loc, origin, travelMode);
  extLink.target = '_blank';
  extLink.rel = 'noopener noreferrer';
  extLink.className =
    'inline-flex items-center justify-center px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors';
  extLink.textContent = 'Google Maps';
  actions.appendChild(extLink);

  root.appendChild(actions);
  return root;
}

export function LocatorMap({
  locations,
  selectedLocationId,
  hoveredLocationId,
  origin,
  routeDestination,
  travelMode,
  cameraTarget,
  distancesById,
  onSelectLocation,
  onRequestDirections,
  onRouteStateChange,
}: LocatorMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const originLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const markersByIdRef = useRef<Record<string, L.Marker>>({});
  const lastCameraNonceRef = useRef<number>(-1);
  const lastRouteKeyRef = useRef<string | null>(null);

  const onSelectRef = useRef(onSelectLocation);
  const onDirectionsRef = useRef(onRequestDirections);
  const onRouteStateRef = useRef(onRouteStateChange);

  useEffect(() => {
    onSelectRef.current = onSelectLocation;
    onDirectionsRef.current = onRequestDirections;
    onRouteStateRef.current = onRouteStateChange;
  });

  // 1. Initialize Leaflet map + OpenStreetMap tiles
  useEffect(() => {
    if (!containerRef.current) return;

    const map = L.map(containerRef.current, {
      center: [20.5937, 78.9629],
      zoom: 5,
      zoomControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    L.control.zoom({position: 'bottomright'}).addTo(map);

    const routeLayer = L.layerGroup().addTo(map);
    const markerLayer = L.layerGroup().addTo(map);
    const originLayer = L.layerGroup().addTo(map);

    mapRef.current = map;
    routeLayerRef.current = routeLayer;
    markerLayerRef.current = markerLayer;
    originLayerRef.current = originLayer;

    return () => {
      map.remove();
      mapRef.current = null;
      routeLayerRef.current = null;
      markerLayerRef.current = null;
      originLayerRef.current = null;
      markersByIdRef.current = {};
    };
  }, []);

  // 2. Sync camera target (city switch / focus pin)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !cameraTarget) return;
    if (lastCameraNonceRef.current === cameraTarget.nonce) return;
    lastCameraNonceRef.current = cameraTarget.nonce;

    map.flyTo([cameraTarget.center.lat, cameraTarget.center.lng], cameraTarget.zoom, {
      duration: 0.65,
    });
  }, [cameraTarget]);

  // 3. Render user origin marker
  useEffect(() => {
    const originLayer = originLayerRef.current;
    if (!originLayer) return;
    originLayer.clearLayers();

    if (!origin) return;

    const icon = L.divIcon({
      className: 'smartprinter-div-icon',
      html: `<div style="width:26px;height:26px;border-radius:9999px;background:rgba(2,132,199,0.22);border:1px solid rgba(2,132,199,0.45);display:flex;align-items:center;justify-content:center;"><div style="width:12px;height:12px;border-radius:9999px;background:#0369a1;border:2px solid #ffffff;box-shadow:0 2px 6px rgba(15,23,42,0.3);"></div></div>`,
      iconSize: [26, 26],
      iconAnchor: [13, 13],
    });

    L.marker([origin.lat, origin.lng], {
      icon,
      zIndexOffset: 1100,
    })
      .bindTooltip(`You: ${origin.label}`, {direction: 'top', offset: [0, -10]})
      .addTo(originLayer);
  }, [origin]);

  // 4. Render Shop & Kiosk markers + popups
  useEffect(() => {
    const markerLayer = markerLayerRef.current;
    if (!markerLayer) return;
    markerLayer.clearLayers();
    markersByIdRef.current = {};

    const sorted = [...locations].sort((a, b) => b.lat - a.lat);

    sorted.forEach((loc, idx) => {
      const isSelected = selectedLocationId === loc.id;
      const isHovered = hoveredLocationId === loc.id;
      const isRouted = routeDestination?.id === loc.id;

      let zIndexOffset = idx + 1;
      if (isHovered) zIndexOffset = 900;
      if (isSelected || isRouted) zIndexOffset = 1000;

      const icon = L.divIcon({
        className: 'smartprinter-div-icon',
        html: createPinHtml(loc, isSelected || isRouted, isHovered),
        iconSize: [74, 28],
        iconAnchor: [37, 14],
        popupAnchor: [0, -14],
      });

      const marker = L.marker([loc.lat, loc.lng], {
        icon,
        zIndexOffset,
      });

      const popupNode = createPopupElement(
        loc,
        distancesById[loc.id],
        origin,
        travelMode,
        () => onDirectionsRef.current(loc)
      );

      marker.bindPopup(popupNode, {closeButton: true});
      marker.on('click', () => {
        onSelectRef.current(loc);
      });

      marker.addTo(markerLayer);
      markersByIdRef.current[loc.id] = marker;
    });

    if (selectedLocationId && markersByIdRef.current[selectedLocationId]) {
      markersByIdRef.current[selectedLocationId].openPopup();
    }
  }, [
    locations,
    selectedLocationId,
    hoveredLocationId,
    routeDestination,
    distancesById,
    origin,
    travelMode,
  ]);

  // 5. Compute and draw free live OSRM route
  const originLat = origin?.lat ?? null;
  const originLng = origin?.lng ?? null;
  const destLat = routeDestination?.lat ?? null;
  const destLng = routeDestination?.lng ?? null;

  useEffect(() => {
    const map = mapRef.current;
    const routeLayer = routeLayerRef.current;
    if (!map || !routeLayer) return;

    if (
      originLat === null ||
      originLng === null ||
      destLat === null ||
      destLng === null
    ) {
      routeLayer.clearLayers();
      lastRouteKeyRef.current = null;
      onRouteStateRef.current({
        loading: false,
        error: null,
        summary: null,
      });
      return;
    }

    const requestKey = `${originLat.toFixed(5)},${originLng.toFixed(5)}->${destLat.toFixed(5)},${destLng.toFixed(5)}:${travelMode}`;
    if (lastRouteKeyRef.current === requestKey) {
      return;
    }

    const controller = new AbortController();
    routeLayer.clearLayers();
    onRouteStateRef.current({
      loading: true,
      error: null,
      summary: null,
    });

    fetchOsrmRoute(
      {lat: originLat, lng: originLng},
      {lat: destLat, lng: destLng},
      travelMode,
      controller.signal
    )
      .then((summary) => {
        if (controller.signal.aborted) return;
        lastRouteKeyRef.current = requestKey;
        routeLayer.clearLayers();

        if (summary.coordinates.length > 1) {
          // Outer contrast casing + inner cobalt path
          L.polyline(summary.coordinates, {
            color: '#ffffff',
            weight: 8,
            opacity: 0.9,
          }).addTo(routeLayer);

          const routeLine = L.polyline(summary.coordinates, {
            color: '#0369a1',
            weight: 5,
            opacity: 0.95,
          }).addTo(routeLayer);

          map.fitBounds(routeLine.getBounds(), {
            paddingTopLeft: [48, 56],
            paddingBottomRight: [48, 56],
            maxZoom: 16,
          });
        }

        onRouteStateRef.current({
          loading: false,
          error: null,
          summary,
        });
      })
      .catch((err: unknown) => {
        if ((err as Error).name === 'AbortError') return;
        lastRouteKeyRef.current = requestKey;
        onRouteStateRef.current({
          loading: false,
          error:
            err instanceof Error
              ? err.message
              : 'Unable to calculate live route.',
          summary: null,
        });
      });

    return () => {
      controller.abort();
    };
  }, [originLat, originLng, destLat, destLng, travelMode]);

  return (
    <div className="relative w-full h-full min-h-[420px] bg-slate-100">
      <div ref={containerRef} className="w-full h-full z-0" />

      {/* Map Legend */}
      <div className="absolute bottom-3 left-3 z-10 px-3 py-2 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg shadow-sm flex items-center gap-4 text-xs text-slate-700 pointer-events-auto">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 inline-block" />
          24/7 Kiosk
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="w-2.5 h-2.5 rounded-sm bg-sky-700 inline-block" />
          Print Shop
        </span>
        {origin && (
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-700 ring-2 ring-sky-200 inline-block" />
            You
          </span>
        )}
      </div>
    </div>
  );
}
