// Project Orbit — Dynamic Real-Time UPI QR Code & Payment Link Generator
// Implements NPCI Unified Payments Interface (UPI) Deep-Linking Standard

import QRCode from 'qrcode';

export interface UPIPaymentDetails {
  vpa: string; // e.g. "orbitpay@icici" or "bms@axis"
  payeeName: string; // e.g. "BookMyShow"
  amount: number; // e.g. 913
  currency: string; // "INR"
  transactionRef: string; // e.g. "BMS-918234"
  note: string; // e.g. "Interstellar 4PM Gold Class"
  upiUri: string; // "upi://pay?..."
  qrDataUrl: string; // "data:image/png;base64,..."
}

export class UPIPaymentEngine {
  private static DEFAULT_VPA = 'orbitpay@icici';
  private static DEFAULT_PAYEE = 'Project Orbit Autonomous Gateway';

  /**
   * Generates a dynamic scannable UPI URI and base64 QR Code image
   */
  static async generateUPIPayment(params: {
    amount: number;
    transactionRef: string;
    note: string;
    vpa?: string;
    payeeName?: string;
  }): Promise<UPIPaymentDetails> {
    const vpa = params.vpa || this.DEFAULT_VPA;
    const payeeName = params.payeeName || this.DEFAULT_PAYEE;
    const amount = params.amount;
    const currency = 'INR';
    const transactionRef = params.transactionRef;
    const note = params.note;

    // Standard NPCI UPI URI Specification
    // upi://pay?pa={vpa}&pn={payee}&am={amount}&cu=INR&tn={note}&tr={ref}
    const upiUri = `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(
      payeeName
    )}&am=${amount.toFixed(2)}&cu=${currency}&tn=${encodeURIComponent(note)}&tr=${encodeURIComponent(
      transactionRef
    )}`;

    // Generate crisp QR code data URL (offline, instantaneous)
    let qrDataUrl = '';
    try {
      qrDataUrl = await QRCode.toDataURL(upiUri, {
        errorCorrectionLevel: 'M',
        margin: 1,
        width: 256,
        color: {
          dark: '#0f172a',
          light: '#ffffff'
        }
      });
    } catch (err) {
      console.warn('Failed to generate QR data URL:', err);
    }

    return {
      vpa,
      payeeName,
      amount,
      currency,
      transactionRef,
      note,
      upiUri,
      qrDataUrl
    };
  }
}
