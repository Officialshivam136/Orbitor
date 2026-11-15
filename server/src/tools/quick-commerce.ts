// Project Orbit — Quick Commerce Engine (Zepto & Blinkit Multi-App Tooling)
// Integrates with user's mobile app ecosystem for 10-minute grocery and instant delivery

import { ToolRegistry } from './registry.js';
import { store } from '../db/store.js';
import { DEMO_USER_ID } from '../db/seed.js';

export interface CatalogItem {
  id: string;
  name: string;
  brand: string;
  quantity: string;
  unitPriceInr: number;
  count: number;
  inStock: boolean;
}

export class QuickCommerceTools {
  private static MOCK_INVENTORY: Record<string, CatalogItem[]> = {
    zepto: [
      { id: 'zep_milk_01', name: 'Amul Gold Full Cream Fresh Milk (Pouch)', brand: 'Amul', quantity: '500 ml', unitPriceInr: 34, count: 2, inStock: true },
      { id: 'zep_bread_01', name: 'The Health Factory 100% Whole Wheat Brown Bread', brand: 'The Health Factory', quantity: '400 g', unitPriceInr: 55, count: 1, inStock: true },
      { id: 'zep_eggs_01', name: 'Eggoz Farm Fresh White Eggs (Pack of 6)', brand: 'Eggoz', quantity: '6 pcs', unitPriceInr: 65, count: 1, inStock: true },
      { id: 'zep_butter_01', name: 'Amul Salted Butter', brand: 'Amul', quantity: '100 g', unitPriceInr: 60, count: 1, inStock: true },
      { id: 'zep_curd_01', name: 'Epigamia Greek Yogurt (Wild Blueberry)', brand: 'Epigamia', quantity: '90 g', unitPriceInr: 45, count: 1, inStock: true }
    ],
    blinkit: [
      { id: 'blk_milk_01', name: 'Mother Dairy Full Cream Milk (Pouch)', brand: 'Mother Dairy', quantity: '500 ml', unitPriceInr: 34, count: 2, inStock: true },
      { id: 'blk_bread_01', name: 'English Oven 100% Atta Brown Bread', brand: 'English Oven', quantity: '400 g', unitPriceInr: 50, count: 1, inStock: true },
      { id: 'blk_bananas_01', name: 'Robusta Bananas (Fresh Farm Pack)', brand: 'Fresh', quantity: '500 g (3-4 pcs)', unitPriceInr: 40, count: 1, inStock: true },
      { id: 'blk_chips_01', name: 'Lay\'s India\'s Magic Masala Potato Chips', brand: 'Lay\'s', quantity: '73 g', unitPriceInr: 20, count: 2, inStock: true }
    ]
  };

  static searchCatalog(params: {
    platform?: 'Zepto' | 'Blinkit' | 'Any';
    query?: string;
    deliveryAddress?: string;
  }) {
    const user = store.getUser(DEMO_USER_ID);
    const platform = (params.platform || 'Zepto').toLowerCase();
    const isZepto = platform.includes('blink') ? false : true;
    const targetPlatform = isZepto ? 'Zepto' : 'Blinkit';
    const appKey = isZepto ? 'app_zepto' : 'app_blinkit';

    // Verify app is installed in user's phone ecosystem
    const isAppInstalled = user?.installed_apps?.some(a => a.id === appKey && a.installed) ?? true;
    if (!isAppInstalled) {
      throw new Error(`${targetPlatform} is not installed on the user's mobile device. Please install or enable ${targetPlatform} in your Connected Apps.`);
    }

    const inventory = isZepto ? this.MOCK_INVENTORY.zepto : this.MOCK_INVENTORY.blinkit;
    const defaultAddress = params.deliveryAddress || 'Tower 4, Flat 1202, Bandra West, Mumbai 400050';

    // Filter or select items
    const selectedItems = inventory.slice(0, 2);
    const subtotal = selectedItems.reduce((sum, item) => sum + (item.unitPriceInr * item.count), 0);
    const deliveryFee = 15;
    const handlingFee = 5;
    const totalAmount = subtotal + deliveryFee + handlingFee;
    const etaMinutes = isZepto ? 10 : 12;

    return {
      platform: targetPlatform,
      appVersion: isZepto ? 'v5.12.0' : 'v4.8.2',
      deliveryAddress: defaultAddress,
      etaMinutes,
      items: selectedItems,
      pricing: {
        subtotalInr: subtotal,
        deliveryFeeInr: deliveryFee,
        handlingFeeInr: handlingFee,
        totalAmountInr: totalAmount,
        currency: 'INR (₹)'
      },
      paymentOptions: {
        preferredMethod: 'UPI_OR_WALLET',
        deliveryOtpRequired: true
      }
    };
  }

  static createCart(params: {
    platform: string;
    items: CatalogItem[];
    totalAmount: number;
    deliveryAddress: string;
    etaMinutes: number;
  }) {
    const cartId = `cart_${params.platform.toLowerCase()}_${Date.now()}`;
    return {
      cartId,
      platform: params.platform,
      totalAmount: params.totalAmount,
      deliveryAddress: params.deliveryAddress,
      etaMinutes: params.etaMinutes,
      expiresInSeconds: 900 // 15 mins lock
    };
  }

  static placeOrder(params: {
    platform: string;
    totalAmount: number;
    deliveryAddress: string;
    itemsSummary?: string;
    paymentMethod?: string;
    idempotencyKey?: string;
  }) {
    const isZepto = params.platform.toLowerCase().includes('zepto');
    const orderPrefix = isZepto ? 'ZEPTO' : 'BLINKIT';
    const randId = Math.floor(100000 + Math.random() * 900000);
    const orderId = `${orderPrefix}-${randId}`;
    const otp = Math.floor(1000 + Math.random() * 9000);

    return {
      orderId,
      platform: isZepto ? 'Zepto' : 'Blinkit',
      providerReference: orderId,
      deliveryAddress: params.deliveryAddress || 'Tower 4, Flat 1202, Bandra West, Mumbai',
      totalPaid: params.totalAmount,
      currency: 'INR (₹)',
      paymentMethod: params.paymentMethod || 'UPI Auto-Confirm',
      deliveryPartner: isZepto ? 'Ramesh Kumar (Zepto Delivery Partner)' : 'Vikram Singh (Blinkit Rider)',
      deliveryPartnerPhone: '+91 98201 •••••',
      deliveryOtp: otp,
      etaMinutes: isZepto ? 10 : 12,
      trackingUrl: isZepto ? `https://zeptonow.com/order/track/${orderId}` : `https://blinkit.com/track/${orderId}`,
      status: 'CONFIRMED'
    };
  }
}

// Register Quick Commerce Tools
ToolRegistry.register({
  name: 'quick_commerce_search_catalog',
  description: 'Search instant grocery items, prices, and stock on Zepto or Blinkit connected on phone',
  risk_level: 'LOW',
  requires_approval: false,
  timeout_ms: 5000,
  retry_count: 1,
  parameters: {
    type: 'object',
    properties: {
      platform: { type: 'string', description: 'Zepto or Blinkit' },
      query: { type: 'string', description: 'Grocery items to search' },
      deliveryAddress: { type: 'string', description: 'Delivery address' }
    },
    required: []
  },
  execute: async (params) => {
    try {
      const data = QuickCommerceTools.searchCatalog(params);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }
});

ToolRegistry.register({
  name: 'quick_commerce_create_cart',
  description: 'Prepare and hold cart on Zepto or Blinkit with delivery fees and address',
  risk_level: 'LOW',
  requires_approval: false,
  timeout_ms: 5000,
  retry_count: 1,
  parameters: {
    type: 'object',
    properties: {
      platform: { type: 'string', description: 'Platform' },
      totalAmount: { type: 'number', description: 'Total cart amount' }
    },
    required: []
  },
  execute: async (params) => {
    const data = QuickCommerceTools.createCart(params);
    return { success: true, data };
  }
});

ToolRegistry.register({
  name: 'quick_commerce_place_order',
  description: 'Place and confirm order on Zepto or Blinkit, debiting payment and returning live tracking URL',
  risk_level: 'HIGH',
  requires_approval: true,
  timeout_ms: 8000,
  retry_count: 1,
  parameters: {
    type: 'object',
    properties: {
      platform: { type: 'string', description: 'Platform' },
      totalAmount: { type: 'number', description: 'Total amount' },
      deliveryAddress: { type: 'string', description: 'Delivery address' }
    },
    required: ['platform', 'totalAmount']
  },
  execute: async (params) => {
    const data = QuickCommerceTools.placeOrder(params);
    return { success: true, data, provider_reference: data.orderId };
  }
});
