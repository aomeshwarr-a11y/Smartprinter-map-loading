import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Clock,
  Crosshair,
  MapPin,
  Navigation,
  Printer,
  Store,
} from 'lucide-react';
import {
  calculateDistanceKm,
  CITY_PRESETS,
  formatDistanceKm,
  LocationType,
  SMARTPRINTER_LOCATIONS,
  SmartPrinterLocation,
} from './data/locations';
import {DirectionsDrawer} from './components/DirectionsDrawer';
import {CameraTarget, LocatorMap} from './components/LocatorMap';
import {PlaceSearchInput} from './components/PlaceSearchInput';
import {OriginPoint, RouteSummary, TravelMode} from './types/routing';

type TypeFilter = 'all' | LocationType;

const PRINT_RATES = [
  {
    service: 'B&W Laser Print (A4, 75 GSM)',
    kioskRate: '₹2.00 / page',
    shopRate: '₹1.50 / page',
    turnaround: 'Instant',
  },
  {
    service: 'Color Laser Print (A4, 100 GSM)',
    kioskRate: '₹8.00 / page',
    shopRate: '₹6.00 / page',
    turnaround: 'Instant',
  },
  {
    service: 'Spiral / Comb Binding (up to 120 pages)',
    kioskRate: 'Shops only',
    shopRate: '₹35.00 / book',
    turnaround: '5 mins',
  },
  {
    service: 'A3 Color Poster / CAD Blueprint',
    kioskRate: 'Shops only',
    shopRate: '₹25.00 / sheet',
    turnaround: '5 mins',
  },
  {
    service: 'Thermal Lamination (A4 Matte / Gloss)',
    kioskRate: 'Shops only',
    shopRate: '₹20.00 / sheet',
    turnaround: '3 mins',
  },
];

export default function App() {
  const [cityFilter, setCityFilter] = useState<string>('All India');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');

  const [origin, setOrigin] = useState<OriginPoint | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [isLiveTracking, setIsLiveTracking] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(
    null
  );
  const [hoveredLocationId, setHoveredLocationId] = useState<string | null>(
    null
  );
  const [routeDestination, setRouteDestination] =
    useState<SmartPrinterLocation | null>(null);
  const [travelMode, setTravelMode] = useState<TravelMode>('DRIVING');
  const [routeState, setRouteState] = useState<{
    loading: boolean;
    error: string | null;
    summary: RouteSummary | null;
  }>({loading: false, error: null, summary: null});

  const [cameraTarget, setCameraTarget] = useState<CameraTarget | null>(null);
  const cameraNonceRef = useRef(1);
  const watchIdRef = useRef<number | null>(null);

  // Clean up GPS watchPosition on unmount or toggle off
  useEffect(() => {
    if (!isLiveTracking) {
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      return;
    }

    if (!('geolocation' in navigator)) {
      setGeoError('Geolocation is not supported by your browser.');
      setIsLiveTracking(false);
      return;
    }

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        setGeoError(null);
        setOrigin({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'Your Live GPS Location',
          source: 'gps',
        });
      },
      () => {
        setGeoError('Unable to stream live GPS updates.');
        setIsLiveTracking(false);
      },
      {enableHighAccuracy: true, maximumAge: 10000, timeout: 15000}
    );
    watchIdRef.current = id;

    return () => {
      navigator.geolocation.clearWatch(id);
      watchIdRef.current = null;
    };
  }, [isLiveTracking]);

  const moveCamera = useCallback(
    (center: {lat: number; lng: number}, zoom: number) => {
      cameraNonceRef.current += 1;
      setCameraTarget({
        center,
        zoom,
        nonce: cameraNonceRef.current,
      });
    },
    []
  );

  // Filter & sort locations by proximity when origin is available
  const {filteredLocations, distancesById, distanceKmById} = useMemo(() => {
    const kmMap: Record<string, number> = {};
    const textMap: Record<string, string> = {};

    const matching = SMARTPRINTER_LOCATIONS.filter((loc) => {
      const matchesCity =
        cityFilter === 'All India' || loc.city === cityFilter;
      const matchesType = typeFilter === 'all' || loc.type === typeFilter;
      return matchesCity && matchesType;
    });

    if (origin) {
      for (const loc of SMARTPRINTER_LOCATIONS) {
        const km = calculateDistanceKm(origin, {lat: loc.lat, lng: loc.lng});
        kmMap[loc.id] = km;
        textMap[loc.id] = formatDistanceKm(km);
      }
      matching.sort((a, b) => (kmMap[a.id] ?? 0) - (kmMap[b.id] ?? 0));
    }

    return {
      filteredLocations: matching,
      distancesById: textMap,
      distanceKmById: kmMap,
    };
  }, [cityFilter, typeFilter, origin]);

  const handleCitySelect = useCallback(
    (cityName: string) => {
      setCityFilter(cityName);
      const preset = CITY_PRESETS.find((c) => c.name === cityName);
      if (preset) {
        moveCamera(preset.center, preset.zoom);
      }
    },
    [moveCamera]
  );

  const handleOriginSelect = useCallback(
    (nextOrigin: OriginPoint) => {
      setIsLiveTracking(false);
      setGeoError(null);
      setOrigin(nextOrigin);
      setCityFilter('All India');

      const candidates = SMARTPRINTER_LOCATIONS.filter(
        (loc) => typeFilter === 'all' || loc.type === typeFilter
      );
      let nearest: SmartPrinterLocation | null = null;
      let minKm = Infinity;
      for (const loc of candidates) {
        const km = calculateDistanceKm(nextOrigin, {
          lat: loc.lat,
          lng: loc.lng,
        });
        if (km < minKm) {
          minKm = km;
          nearest = loc;
        }
      }

      if (nearest) {
        setSelectedLocationId(nearest.id);
        setRouteDestination(nearest);
      } else {
        moveCamera({lat: nextOrigin.lat, lng: nextOrigin.lng}, 13);
      }
    },
    [typeFilter, moveCamera]
  );

  const handleLocateMe = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setGeoError(
        'Location access is unavailable in this browser. Search your area above instead.'
      );
      return;
    }
    setIsLocating(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const gpsOrigin: OriginPoint = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'Your Current Location',
          source: 'gps',
        };
        setOrigin(gpsOrigin);
        setIsLiveTracking(true);
        setCityFilter('All India');

        const candidates = SMARTPRINTER_LOCATIONS.filter(
          (loc) => typeFilter === 'all' || loc.type === typeFilter
        );
        let nearest: SmartPrinterLocation | null = null;
        let minKm = Infinity;
        for (const loc of candidates) {
          const km = calculateDistanceKm(gpsOrigin, {
            lat: loc.lat,
            lng: loc.lng,
          });
          if (km < minKm) {
            minKm = km;
            nearest = loc;
          }
        }
        if (nearest) {
          setSelectedLocationId(nearest.id);
          setRouteDestination(nearest);
        } else {
          moveCamera({lat: gpsOrigin.lat, lng: gpsOrigin.lng}, 13);
        }
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError(
            'Location permission was denied. Enter your landmark or metro station above to find the nearest printer.'
          );
        } else {
          setGeoError(
            'Could not determine your GPS position. Try searching your neighborhood above.'
          );
        }
      },
      {enableHighAccuracy: true, timeout: 10000, maximumAge: 30000}
    );
  }, [typeFilter, moveCamera]);

  const handleFindNearestAction = useCallback(() => {
    const locatorEl = document.getElementById('locator-workspace');
    locatorEl?.scrollIntoView({behavior: 'smooth', block: 'start'});

    if (origin && filteredLocations.length > 0) {
      const nearest = filteredLocations[0];
      setSelectedLocationId(nearest.id);
      setRouteDestination(nearest);
    } else {
      handleLocateMe();
    }
  }, [origin, filteredLocations, handleLocateMe]);

  const handleSelectLocation = useCallback(
    (loc: SmartPrinterLocation) => {
      setSelectedLocationId(loc.id);
      if (!routeDestination || routeDestination.id !== loc.id) {
        moveCamera({lat: loc.lat, lng: loc.lng}, 14);
      }
    },
    [moveCamera, routeDestination]
  );

  const handleRequestDirections = useCallback((loc: SmartPrinterLocation) => {
    setSelectedLocationId(loc.id);
    setRouteDestination(loc);
  }, []);

  const handleClearOrigin = useCallback(() => {
    setIsLiveTracking(false);
    setOrigin(null);
    setGeoError(null);
    setRouteState({loading: false, error: null, summary: null});
  }, []);

  const nearestId =
    origin && filteredLocations.length > 0 ? filteredLocations[0].id : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Clean 3-Zone Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#locator-workspace"
            className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            smartprinter.in
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#locator-workspace"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Locator
            </a>
            <a
              href="#kiosks-vs-shops"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Kiosks vs Shops
            </a>
            <a
              href="#print-rates"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Rates
            </a>
            <a
              href="#how-it-works"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleFindNearestAction}
              className="px-4 py-2 text-xs font-semibold text-white bg-sky-700 rounded-lg hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>Find Nearest</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Interactive Store & Kiosk Locator */}
      <main className="flex-1">
        <section
          id="locator-workspace"
          className="border-b border-slate-200 bg-white"
        >
          <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-[420px_1fr] lg:h-[calc(100vh-65px)] lg:min-h-[620px]">
            {/* Left Sidebar: Search, Filters & Nearest Locations */}
            <aside className="flex flex-col border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/50 min-h-0">
              <div className="p-4 sm:p-5 bg-white border-b border-slate-200 space-y-3.5">
                <div>
                  <h1 className="font-display text-xl font-bold tracking-tight text-slate-900">
                    Shops &amp; 24/7 Print Kiosks
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Find your nearest smartprinter.in terminal and get free live
                    directions.
                  </p>
                </div>

                <PlaceSearchInput
                  origin={origin}
                  onOriginSelect={handleOriginSelect}
                  onClearOrigin={handleClearOrigin}
                  onLocateMe={handleLocateMe}
                  isLocating={isLocating}
                  isLiveTracking={isLiveTracking}
                  onToggleLiveTracking={() =>
                    setIsLiveTracking((prev) => !prev)
                  }
                  geoError={geoError}
                />

                {/* Filters Row */}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div
                    role="tablist"
                    aria-label="Filter location type"
                    className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
                  >
                    {(
                      [
                        {id: 'all', label: 'All'},
                        {id: 'kiosk', label: 'Kiosks'},
                        {id: 'shop', label: 'Shops'},
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={typeFilter === tab.id}
                        onClick={() => setTypeFilter(tab.id)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          typeFilter === tab.id
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <select
                    aria-label="Filter by city"
                    value={cityFilter}
                    onChange={(e) => handleCitySelect(e.target.value)}
                    className="h-8 px-2.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-sky-600 cursor-pointer"
                  >
                    {CITY_PRESETS.map((city) => (
                      <option key={city.name} value={city.name}>
                        {city.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Results Header */}
              <div className="px-4 sm:px-5 py-2.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
                <span className="font-mono-nums">
                  {filteredLocations.length}{' '}
                  {filteredLocations.length === 1 ? 'location' : 'locations'}
                  {cityFilter !== 'All India' ? ` in ${cityFilter}` : ''}
                </span>
                <span>
                  {origin ? 'Sorted by nearest' : 'Select city or Near Me'}
                </span>
              </div>

              {/* Scrollable Location List */}
              <div className="flex-1 overflow-y-auto locator-scroll divide-y divide-slate-200 max-h-[420px] lg:max-h-none bg-white">
                {filteredLocations.length === 0 ? (
                  <div className="p-8 text-center space-y-3">
                    <p className="text-sm font-medium text-slate-700">
                      No matching locations in {cityFilter}.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setTypeFilter('all');
                        handleCitySelect('All India');
                      }}
                      className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      Show All Locations
                    </button>
                  </div>
                ) : (
                  filteredLocations.map((loc) => {
                    const isSelected = selectedLocationId === loc.id;
                    const isNearest = nearestId === loc.id;
                    const distText = distancesById[loc.id];
                    const distKm = distanceKmById[loc.id];

                    return (
                      <div
                        key={loc.id}
                        onMouseEnter={() => setHoveredLocationId(loc.id)}
                        onMouseLeave={() => setHoveredLocationId(null)}
                        onClick={() => handleSelectLocation(loc)}
                        className={`p-4 sm:px-5 transition-colors cursor-pointer ${
                          isSelected ? 'bg-sky-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        {/* Quiet unboxed metadata line */}
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                          <div className="flex items-center gap-1.5 min-w-0 truncate">
                            {loc.type === 'kiosk' ? (
                              <Printer className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            ) : (
                              <Store className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                            )}
                            <span
                              className={`font-semibold ${
                                loc.type === 'kiosk'
                                  ? 'text-amber-700'
                                  : 'text-sky-700'
                              }`}
                            >
                              {loc.type === 'kiosk'
                                ? '24/7 Kiosk'
                                : 'Print Shop'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{loc.city}</span>
                            {isNearest && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-emerald-700">
                                  Nearest
                                </span>
                              </>
                            )}
                          </div>

                          {distText && (
                            <span className="font-mono-nums font-semibold text-slate-800 shrink-0">
                              {distText}
                            </span>
                          )}
                        </div>

                        <h2 className="text-sm font-bold text-slate-900 leading-snug">
                          {loc.name}
                        </h2>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          {loc.address}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {loc.hours}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-nums">
                            From {loc.pricingFrom}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-nums">
                            {loc.printerUnits} printers
                          </span>
                        </div>

                        <div className="mt-2 text-xs text-slate-500 truncate">
                          {loc.services.join(' · ')}
                        </div>

                        <div className="mt-3 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRequestDirections(loc);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-sky-700 text-white hover:bg-sky-800 transition-colors cursor-pointer"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            <span>
                              {distKm !== undefined && distKm < 50
                                ? 'Live Directions'
                                : 'Get Directions'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectLocation(loc);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
                          >
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            <span>Focus Pin</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </aside>

            {/* Right Canvas: Interactive OpenStreetMap + Directions Drawer */}
            <div className="relative h-[480px] lg:h-full w-full">
              <LocatorMap
                locations={filteredLocations}
                selectedLocationId={selectedLocationId}
                hoveredLocationId={hoveredLocationId}
                origin={origin}
                routeDestination={routeDestination}
                travelMode={travelMode}
                cameraTarget={cameraTarget}
                distancesById={distancesById}
                onSelectLocation={handleSelectLocation}
                onRequestDirections={handleRequestDirections}
                onRouteStateChange={setRouteState}
              />

              {routeDestination && (
                <div className="absolute top-3 right-3 left-3 sm:left-auto z-20">
                  <DirectionsDrawer
                    destination={routeDestination}
                    origin={origin}
                    travelMode={travelMode}
                    onChangeTravelMode={setTravelMode}
                    routeLoading={routeState.loading}
                    routeError={routeState.error}
                    routeSummary={routeState.summary}
                    onLocateMe={handleLocateMe}
                    isLocating={isLocating}
                    onClose={() => {
                      setRouteDestination(null);
                      setRouteState({
                        loading: false,
                        error: null,
                        summary: null,
                      });
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Section: Kiosks vs Shops */}
        <section
          id="kiosks-vs-shops"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 border-b border-slate-200"
        >
          <div className="max-w-2xl mb-8">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Choose the right smartprinter.in terminal
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Pick a 24/7 SmartKiosk for quick UPI QR document prints at metro
              and tech-park hubs, or visit a full-service Print Shop for binding,
              lamination, and large-format output.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  24/7 Self-Service SmartKiosks
                </h3>
                <span className="text-xs font-semibold text-amber-700">
                  Amber Pins
                </span>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Automated touchscreen print booths located inside metro
                concourses, university gates, and IT campuses. Upload from phone,
                scan UPI QR, and collect in under 30 seconds.
              </p>
              <div className="text-xs text-slate-600 border-t border-slate-100 pt-3">
                Open 24/7 · B&amp;W &amp; Color A4 · Instant Cloud Queue ·
                Starting ₹2/page
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Full-Service SmartPrinter Shops
                </h3>
                <span className="text-xs font-semibold text-sky-700">
                  Blue Pins
                </span>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Staffed print studios equipped with high-volume duplex presses,
                binding stations, A3 plotters, and document scanners for thesis
                books, pitch decks, and architectural drawings.
              </p>
              <div className="text-xs text-slate-600 border-t border-slate-100 pt-3">
                08:00 – 22:00 Daily · Binding &amp; Lamination · A3 &amp; CAD ·
                Starting ₹1.50/page
              </div>
            </div>
          </div>
        </section>

        {/* Section: Transparent Rates */}
        <section
          id="print-rates"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 border-b border-slate-200"
        >
          <div className="max-w-2xl mb-6">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Standard print &amp; finishing rates
            </h2>
            <p className="text-sm text-slate-600 mt-1.5">
              Same transparent pricing across all Indian cities, payable via UPI
              at every kiosk and shop.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Service</th>
                    <th className="py-3 px-4">24/7 Kiosk</th>
                    <th className="py-3 px-4">Print Shop</th>
                    <th className="py-3 px-4 text-right">Turnaround</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {PRINT_RATES.map((row) => (
                    <tr key={row.service} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {row.service}
                      </td>
                      <td className="py-3 px-4 font-mono-nums text-slate-700">
                        {row.kioskRate}
                      </td>
                      <td className="py-3 px-4 font-mono-nums text-slate-700">
                        {row.shopRate}
                      </td>
                      <td className="py-3 px-4 font-mono-nums text-slate-600 text-right">
                        {row.turnaround}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Section: How It Works */}
        <section
          id="how-it-works"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                01. Locate Nearest Terminal
              </h3>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                Click Near Me or search your neighborhood to sort all
                smartprinter.in shops and kiosks by distance.
              </p>
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                02. Follow Live Directions
              </h3>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                Switch between Drive, 2-Wheeler, and Walk routes with real-time
                ETA, turn-by-turn steps, or launch Google Maps navigation.
              </p>
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                03. Scan QR &amp; Collect
              </h3>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                Send your PDF via smartprinter.in, scan the terminal QR code on
                arrival, and pick up your pages immediately.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="space-y-1">
            <div className="font-display font-bold text-slate-900 text-sm">
              smartprinter.in
            </div>
            <p>
              Free interactive map, address search, and routing powered by
              OpenStreetMap, Nominatim, and OSRM.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {CITY_PRESETS.filter((c) => c.name !== 'All India').map((city) => (
              <button
                key={city.name}
                type="button"
                onClick={() => {
                  handleCitySelect(city.name);
                  document
                    .getElementById('locator-workspace')
                    ?.scrollIntoView({behavior: 'smooth'});
                }}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                {city.name}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
