export type LocationType = 'kiosk' | 'shop';

export interface SmartPrinterLocation {
  id: string;
  name: string;
  type: LocationType;
  city: string;
  neighborhood: string;
  address: string;
  landmark: string;
  lat: number;
  lng: number;
  hours: string;
  is24x7: boolean;
  pricingFrom: string;
  printerUnits: number;
  services: string[];
  code: string;
}

export interface CityPreset {
  name: string;
  center: {lat: number; lng: number};
  zoom: number;
}

export const CITY_PRESETS: CityPreset[] = [
  {name: 'All India', center: {lat: 20.5937, lng: 78.9629}, zoom: 5},
  {name: 'Bengaluru', center: {lat: 12.9716, lng: 77.5946}, zoom: 12},
  {name: 'Mumbai', center: {lat: 19.076, lng: 72.8777}, zoom: 12},
  {name: 'Delhi NCR', center: {lat: 28.6139, lng: 77.209}, zoom: 11},
  {name: 'Hyderabad', center: {lat: 17.4399, lng: 78.3915}, zoom: 12},
  {name: 'Pune', center: {lat: 18.5204, lng: 73.8567}, zoom: 12},
  {name: 'Chennai', center: {lat: 13.0827, lng: 80.2707}, zoom: 12},
];

export const SMARTPRINTER_LOCATIONS: SmartPrinterLocation[] = [
  // Bengaluru
  {
    id: 'blr-indiranagar-kiosk',
    name: 'Indiranagar Metro SmartKiosk',
    type: 'kiosk',
    city: 'Bengaluru',
    neighborhood: 'Indiranagar',
    address: 'Concourse Level, Indiranagar Metro Station, 100 Feet Rd',
    landmark: 'Near Exit Gate B',
    lat: 12.9784,
    lng: 77.6386,
    hours: 'Open 24/7',
    is24x7: true,
    pricingFrom: '₹2/page',
    printerUnits: 3,
    services: ['UPI QR Print', 'B&W Laser', 'Color A4', 'Cloud Queue'],
    code: 'SP-BLR-K01',
  },
  {
    id: 'blr-koramangala-shop',
    name: 'SmartPrinter Hub — Koramangala 4th Block',
    type: 'shop',
    city: 'Bengaluru',
    neighborhood: 'Koramangala',
    address: '80 Feet Road, 4th Block, Koramangala, Bengaluru 560034',
    landmark: 'Opposite Sony World Signal',
    lat: 12.9352,
    lng: 77.6245,
    hours: '08:00 – 22:00',
    is24x7: false,
    pricingFrom: '₹1.50/page',
    printerUnits: 8,
    services: ['Spiral Binding', 'Color Laser', 'A3 Posters', 'Lamination', 'High-Speed Scan'],
    code: 'SP-BLR-S02',
  },
  {
    id: 'blr-whitefield-kiosk',
    name: 'ITPL Tech Park SmartKiosk',
    type: 'kiosk',
    city: 'Bengaluru',
    neighborhood: 'Whitefield',
    address: 'Pattandur Agrahara Gate, ITPB Main Rd, Whitefield',
    landmark: 'Discoverer Block Lobby',
    lat: 12.9854,
    lng: 77.7367,
    hours: 'Open 24/7',
    is24x7: true,
    pricingFrom: '₹2/page',
    printerUnits: 4,
    services: ['UPI QR Print', 'B&W Laser', 'Color A4', 'ID Card Copy'],
    code: 'SP-BLR-K03',
  },
  {
    id: 'blr-jayanagar-shop',
    name: 'SmartPrinter Studio — Jayanagar 3rd Block',
    type: 'shop',
    city: 'Bengaluru',
    neighborhood: 'Jayanagar',
    address: '11th Main Rd, 3rd Block East, Jayanagar, Bengaluru 560011',
    landmark: 'Next to Cool Joint',
    lat: 12.9299,
    lng: 77.5838,
    hours: '08:30 – 21:30',
    is24x7: false,
    pricingFrom: '₹1.50/page',
    printerUnits: 6,
    services: ['Thesis Binding', 'CAD Plotting', 'Color Print', 'Document Scan'],
    code: 'SP-BLR-S04',
  },

  // Mumbai
  {
    id: 'bom-andheri-kiosk',
    name: 'Andheri West Metro SmartKiosk',
    type: 'kiosk',
    city: 'Mumbai',
    neighborhood: 'Andheri West',
    address: 'Link Road Concourse, Andheri Metro Station, Mumbai 400053',
    landmark: 'Ticket Counter North Wing',
    lat: 19.1197,
    lng: 72.8464,
    hours: 'Open 24/7',
    is24x7: true,
    pricingFrom: '₹2/page',
    printerUnits: 4,
    services: ['UPI QR Print', 'B&W Laser', 'Color A4', 'Boarding Pass'],
    code: 'SP-MUM-K01',
  },
  {
    id: 'bom-bkc-shop',
    name: 'SmartPrinter Business Center — BKC',
    type: 'shop',
    city: 'Mumbai',
    neighborhood: 'Bandra Kurla Complex',
    address: 'G Block, Bandra Kurla Complex, Bandra East, Mumbai 400051',
    landmark: 'Ground Arcade, Trade Centre',
    lat: 19.0653,
    lng: 72.868,
    hours: '08:00 – 21:00',
    is24x7: false,
    pricingFrom: '₹2/page',
    printerUnits: 10,
    services: ['Pitch Decks', 'Perfect Binding', 'Color Laser', 'A3 Brochures', 'Express Courier'],
    code: 'SP-MUM-S02',
  },
  {
    id: 'bom-powai-kiosk',
    name: 'Powai Campus & Galleria SmartKiosk',
    type: 'kiosk',
    city: 'Mumbai',
    neighborhood: 'Powai',
    address: 'Central Ave, Hiranandani Gardens, Powai, Mumbai 400076',
    landmark: 'Galleria Atrium Level 1',
    lat: 19.1176,
    lng: 72.906,
    hours: 'Open 24/7',
    is24x7: true,
    pricingFrom: '₹2/page',
    printerUnits: 3,
    services: ['UPI QR Print', 'B&W Laser', 'Color A4', 'Assignment Print'],
    code: 'SP-MUM-K03',
  },

  // Delhi NCR
  {
    id: 'del-cp-shop',
    name: 'SmartPrinter Flagship — Connaught Place',
    type: 'shop',
    city: 'Delhi NCR',
    neighborhood: 'Connaught Place',
    address: 'Block B, Inner Circle, Connaught Place, New Delhi 110001',
    landmark: 'Near Rajiv Chowk Gate 4',
    lat: 28.6328,
    lng: 77.2197,
    hours: '08:00 – 22:00',
    is24x7: false,
    pricingFrom: '₹1.50/page',
    printerUnits: 9,
    services: ['Legal Dossiers', 'Spiral Binding', 'Color Laser', 'Notary Scan'],
    code: 'SP-DEL-S01',
  },
  {
    id: 'del-hauzkhas-kiosk',
    name: 'Hauz Khas Metro SmartKiosk',
    type: 'kiosk',
    city: 'Delhi NCR',
    neighborhood: 'Hauz Khas',
    address: 'Interchange Subway, Hauz Khas Metro Station, New Delhi 110016',
    landmark: 'Yellow-Magenta Transfer Hall',
    lat: 28.5433,
    lng: 77.2067,
    hours: 'Open 24/7',
    is24x7: true,
    pricingFrom: '₹2/page',
    printerUnits: 4,
    services: ['UPI QR Print', 'B&W Laser', 'Color A4', 'PDF Express'],
    code: 'SP-DEL-K02',
  },
  {
    id: 'del-cyberhub-kiosk',
    name: 'DLF CyberHub SmartKiosk',
    type: 'kiosk',
    city: 'Delhi NCR',
    neighborhood: 'Gurugram',
    address: 'DLF Cyber City Phase II, Sector 24, Gurugram 122002',
    landmark: 'Building 8 Walk-in Bay',
    lat: 28.495,
    lng: 77.0895,
    hours: 'Open 24/7',
    is24x7: true,
    pricingFrom: '₹2/page',
    printerUnits: 4,
    services: ['UPI QR Print', 'B&W Laser', 'Color A4', 'Visa Docs'],
    code: 'SP-DEL-K03',
  },
  {
    id: 'del-noida-shop',
    name: 'SmartPrinter Hub — Noida Sector 18',
    type: 'shop',
    city: 'Delhi NCR',
    neighborhood: 'Noida',
    address: 'G-14, Pocket J, Sector 18, Noida 201301',
    landmark: 'Beside Sector 18 Metro Exit',
    lat: 28.5708,
    lng: 77.3261,
    hours: '09:00 – 21:30',
    is24x7: false,
    pricingFrom: '₹1.50/page',
    printerUnits: 7,
    services: ['Spiral Binding', 'Large Format', 'Color Print', 'Lamination'],
    code: 'SP-DEL-S04',
  },

  // Hyderabad
  {
    id: 'hyd-hitech-kiosk',
    name: 'HITEC City Mindspace SmartKiosk',
    type: 'kiosk',
    city: 'Hyderabad',
    neighborhood: 'HITEC City',
    address: 'Mindspace Madhapur Rd, HITEC City, Hyderabad 500081',
    landmark: 'Raidurg Metro Skywalk',
    lat: 17.4426,
    lng: 78.3772,
    hours: 'Open 24/7',
    is24x7: true,
    pricingFrom: '₹2/page',
    printerUnits: 4,
    services: ['UPI QR Print', 'B&W Laser', 'Color A4', 'Cloud Queue'],
    code: 'SP-HYD-K01',
  },
  {
    id: 'hyd-gachibowli-shop',
    name: 'SmartPrinter Hub — Gachibowli',
    type: 'shop',
    city: 'Hyderabad',
    neighborhood: 'Gachibowli',
    address: 'DLF Cyber City Rd, Indira Nagar, Gachibowli, Hyderabad 500032',
    landmark: 'Opposite IIIT Main Gate',
    lat: 17.4468,
    lng: 78.3498,
    hours: '08:00 – 22:00',
    is24x7: false,
    pricingFrom: '₹1.50/page',
    printerUnits: 8,
    services: ['Project Binding', 'Color Laser', 'A3 Drafting', 'Scan & OCR'],
    code: 'SP-HYD-S02',
  },

  // Pune
  {
    id: 'pnq-kothrud-shop',
    name: 'SmartPrinter Studio — FC Road',
    type: 'shop',
    city: 'Pune',
    neighborhood: 'Shivajinagar',
    address: 'Fergusson College Rd, Shivajinagar, Pune 411004',
    landmark: 'Near Goodluck Chowk',
    lat: 18.5226,
    lng: 73.8414,
    hours: '08:00 – 22:00',
    is24x7: false,
    pricingFrom: '₹1.50/page',
    printerUnits: 7,
    services: ['Thesis Binding', 'Color Laser', 'Photo Prints', 'Lamination'],
    code: 'SP-PNQ-S01',
  },
  {
    id: 'pnq-hinjewadi-kiosk',
    name: 'Hinjewadi Phase 1 SmartKiosk',
    type: 'kiosk',
    city: 'Pune',
    neighborhood: 'Hinjewadi',
    address: 'Rajiv Gandhi Infotech Park, Phase 1, Hinjewadi, Pune 411057',
    landmark: 'Quadron Plaza Lobby',
    lat: 18.5913,
    lng: 73.7389,
    hours: 'Open 24/7',
    is24x7: true,
    pricingFrom: '₹2/page',
    printerUnits: 3,
    services: ['UPI QR Print', 'B&W Laser', 'Color A4', 'Instant PDF'],
    code: 'SP-PNQ-K02',
  },

  // Chennai
  {
    id: 'maa-guindy-kiosk',
    name: 'Guindy Tech Corridor SmartKiosk',
    type: 'kiosk',
    city: 'Chennai',
    neighborhood: 'Guindy',
    address: 'Sardar Patel Rd, Guindy Institutional Area, Chennai 600025',
    landmark: 'Opposite Anna University Gate',
    lat: 13.0108,
    lng: 80.2354,
    hours: 'Open 24/7',
    is24x7: true,
    pricingFrom: '₹2/page',
    printerUnits: 4,
    services: ['UPI QR Print', 'B&W Laser', 'Color A4', 'Student Print'],
    code: 'SP-MAA-K01',
  },
  {
    id: 'maa-tnagar-shop',
    name: 'SmartPrinter Hub — T. Nagar',
    type: 'shop',
    city: 'Chennai',
    neighborhood: 'T. Nagar',
    address: 'North Usman Rd, T. Nagar, Chennai 600017',
    landmark: 'Near Panagal Park',
    lat: 13.0418,
    lng: 80.2341,
    hours: '08:30 – 21:30',
    is24x7: false,
    pricingFrom: '₹1.50/page',
    printerUnits: 6,
    services: ['Spiral Binding', 'Color Print', 'A3 Blueprints', 'Lamination'],
    code: 'SP-MAA-S02',
  },
];

/** Haversine straight-line distance in kilometers between two coordinates. */
export function calculateDistanceKm(
  a: {lat: number; lng: number},
  b: {lat: number; lng: number}
): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistanceKm(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }
  if (km < 10) {
    return `${km.toFixed(1)} km`;
  }
  return `${Math.round(km)} km`;
}
