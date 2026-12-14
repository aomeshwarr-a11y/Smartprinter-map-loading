import {RouteStepSummary, RouteSummary, TravelMode} from '../types/routing';

interface OsrmManeuver {
  type?: string;
  modifier?: string;
  exit?: number;
}

interface OsrmStep {
  distance: number;
  duration: number;
  name?: string;
  maneuver?: OsrmManeuver;
}

interface OsrmLeg {
  distance: number;
  duration: number;
  steps?: OsrmStep[];
}

interface OsrmRoute {
  distance: number;
  duration: number;
  geometry?: {
    type: string;
    coordinates: Array<[number, number]>;
  };
  legs?: OsrmLeg[];
}

interface OsrmResponse {
  code: string;
  routes?: OsrmRoute[];
}

export function formatDistanceMeters(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatDurationSeconds(seconds: number): string {
  const totalMinutes = Math.max(1, Math.round(seconds / 60));
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours} hr ${mins} min` : `${hours} hr`;
}

function formatModifier(modifier?: string): string {
  if (!modifier) return '';
  return modifier.replace(/-/g, ' ');
}

function buildInstruction(step: OsrmStep): string {
  const type = step.maneuver?.type ?? 'continue';
  const modifier = formatModifier(step.maneuver?.modifier);
  const street = step.name?.trim();
  const onto = street ? ` onto ${street}` : '';
  const on = street ? ` on ${street}` : '';

  switch (type) {
    case 'depart':
      return modifier ? `Head ${modifier}${on}` : `Start${on}`;
    case 'arrive':
      return 'Arrive at smartprinter.in location';
    case 'turn':
      return modifier ? `Turn ${modifier}${onto}` : `Turn${onto}`;
    case 'new name':
      return street ? `Continue onto ${street}` : 'Continue straight';
    case 'continue':
      return modifier ? `Keep ${modifier}${on}` : `Continue${on}`;
    case 'merge':
      return modifier ? `Merge ${modifier}${onto}` : `Merge${onto}`;
    case 'fork':
      return modifier ? `Take the ${modifier} fork${onto}` : `Keep going${onto}`;
    case 'end of road':
      return modifier ? `Turn ${modifier} at end of road${onto}` : `Turn${onto}`;
    case 'roundabout':
    case 'rotary':
    case 'exit roundabout':
    case 'exit rotary': {
      const exitNum = step.maneuver?.exit;
      return exitNum
        ? `Take exit ${exitNum} at the roundabout${onto}`
        : `Go through the roundabout${onto}`;
    }
    case 'on ramp':
    case 'off ramp':
      return modifier ? `Take the ${modifier} ramp${onto}` : `Take the ramp${onto}`;
    default:
      return modifier ? `${type} ${modifier}${onto}` : `Continue${onto}`;
  }
}

function getEndpointCandidates(
  mode: TravelMode,
  origin: {lat: number; lng: number},
  destination: {lat: number; lng: number}
): string[] {
  const coords = `${origin.lng},${origin.lat};${destination.lng},${destination.lat}`;
  const query = 'overview=full&geometries=geojson&steps=true';

  if (mode === 'WALKING') {
    return [
      `https://routing.openstreetmap.de/routed-foot/route/v1/foot/${coords}?${query}`,
    ];
  }
  if (mode === 'CYCLING') {
    return [
      `https://routing.openstreetmap.de/routed-bike/route/v1/bike/${coords}?${query}`,
    ];
  }
  return [
    `https://routing.openstreetmap.de/routed-car/route/v1/driving/${coords}?${query}`,
    `https://router.project-osrm.org/route/v1/driving/${coords}?${query}`,
  ];
}

export async function fetchOsrmRoute(
  origin: {lat: number; lng: number},
  destination: {lat: number; lng: number},
  travelMode: TravelMode,
  signal: AbortSignal
): Promise<RouteSummary> {
  const candidates = getEndpointCandidates(travelMode, origin, destination);
  let lastError: Error | null = null;

  for (const url of candidates) {
    try {
      const res = await fetch(url, {signal});
      if (!res.ok) {
        throw new Error(`Routing service responded with ${res.status}`);
      }
      const data = (await res.json()) as OsrmResponse;
      if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
        throw new Error('No route found between these points.');
      }

      const route = data.routes[0];
      // Convert GeoJSON [lng, lat] pairs to Leaflet [lat, lng] tuples
      const coordinates: Array<[number, number]> = (
        route.geometry?.coordinates ?? []
      ).map(([lng, lat]) => [lat, lng]);

      const rawSteps = route.legs?.[0]?.steps ?? [];
      const steps: RouteStepSummary[] = rawSteps
        .filter((s) => s.distance > 0 || s.maneuver?.type === 'arrive')
        .map((s) => ({
          instructions: buildInstruction(s),
          maneuver: s.maneuver?.type ?? 'continue',
          distanceText: formatDistanceMeters(s.distance),
          durationText: formatDurationSeconds(s.duration),
        }));

      return {
        distanceMeters: route.distance,
        durationMillis: route.duration * 1000,
        distanceText: formatDistanceMeters(route.distance),
        durationText: formatDurationSeconds(route.duration),
        steps,
        coordinates,
      };
    } catch (err) {
      if ((err as Error).name === 'AbortError') throw err;
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  throw lastError ?? new Error('Unable to compute route right now.');
}
