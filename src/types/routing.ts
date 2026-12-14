export type TravelMode = 'DRIVING' | 'CYCLING' | 'WALKING';

export interface OriginPoint {
  lat: number;
  lng: number;
  label: string;
  source: 'gps' | 'search';
}

export interface RouteStepSummary {
  instructions: string;
  maneuver: string;
  distanceText: string;
  durationText: string;
}

export interface RouteSummary {
  distanceMeters: number;
  durationMillis: number;
  distanceText: string;
  durationText: string;
  steps: RouteStepSummary[];
  coordinates: Array<[number, number]>;
}
