import {useState} from 'react';
import {
  Bike,
  Car,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Footprints,
  Loader2,
  Navigation,
  X,
} from 'lucide-react';
import {SmartPrinterLocation} from '../data/locations';
import {OriginPoint, RouteSummary, TravelMode} from '../types/routing';

interface DirectionsDrawerProps {
  destination: SmartPrinterLocation;
  origin: OriginPoint | null;
  travelMode: TravelMode;
  onChangeTravelMode: (mode: TravelMode) => void;
  routeLoading: boolean;
  routeError: string | null;
  routeSummary: RouteSummary | null;
  onLocateMe: () => void;
  isLocating: boolean;
  onClose: () => void;
}

const TRAVEL_MODES: Array<{
  id: TravelMode;
  label: string;
  Icon: typeof Car;
}> = [
  {id: 'DRIVING', label: 'Drive', Icon: Car},
  {id: 'CYCLING', label: '2-Wheeler', Icon: Bike},
  {id: 'WALKING', label: 'Walk', Icon: Footprints},
];

export function DirectionsDrawer({
  destination,
  origin,
  travelMode,
  onChangeTravelMode,
  routeLoading,
  routeError,
  routeSummary,
  onLocateMe,
  isLocating,
  onClose,
}: DirectionsDrawerProps) {
  const [stepsExpanded, setStepsExpanded] = useState(true);

  const externalModeMap: Record<TravelMode, string> = {
    DRIVING: 'driving',
    CYCLING: 'two-wheeler',
    WALKING: 'walking',
  };

  const externalParams = new URLSearchParams({
    api: '1',
    destination: `${destination.lat},${destination.lng}`,
    travelmode: externalModeMap[travelMode],
  });
  if (origin) {
    externalParams.set('origin', `${origin.lat},${origin.lng}`);
  }
  const googleMapsUrl = `https://www.google.com/maps/dir/?${externalParams.toString()}`;

  return (
    <div className="w-full sm:w-[360px] bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-100 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-slate-500">
            Live Directions ·{' '}
            {destination.type === 'kiosk' ? '24/7 Kiosk' : 'Print Shop'}
          </div>
          <h3 className="text-sm font-bold text-slate-900 truncate">
            {destination.name}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close directions"
          className="p-1 text-slate-400 hover:text-slate-700 rounded-md transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Travel Mode Selector */}
      <div className="px-4 pt-3 pb-2.5 border-b border-slate-100 bg-slate-50/70">
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/70 rounded-lg">
          {TRAVEL_MODES.map(({id, label, Icon}) => {
            const active = travelMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeTravelMode(id)}
                className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Route Body */}
      <div className="p-4">
        {!origin ? (
          <div className="space-y-3">
            <p className="text-xs text-slate-600 leading-relaxed">
              Share your GPS location or search an area in the sidebar to
              preview free turn-by-turn directions on the map.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onLocateMe}
                disabled={isLocating}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg bg-sky-700 text-white hover:bg-sky-800 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {isLocating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Navigation className="w-3.5 h-3.5" />
                )}
                <span>Use My Location</span>
              </button>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1 py-2 px-3 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <span>Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        ) : routeLoading ? (
          <div className="py-5 flex items-center justify-center gap-2 text-xs text-slate-600">
            <Loader2 className="w-4 h-4 animate-spin text-sky-700" />
            <span>Calculating live route...</span>
          </div>
        ) : routeError ? (
          <div className="space-y-3">
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              {routeError}
            </p>
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors"
            >
              <span>Navigate in Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        ) : routeSummary ? (
          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-3">
              <div>
                <div className="text-xl font-bold text-slate-900 font-mono-nums">
                  {routeSummary.durationText}
                </div>
                <div className="text-xs text-slate-500 font-mono-nums">
                  {routeSummary.distanceText} · From {origin.label}
                </div>
              </div>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Google Maps</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {routeSummary.steps.length > 0 && (
              <div className="border-t border-slate-100 pt-2.5">
                <button
                  type="button"
                  onClick={() => setStepsExpanded((v) => !v)}
                  className="w-full flex items-center justify-between text-xs font-semibold text-slate-700 hover:text-slate-900 py-1 cursor-pointer"
                >
                  <span>
                    Turn-by-Turn Steps ({routeSummary.steps.length})
                  </span>
                  {stepsExpanded ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </button>

                {stepsExpanded && (
                  <ol className="mt-2 max-h-52 overflow-y-auto locator-scroll divide-y divide-slate-100 pr-1">
                    {routeSummary.steps.map((step, index) => (
                      <li
                        key={`${index}-${step.distanceText}`}
                        className="py-2 flex items-start gap-2.5 text-xs"
                      >
                        <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 font-mono-nums text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                          {index + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-slate-800 leading-snug">
                            {step.instructions}
                          </p>
                          <div className="text-[11px] text-slate-500 font-mono-nums mt-0.5">
                            {step.distanceText} · {step.durationText}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
