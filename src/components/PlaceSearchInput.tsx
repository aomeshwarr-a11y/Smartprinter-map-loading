import {useEffect, useMemo, useRef, useState} from 'react';
import {Crosshair, Loader2, MapPin, Search, X} from 'lucide-react';
import {CITY_PRESETS, SMARTPRINTER_LOCATIONS} from '../data/locations';
import {OriginPoint} from '../types/routing';

interface PlaceSearchInputProps {
  origin: OriginPoint | null;
  onOriginSelect: (origin: OriginPoint) => void;
  onClearOrigin: () => void;
  onLocateMe: () => void;
  isLocating: boolean;
  isLiveTracking: boolean;
  onToggleLiveTracking: () => void;
  geoError: string | null;
}

interface SearchSuggestion {
  id: string;
  label: string;
  subtitle: string;
  lat: number;
  lng: number;
  sourceTag: 'Local Hub' | 'OpenStreetMap';
}

interface NominatimItem {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

export function PlaceSearchInput({
  origin,
  onOriginSelect,
  onClearOrigin,
  onLocateMe,
  isLocating,
  isLiveTracking,
  onToggleLiveTracking,
  geoError,
}: PlaceSearchInputProps) {
  const [inputValue, setInputValue] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [remoteSuggestions, setRemoteSuggestions] = useState<
    SearchSuggestion[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Instant zero-latency matching against Indian neighborhoods & cities
  const localSuggestions = useMemo<SearchSuggestion[]>(() => {
    const q = inputValue.trim().toLowerCase();
    if (q.length < 2) return [];

    const results: SearchSuggestion[] = [];
    const seen = new Set<string>();

    for (const city of CITY_PRESETS) {
      if (city.name !== 'All India' && city.name.toLowerCase().includes(q)) {
        const key = `city-${city.name}`;
        seen.add(key);
        results.push({
          id: key,
          label: `${city.name}, India`,
          subtitle: 'City center',
          lat: city.center.lat,
          lng: city.center.lng,
          sourceTag: 'Local Hub',
        });
      }
    }

    for (const loc of SMARTPRINTER_LOCATIONS) {
      const haystack =
        `${loc.neighborhood} ${loc.city} ${loc.address} ${loc.landmark}`.toLowerCase();
      if (haystack.includes(q)) {
        const key = `area-${loc.neighborhood}-${loc.city}`;
        if (!seen.has(key)) {
          seen.add(key);
          results.push({
            id: key,
            label: `${loc.neighborhood}, ${loc.city}`,
            subtitle: loc.landmark,
            lat: loc.lat,
            lng: loc.lng,
            sourceTag: 'Local Hub',
          });
        }
      }
    }

    return results.slice(0, 4);
  }, [inputValue]);

  // Debounced free OpenStreetMap Nominatim lookup across India
  useEffect(() => {
    const trimmed = inputValue.trim();
    if (trimmed.length < 3) {
      setRemoteSuggestions([]);
      setIsLoading(false);
      setSearchError(null);
      return;
    }

    // Do not query if user just selected an exact suggestion
    if (origin && trimmed === origin.label) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      setSearchError(null);
      try {
        const params = new URLSearchParams({
          format: 'jsonv2',
          countrycodes: 'in',
          limit: '5',
          q: trimmed,
        });
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?${params.toString()}`,
          {
            signal: controller.signal,
            headers: {
              Accept: 'application/json',
            },
          }
        );
        if (!res.ok) {
          throw new Error('Address lookup busy');
        }
        const rows = (await res.json()) as NominatimItem[];
        const mapped: SearchSuggestion[] = rows.map((row) => {
          const parts = row.display_name.split(',').map((p) => p.trim());
          return {
            id: `osm-${row.place_id}`,
            label: parts.slice(0, 2).join(', '),
            subtitle: parts.slice(2, 5).join(', '),
            lat: parseFloat(row.lat),
            lng: parseFloat(row.lon),
            sourceTag: 'OpenStreetMap',
          };
        });
        setRemoteSuggestions(mapped);
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setRemoteSuggestions([]);
        setSearchError('Live address search temporarily busy.');
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 450);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [inputValue, origin]);

  const combinedSuggestions = useMemo(() => {
    const merged: SearchSuggestion[] = [...localSuggestions];
    for (const item of remoteSuggestions) {
      const duplicate = merged.some(
        (m) =>
          Math.abs(m.lat - item.lat) < 0.004 &&
          Math.abs(m.lng - item.lng) < 0.004
      );
      if (!duplicate) merged.push(item);
    }
    return merged.slice(0, 7);
  }, [localSuggestions, remoteSuggestions]);

  const handleSelect = (item: SearchSuggestion) => {
    onOriginSelect({
      lat: item.lat,
      lng: item.lng,
      label: item.label,
      source: 'search',
    });
    setInputValue(item.label);
    setIsDropdownOpen(false);
    setSearchError(null);
  };

  const handleClear = () => {
    setInputValue('');
    setRemoteSuggestions([]);
    setSearchError(null);
    setIsDropdownOpen(false);
    onClearOrigin();
  };

  return (
    <div ref={containerRef} className="relative space-y-2.5">
      <div className="flex items-stretch gap-2">
        <div className="relative flex-1 min-w-0">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              setIsDropdownOpen(true);
              setSearchError(null);
            }}
            onFocus={() => {
              if (combinedSuggestions.length > 0) setIsDropdownOpen(true);
            }}
            placeholder="Enter area, metro, or pincode..."
            aria-label="Search your starting location"
            className="w-full h-10 pl-9 pr-8 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600 transition-colors"
          />
          {(inputValue || origin) && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear starting location"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onLocateMe}
          disabled={isLocating}
          title="Use my current GPS location"
          className="h-10 px-3.5 inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded-lg bg-sky-700 text-white hover:bg-sky-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isLocating ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Crosshair className="w-3.5 h-3.5" />
          )}
          <span>{isLocating ? 'Locating' : 'Near Me'}</span>
        </button>
      </div>

      {origin && (
        <div className="flex items-center justify-between gap-2 text-xs text-slate-600 px-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-sky-700 shrink-0" />
            <span className="truncate font-medium text-slate-800">
              From: {origin.label}
            </span>
          </div>
          {origin.source === 'gps' && (
            <button
              type="button"
              onClick={onToggleLiveTracking}
              className={`text-xs font-medium px-2 py-0.5 rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isLiveTracking
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              {isLiveTracking ? 'Live GPS On' : 'Enable Live GPS'}
            </button>
          )}
        </div>
      )}

      {geoError && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5">
          {geoError}
        </p>
      )}

      {isDropdownOpen &&
        (isLoading ||
          searchError ||
          combinedSuggestions.length > 0) && (
          <div className="absolute left-0 right-0 top-[44px] z-30 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
            {isLoading && (
              <div className="px-3 py-2 text-xs text-slate-500 flex items-center gap-2 border-b border-slate-100">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-700" />
                <span>Searching OpenStreetMap...</span>
              </div>
            )}

            {combinedSuggestions.length > 0 && (
              <ul className="divide-y divide-slate-100 max-h-64 overflow-y-auto locator-scroll">
                {combinedSuggestions.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleSelect(item)}
                      className="w-full text-left px-3 py-2.5 text-xs hover:bg-slate-50 transition-colors flex items-start gap-2 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-slate-900 truncate">
                          {item.label}
                        </div>
                        {item.subtitle && (
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">
                            {item.subtitle}
                          </div>
                        )}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {!isLoading &&
              combinedSuggestions.length === 0 &&
              searchError && (
                <div className="px-3 py-2.5 text-xs text-amber-800">
                  {searchError}
                </div>
              )}
          </div>
        )}
    </div>
  );
}
