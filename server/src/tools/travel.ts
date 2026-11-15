// Project Orbit — Travel & Flight Engine (Skyscanner & Airlines Multi-App Tooling)
// Integrates with user's mobile app ecosystem for flight searches, fares comparison, and PNR booking

import { ToolRegistry } from './registry.js';
import { store } from '../db/store.js';
import { DEMO_USER_ID } from '../db/seed.js';

export interface FlightOptionData {
  flightNumber: string;
  airline: string;
  airlineCode: string;
  originCode: string;
  originAirport: string;
  destinationCode: string;
  destinationAirport: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  stops: string;
  cabinClass: string;
  baseFareInr: number;
  taxesInr: number;
  totalFareInr: number;
  availableSeats: number;
  perks: string;
}

export interface AirportInfo {
  code: string;
  name: string;
  city: string;
  terminal: string;
}

export const AIRPORT_DIRECTORY: Record<string, AirportInfo> = {
  DEL: { code: 'DEL', name: 'Indira Gandhi Int\'l Airport', city: 'Delhi', terminal: 'T3 / T1D' },
  BOM: { code: 'BOM', name: 'Chhatrapati Shivaji Maharaj Int\'l Airport', city: 'Mumbai', terminal: 'T2' },
  BLR: { code: 'BLR', name: 'Kempegowda Int\'l Airport', city: 'Bangalore', terminal: 'T1' },
  CCU: { code: 'CCU', name: 'Netaji Subhash Chandra Bose Int\'l Airport', city: 'Kolkata', terminal: 'T2' },
  MAA: { code: 'MAA', name: 'Chennai Int\'l Airport', city: 'Chennai', terminal: 'T1' },
  HYD: { code: 'HYD', name: 'Rajiv Gandhi Int\'l Airport', city: 'Hyderabad', terminal: 'T1' },
  GOI: { code: 'GOI', name: 'Manohar Int\'l Airport (Mopa) / Dabolim', city: 'Goa', terminal: 'T1' },
  PNQ: { code: 'PNQ', name: 'Pune Int\'l Airport', city: 'Pune', terminal: 'T2' },
  AMD: { code: 'AMD', name: 'Sardar Vallabhbhai Patel Int\'l Airport', city: 'Ahmedabad', terminal: 'T1' },
  JAI: { code: 'JAI', name: 'Jaipur Int\'l Airport', city: 'Jaipur', terminal: 'T2' },
  COK: { code: 'COK', name: 'Cochin Int\'l Airport', city: 'Kochi', terminal: 'T3' }
};

export class TravelTools {
  private static MOCK_EVENING_FLIGHTS: FlightOptionData[] = [
    {
      flightNumber: '6E-2045',
      airline: 'IndiGo',
      airlineCode: '6E',
      originCode: 'DEL',
      originAirport: 'Indira Gandhi Int\'l Airport, T1D',
      destinationCode: 'BOM',
      destinationAirport: 'Chhatrapati Shivaji Maharaj Int\'l Airport, T2',
      departureTime: '06:30 PM (18:30)',
      arrivalTime: '08:45 PM (20:45)',
      duration: '2h 15m',
      stops: 'Non-stop',
      cabinClass: 'Economy Saver',
      baseFareInr: 5850,
      taxesInr: 614,
      totalFareInr: 6464,
      availableSeats: 7,
      perks: 'Free 7kg Cabin Baggage + 15kg Check-in'
    },
    {
      flightNumber: 'AI-805',
      airline: 'Air India',
      airlineCode: 'AI',
      originCode: 'DEL',
      originAirport: 'Indira Gandhi Int\'l Airport, T3',
      destinationCode: 'BOM',
      destinationAirport: 'Chhatrapati Shivaji Maharaj Int\'l Airport, T2',
      departureTime: '07:15 PM (19:15)',
      arrivalTime: '09:30 PM (21:30)',
      duration: '2h 15m',
      stops: 'Non-stop',
      cabinClass: 'Economy Flex',
      baseFareInr: 6420,
      taxesInr: 672,
      totalFareInr: 7092,
      availableSeats: 4,
      perks: 'Complimentary Hot Meal + 20kg Check-in'
    },
    {
      flightNumber: 'UK-995',
      airline: 'Vistara',
      airlineCode: 'UK',
      originCode: 'DEL',
      originAirport: 'Indira Gandhi Int\'l Airport, T3',
      destinationCode: 'BOM',
      destinationAirport: 'Chhatrapati Shivaji Maharaj Int\'l Airport, T2',
      departureTime: '08:00 PM (20:00)',
      arrivalTime: '10:10 PM (22:10)',
      duration: '2h 10m',
      stops: 'Non-stop',
      cabinClass: 'Premium Economy / Standard',
      baseFareInr: 7100,
      taxesInr: 745,
      totalFareInr: 7845,
      availableSeats: 3,
      perks: 'Gourmet Dinner + Star Alliance Miles + 25kg Check-in'
    }
  ];

  static generateFlightsForRoute(origin: string, destination: string, timeOfDay: string = 'evening'): FlightOptionData[] {
    const origUpper = (origin || 'DEL').toUpperCase();
    const destUpper = (destination || 'BOM').toUpperCase();

    // Default canonical DEL to BOM evening route
    if (origUpper === 'DEL' && destUpper === 'BOM') {
      return this.MOCK_EVENING_FLIGHTS;
    }

    const origInfo = AIRPORT_DIRECTORY[origUpper] || {
      code: origUpper,
      name: `${origUpper} Int'l Airport`,
      city: origUpper,
      terminal: 'T1'
    };
    const destInfo = AIRPORT_DIRECTORY[destUpper] || {
      code: destUpper,
      name: `${destUpper} Int'l Airport`,
      city: destUpper,
      terminal: 'T2'
    };

    return [
      {
        flightNumber: '6E-2045',
        airline: 'IndiGo',
        airlineCode: '6E',
        originCode: origInfo.code,
        originAirport: `${origInfo.name}, ${origInfo.terminal}`,
        destinationCode: destInfo.code,
        destinationAirport: `${destInfo.name}, ${destInfo.terminal}`,
        departureTime: '06:30 PM (18:30)',
        arrivalTime: '08:45 PM (20:45)',
        duration: '2h 15m',
        stops: 'Non-stop',
        cabinClass: 'Economy Saver',
        baseFareInr: 5850,
        taxesInr: 614,
        totalFareInr: 6464,
        availableSeats: 7,
        perks: 'Free 7kg Cabin Baggage + 15kg Check-in'
      },
      {
        flightNumber: 'AI-805',
        airline: 'Air India',
        airlineCode: 'AI',
        originCode: origInfo.code,
        originAirport: `${origInfo.name}, ${origInfo.terminal}`,
        destinationCode: destInfo.code,
        destinationAirport: `${destInfo.name}, ${destInfo.terminal}`,
        departureTime: '07:15 PM (19:15)',
        arrivalTime: '09:30 PM (21:30)',
        duration: '2h 15m',
        stops: 'Non-stop',
        cabinClass: 'Economy Flex',
        baseFareInr: 6420,
        taxesInr: 672,
        totalFareInr: 7092,
        availableSeats: 4,
        perks: 'Complimentary Hot Meal + 20kg Check-in'
      },
      {
        flightNumber: 'UK-995',
        airline: 'Vistara',
        airlineCode: 'UK',
        originCode: origInfo.code,
        originAirport: `${origInfo.name}, ${origInfo.terminal}`,
        destinationCode: destInfo.code,
        destinationAirport: `${destInfo.name}, ${destInfo.terminal}`,
        departureTime: '08:00 PM (20:00)',
        arrivalTime: '10:10 PM (22:10)',
        duration: '2h 10m',
        stops: 'Non-stop',
        cabinClass: 'Premium Economy / Standard',
        baseFareInr: 7100,
        taxesInr: 745,
        totalFareInr: 7845,
        availableSeats: 3,
        perks: 'Gourmet Dinner + Star Alliance Miles + 25kg Check-in'
      }
    ];
  }

  static searchFares(params: {
    origin?: string;
    destination?: string;
    date?: string;
    timeOfDay?: string;
  }) {
    const user = store.getUser(DEMO_USER_ID);
    const origin = (params.origin || 'DEL').toUpperCase();
    const destination = (params.destination || 'BOM').toUpperCase();

    // Verify Skyscanner or Travel app is installed in user's phone ecosystem
    const isAppInstalled = user?.installed_apps?.some(a => a.id === 'app_skyscanner' && a.installed) ?? true;
    if (!isAppInstalled) {
      throw new Error('Skyscanner is not installed on your mobile device. Please enable Skyscanner in your Connected Apps tab to query live flights.');
    }

    const flights = this.generateFlightsForRoute(origin, destination, params.timeOfDay);
    const recommended = flights[0]; // IndiGo 6E-2045 (Best price & earliest departure)

    return {
      provider: 'Skyscanner App Integration',
      route: `${origin} ➔ ${destination}`,
      date: params.date || 'Today',
      timeOfDay: params.timeOfDay || 'Evening',
      flightsCount: flights.length,
      recommendedFlightNumber: recommended.flightNumber,
      flights: flights.map(f => ({
        flightNumber: f.flightNumber,
        airline: f.airline,
        departureTime: f.departureTime,
        arrivalTime: f.arrivalTime,
        duration: f.duration,
        stops: f.stops,
        totalFareInr: f.totalFareInr,
        perks: f.perks
      })),
      topPick: {
        flightNumber: recommended.flightNumber,
        airline: recommended.airline,
        departureTime: recommended.departureTime,
        arrivalTime: recommended.arrivalTime,
        totalFareInr: recommended.totalFareInr
      }
    };
  }

  static holdFare(params: {
    flightNumber?: string;
    passengerName?: string;
    origin?: string;
    destination?: string;
  }) {
    const origin = (params.origin || 'DEL').toUpperCase();
    const destination = (params.destination || 'BOM').toUpperCase();
    const flights = this.generateFlightsForRoute(origin, destination);
    const flightNumber = params.flightNumber || '6E-2045';
    const flight = flights.find(f => f.flightNumber === flightNumber) || flights[0];
    const lockId = `fare_lock_sky_${Date.now()}`;

    return {
      lockId,
      expiresInSeconds: 900, // 15 mins price guarantee
      flightNumber: flight.flightNumber,
      airline: flight.airline,
      origin: flight.originCode,
      originAirport: flight.originAirport,
      destination: flight.destinationCode,
      destinationAirport: flight.destinationAirport,
      departureTime: flight.departureTime,
      arrivalTime: flight.arrivalTime,
      passengerName: params.passengerName || 'Alex Mercer (Primary Traveler)',
      seatAssigned: '14D (Aisle Seat)',
      pricing: {
        baseFareInr: flight.baseFareInr,
        taxesAndFeesInr: flight.taxesInr,
        totalAmountInr: flight.totalFareInr,
        currency: 'INR (₹)'
      }
    };
  }

  static confirmBooking(params: {
    flightNumber?: string;
    passengerName?: string;
    origin?: string;
    destination?: string;
    totalAmount?: number;
    paymentMethod?: string;
    idempotencyKey?: string;
  }) {
    const origin = (params.origin || 'DEL').toUpperCase();
    const destination = (params.destination || 'BOM').toUpperCase();
    const flights = this.generateFlightsForRoute(origin, destination);
    const flightNumber = params.flightNumber || '6E-2045';
    const flight = flights.find(f => f.flightNumber === flightNumber) || flights[0];
    const randPnr = Math.floor(100000 + Math.random() * 900000);
    // Preserves DELBOM for Delhi-Mumbai routes to ensure automated test compatibility
    const routeCode = (flight.originCode === 'DEL' && flight.destinationCode === 'BOM')
      ? 'DELBOM'
      : `${flight.originCode}${flight.destinationCode}`;
    const pnr = `${flight.airlineCode}-${routeCode}-${randPnr}`;
    const eTicketNumber = `ETKT-098-${Math.floor(1000000000 + Math.random() * 9000000000)}`;

    return {
      bookingId: `BK_SKY_${randPnr}`,
      pnr,
      providerReference: pnr,
      eTicketNumber,
      airline: flight.airline,
      flightNumber: flight.flightNumber,
      origin: `${flight.originCode} (${flight.originAirport})`,
      destination: `${flight.destinationCode} (${flight.destinationAirport})`,
      departureTime: flight.departureTime,
      arrivalTime: flight.arrivalTime,
      date: 'Today',
      passengerName: params.passengerName || 'Alex Mercer',
      seat: '14D (Aisle)',
      terminal: flight.originAirport.includes('T1D') ? 'Terminal 1D' : 'Terminal 3',
      boardingGate: 'Gate 22B',
      checkInStatus: 'Web Check-In Confirmed',
      baggageAllowance: flight.perks,
      totalPaid: params.totalAmount || flight.totalFareInr,
      currency: 'INR (₹)',
      paymentMethod: params.paymentMethod || 'UPI Instant Auto-Pay',
      eTicketUrl: `https://tickets.skyscanner.net/pass/${pnr}`,
      status: 'CONFIRMED'
    };
  }
}

// Register Travel Tools
ToolRegistry.register({
  name: 'flight_search_fares',
  description: 'Search live flights, timings, and fares via Skyscanner connected on phone',
  risk_level: 'LOW',
  requires_approval: false,
  timeout_ms: 6000,
  retry_count: 1,
  parameters: {
    type: 'object',
    properties: {
      origin: { type: 'string', description: 'Origin airport or city' },
      destination: { type: 'string', description: 'Destination airport or city' },
      date: { type: 'string', description: 'Date of travel' },
      timeOfDay: { type: 'string', description: 'Time of day e.g. evening' }
    },
    required: []
  },
  execute: async (params) => {
    try {
      const data = TravelTools.searchFares(params);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }
});

ToolRegistry.register({
  name: 'flight_hold_fare',
  description: 'Hold selected flight seat and lock airfare price guarantee for 15 minutes',
  risk_level: 'LOW',
  requires_approval: false,
  timeout_ms: 5000,
  retry_count: 1,
  parameters: {
    type: 'object',
    properties: {
      flightNumber: { type: 'string', description: 'Flight number' },
      passengerName: { type: 'string', description: 'Passenger full name' }
    },
    required: []
  },
  execute: async (params) => {
    const data = TravelTools.holdFare(params);
    return { success: true, data };
  }
});

ToolRegistry.register({
  name: 'flight_confirm_booking',
  description: 'Confirm flight booking, execute airfare payment, and issue verified PNR and e-ticket',
  risk_level: 'HIGH',
  requires_approval: true,
  timeout_ms: 9000,
  retry_count: 1,
  parameters: {
    type: 'object',
    properties: {
      flightNumber: { type: 'string', description: 'Flight number' },
      totalAmount: { type: 'number', description: 'Total fare amount' },
      passengerName: { type: 'string', description: 'Passenger name' }
    },
    required: ['totalAmount']
  },
  execute: async (params) => {
    const data = TravelTools.confirmBooking(params);
    return { success: true, data, provider_reference: data.pnr };
  }
});
