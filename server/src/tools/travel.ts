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
      throw new Error('Skyscanner is not installed on the user\'s mobile device. Please install or enable Skyscanner in your Connected Apps.');
    }

    const flights = this.MOCK_EVENING_FLIGHTS;
    const recommended = flights[0]; // IndiGo 6E-2045 (Best price & earliest evening departure)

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
    const flightNumber = params.flightNumber || '6E-2045';
    const flight = this.MOCK_EVENING_FLIGHTS.find(f => f.flightNumber === flightNumber) || this.MOCK_EVENING_FLIGHTS[0];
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
    totalAmount: number;
    paymentMethod?: string;
    idempotencyKey?: string;
  }) {
    const flightNumber = params.flightNumber || '6E-2045';
    const flight = this.MOCK_EVENING_FLIGHTS.find(f => f.flightNumber === flightNumber) || this.MOCK_EVENING_FLIGHTS[0];
    const randPnr = Math.floor(100000 + Math.random() * 900000);
    const pnr = `${flight.airlineCode}-DELBOM-${randPnr}`;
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
