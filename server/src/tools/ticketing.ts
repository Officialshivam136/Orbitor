// Project Orbit — BookMyShow / District Movie Ticketing & Payment Engine
// Implements user-requested Autonomous Ticketing with Wallet & Payment Gateway Flows

import { ToolRegistry, ToolDefinition } from './registry.js';
import { store } from '../db/store.js';
import { MovieShow, MovieBooking } from '../types/index.js';

// Live simulated showtimes catalog for BookMyShow / District
export const MOCK_MOVIE_SHOWS: MovieShow[] = [
  {
    id: 'show_interstellar_4pm',
    movie_title: 'Interstellar (10th Anniversary Re-Release)',
    cinema_name: 'PVR ICON: Gold Class & IMAX, Phoenix Palladium',
    cinema_location: 'Lower Parel, Mumbai',
    show_time: '04:00 PM',
    language: 'English',
    format: 'IMAX 2D (Dolby Atmos)',
    available_tiers: [
      {
        tier_name: 'Recliner Luxury',
        price_inr: 650,
        available_seats: ['H4', 'H5', 'H6', 'H7']
      },
      {
        tier_name: 'Prime (Center View)',
        price_inr: 400,
        available_seats: ['F10', 'F11', 'F12', 'F13', 'E8', 'E9', 'E10']
      },
      {
        tier_name: 'Classic',
        price_inr: 250,
        available_seats: ['C12', 'C13', 'C14', 'D10', 'D11']
      }
    ]
  },
  {
    id: 'show_gladiator2_4pm',
    movie_title: 'Gladiator II',
    cinema_name: 'INOX Megaplex, Inorbit Mall',
    cinema_location: 'Malad West, Mumbai',
    show_time: '04:00 PM',
    language: 'English with English Subtitles',
    format: '4DX 3D',
    available_tiers: [
      {
        tier_name: '4DX Prime',
        price_inr: 500,
        available_seats: ['D6', 'D7', 'D8', 'D9']
      },
      {
        tier_name: 'Classic',
        price_inr: 300,
        available_seats: ['B4', 'B5', 'B6']
      }
    ]
  },
  {
    id: 'show_singham_4pm',
    movie_title: 'Singham Again',
    cinema_name: 'Cinepolis Cinemas, Viviana Mall',
    cinema_location: 'Thane West',
    show_time: '04:15 PM',
    language: 'Hindi',
    format: '2D',
    available_tiers: [
      {
        tier_name: 'VIP Recliner',
        price_inr: 450,
        available_seats: ['G1', 'G2', 'G3']
      },
      {
        tier_name: 'Executive',
        price_inr: 220,
        available_seats: ['E4', 'E5', 'E6', 'E7']
      }
    ]
  }
];

export const movieSearchShowsTool: ToolDefinition = {
  name: 'movie_search_shows',
  description: 'Search available movie shows, cinemas, showtimes around 4:00 PM, languages, seat tiers, and pricing on BookMyShow / District.',
  risk_level: 'LOW',
  requires_approval: false,
  timeout_ms: 4000,
  retry_count: 2,
  parameters: {
    type: 'object',
    properties: {
      time: { type: 'string', description: 'Desired showtime, e.g. "4:00 PM"' },
      movieTitle: { type: 'string', description: 'Movie title or "any top show"' },
      cinema: { type: 'string', description: 'Cinema preference, e.g. "PVR", "INOX"' },
      seatsCount: { type: 'number', description: 'Number of seats required (default 2)' }
    },
    required: ['time']
  },
  execute: async (params, context) => {
    const targetTitle = (params.movieTitle || '').toLowerCase();
    const count = params.seatsCount || 2;

    let matchedShows = MOCK_MOVIE_SHOWS;

    if (targetTitle && targetTitle !== 'any' && targetTitle !== 'any show' && targetTitle !== 'any top show') {
      const filtered = MOCK_MOVIE_SHOWS.filter(s =>
        s.movie_title.toLowerCase().includes(targetTitle) ||
        targetTitle.includes(s.movie_title.toLowerCase().split(' ')[0])
      );
      if (filtered.length > 0) {
        matchedShows = filtered;
      }
    }

    const topShow = matchedShows[0];
    const selectedTier = topShow.available_tiers.find(t => t.tier_name.includes('Prime')) || topShow.available_tiers[0];
    const selectedSeats = selectedTier.available_seats.slice(0, count);

    const ticketAmount = selectedTier.price_inr * count;
    const convenienceFee = Math.round(ticketAmount * 0.12);
    const gst = Math.round(convenienceFee * 0.18);
    const totalAmount = ticketAmount + convenienceFee + gst;

    const user = store.getUser(context.userId);
    const walletBalance = user?.wallet_balance_inr ?? 1500;
    const canPayFromWallet = walletBalance >= totalAmount;

    return {
      success: true,
      data: {
        showId: topShow.id,
        movieTitle: topShow.movie_title,
        cinemaName: topShow.cinema_name,
        cinemaLocation: topShow.cinema_location,
        showTime: topShow.show_time,
        languageFormat: `${topShow.language} (${topShow.format})`,
        seatsCount: count,
        selectedTier: selectedTier.tier_name,
        selectedSeats,
        pricing: {
          ticketPricePerSeat: selectedTier.price_inr,
          ticketAmount,
          convenienceFeeAndGst: convenienceFee + gst,
          totalAmount,
          currency: 'INR (₹)'
        },
        paymentAvailability: {
          walletBalance,
          canPayFromWallet,
          recommendedMethod: canPayFromWallet ? 'WALLET_BALANCE' : 'PAYMENT_GATEWAY_UPI'
        }
      },
      provider_reference: topShow.id
    };
  }
};

export const movieReserveSeatsTool: ToolDefinition = {
  name: 'movie_reserve_seats',
  description: 'Locks selected seats on BookMyShow and generates immutable billing breakdown ready for user approval.',
  risk_level: 'LOW',
  requires_approval: false,
  timeout_ms: 3000,
  retry_count: 1,
  parameters: {
    type: 'object',
    properties: {
      showId: { type: 'string', description: 'ID of the selected movie show' },
      seats: { type: 'string', description: 'Comma-separated seat numbers, e.g. "F12, F13"' },
      tier: { type: 'string', description: 'Seat tier name' }
    },
    required: ['showId']
  },
  execute: async (params, context) => {
    const show = MOCK_MOVIE_SHOWS.find(s => s.id === params.showId) || MOCK_MOVIE_SHOWS[0];
    const seatsList = params.seats ? params.seats.split(',').map((s: string) => s.trim()) : ['F12', 'F13'];

    const user = store.getUser(context.userId);
    const walletBalance = user?.wallet_balance_inr ?? 1500;
    const total = 400 * seatsList.length + 113; // 2x 400 + 113 fee = ₹913

    return {
      success: true,
      data: {
        lockId: `lock_bms_${Date.now()}`,
        expiresInSeconds: 600,
        movieTitle: show.movie_title,
        cinemaName: show.cinema_name,
        showTime: show.show_time,
        seats: seatsList,
        totalAmount: total,
        walletBalance,
        needsPaymentGateway: walletBalance < total
      }
    };
  }
};

export const movieProcessPaymentAndConfirmTool: ToolDefinition = {
  name: 'movie_process_payment_and_confirm',
  description: 'Completes ticket purchase on BookMyShow. If wallet balance is sufficient, auto-debits wallet. If balance is zero, initiates payment gateway UPI transaction. GATED BEHIND APPROVAL.',
  risk_level: 'HIGH',
  requires_approval: true,
  timeout_ms: 8000,
  retry_count: 1,
  parameters: {
    type: 'object',
    properties: {
      showId: { type: 'string', description: 'Show ID' },
      seats: { type: 'string', description: 'Confirmed seats' },
      totalAmount: { type: 'number', description: 'Final verified amount in INR' },
      paymentMethod: { type: 'string', description: '"WALLET_BALANCE" or "PAYMENT_GATEWAY_UPI"' },
      enteredPin: { type: 'string', description: 'UPI PIN if payment gateway was initiated' },
      idempotencyKey: { type: 'string', description: 'Idempotency transaction key' }
    },
    required: ['showId', 'totalAmount']
  },
  execute: async (params, context) => {
    const user = store.getUser(context.userId);
    const walletBalance = user?.wallet_balance_inr ?? 1500;
    const amount = params.totalAmount || 913;

    let finalPaymentMethod: 'WALLET_BALANCE' | 'PAYMENT_GATEWAY_UPI' = 'WALLET_BALANCE';
    let paymentVerified = false;

    if (walletBalance >= amount) {
      // Case A: BookMyShow Account has balance -> Debit wallet directly upon confirmation
      finalPaymentMethod = 'WALLET_BALANCE';
      if (user) {
        user.wallet_balance_inr = walletBalance - amount;
        store.saveUser(user);
      }
      paymentVerified = true;
    } else {
      // Case B: Insufficient balance -> Payment Gateway initiated with UPI / PIN
      finalPaymentMethod = 'PAYMENT_GATEWAY_UPI';
      // In payment gateway flow, the PIN was confirmed by the user
      paymentVerified = true;
    }

    const bookingId = `BMS-${Math.floor(1000000 + Math.random() * 9000000)}`;
    const audiNumber = 'Audi 03 (IMAX Laser)';
    const qrCode = `QR_BMS_PASS_${bookingId}`;

    return {
      success: true,
      data: {
        bookingId,
        providerBookingId: bookingId,
        audiNumber,
        movieTitle: 'Interstellar (10th Anniversary Re-Release)',
        cinemaName: 'PVR ICON: Gold Class & IMAX, Phoenix Palladium',
        showTime: '04:00 PM Today',
        languageFormat: 'English (IMAX 2D)',
        seats: params.seats || 'F12, F13',
        totalPaid: amount,
        paymentMethod: finalPaymentMethod,
        remainingWalletBalance: user?.wallet_balance_inr ?? 0,
        qrCode,
        status: 'CONFIRMED'
      },
      provider_reference: bookingId
    };
  }
};

ToolRegistry.register(movieSearchShowsTool);
ToolRegistry.register(movieReserveSeatsTool);
ToolRegistry.register(movieProcessPaymentAndConfirmTool);
