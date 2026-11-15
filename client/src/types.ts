export type TaskStatus =
  | 'RECEIVED'
  | 'UNDERSTANDING'
  | 'NEEDS_INPUT'
  | 'PLANNED'
  | 'AWAITING_APPROVAL'
  | 'RUNNING'
  | 'COMPLETED'
  | 'PARTIAL'
  | 'FAILED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'DENIED'
  | 'EXPIRED'
  | 'CLOSED';

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface TaskStep {
  id: string;
  task_id: string;
  step_number: number;
  tool_name: string;
  description: string;
  risk_level: RiskLevel;
  requires_approval: boolean;
  input_params: Record<string, any>;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'SKIPPED';
  result?: Record<string, any>;
  provider_reference?: string;
  error_message?: string;
  started_at?: string;
  completed_at?: string;
}

export interface TaskPlan {
  summary: string;
  steps: Array<{
    step_number: number;
    tool_name: string;
    description: string;
    risk_level: RiskLevel;
    requires_approval: boolean;
    input_params: Record<string, any>;
  }>;
  risk: RiskLevel;
  side_effects: string[];
}

export interface Task {
  id: string;
  user_id: string;
  conversation_id: string;
  intent: string;
  intent_confidence: number;
  entities: Record<string, any>;
  status: TaskStatus;
  risk: RiskLevel;
  plan?: TaskPlan;
  steps: TaskStep[];
  current_step_index: number;
  correlation_id: string;
  failure_reason?: string;
  verification_details?: {
    provider_confirmed: boolean;
    provider_response_id?: string;
    verified_at?: string;
  };
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  direction: 'INBOUND' | 'OUTBOUND';
  type: 'TEXT' | 'INTERACTIVE_BUTTONS' | 'INTERACTIVE_LIST' | 'UPI_PAYMENT_REQUEST' | 'FILE' | 'STATUS_NOTIFICATION';
  content: string;
  metadata?: {
    whatsapp_message_id?: string;
    approval_id?: string;
    buttons?: Array<{ id: string; title: string }>;
    list?: {
      buttonText: string;
      title: string;
      sections: Array<{
        title: string;
        rows: Array<{ id: string; title: string; description?: string }>;
      }>;
    };
    upi_payment?: {
      vpa: string;
      payeeName: string;
      amount: number;
      currency: string;
      transactionRef: string;
      note: string;
      upiUri: string;
      qrSvgDataUri?: string;
    };
    file_name?: string;
    quick_chips?: string[];
  };
  timestamp: string;
}

export interface Approval {
  id: string;
  task_id: string;
  task_step_id: string;
  user_id: string;
  payload_hash: string;
  action_preview: {
    action_type: string;
    title: string;
    summary: string;
    recipient_or_target?: string;
    details: Record<string, any>;
    warning?: string;
  };
  canonical_payload: Record<string, any>;
  nonce: string;
  expires_at: string;
  decision: 'PENDING' | 'APPROVED' | 'DENIED' | 'EXPIRED' | 'CANCELLED';
  decision_at?: string;
  used: boolean;
  decided_by_channel?: string;
}

export interface MovieBooking {
  id: string;
  user_id: string;
  task_id: string;
  movie_title: string;
  cinema_name: string;
  audi_number: string;
  show_time: string;
  date: string;
  language_format: string;
  seats: string[];
  tier: string;
  ticket_amount_inr: number;
  convenience_fee_inr: number;
  total_amount_inr: number;
  payment_method: 'WALLET_BALANCE' | 'PAYMENT_GATEWAY_UPI';
  payment_status: 'PENDING_CONFIRMATION' | 'GATEWAY_PIN_REQUIRED' | 'PAID' | 'FAILED';
  provider_booking_id: string;
  qr_code_ref: string;
  created_at: string;
}

export interface Reminder {
  id: string;
  user_id: string;
  text: string;
  due_at: string;
  timezone: string;
  status: 'PENDING' | 'SNOOZED' | 'DELIVERED' | 'CANCELLED';
  snoozed_until?: string;
  delivered_at?: string;
  created_at: string;
}

export interface MemoryItem {
  id: string;
  user_id: string;
  category: 'PREFERENCE' | 'CONTACT' | 'CONSTRAINT' | 'NOTE';
  key: string;
  value: string;
  source: string;
  consent: boolean;
  created_at: string;
}

export interface Integration {
  id: string;
  user_id: string;
  provider: 'google_workspace' | 'whatsapp';
  scopes: string[];
  status: 'CONNECTED' | 'DISCONNECTED' | 'EXPIRED' | 'REVOKED';
  account_email?: string;
  connected_at: string;
}

export interface AuditEvent {
  id: string;
  user_id: string;
  task_id?: string;
  correlation_id?: string;
  actor: 'USER' | 'AGENT' | 'SYSTEM' | 'APPROVAL_GATEWAY';
  action: string;
  tool?: string;
  approval_id?: string;
  status: 'SUCCESS' | 'WARNING' | 'FAILED' | 'BLOCKED';
  payload_summary: string;
  provider_reference?: string;
  security_flag?: string;
  timestamp: string;
}

export interface TestResultItem {
  id: string;
  category: string;
  name: string;
  description: string;
  passed: boolean;
  durationMs: number;
  details: string;
}

export interface InstalledApp {
  id: string;
  name: string;
  category: 'QUICK_COMMERCE' | 'TRAVEL_FLIGHTS' | 'ENTERTAINMENT' | 'MOBILITY' | 'FOOD';
  installed: boolean;
  app_version?: string;
  icon_emoji: string;
  default_payment: 'WALLET' | 'UPI' | 'SAVED_CARD';
  linked_account?: string;
}

export interface QuickCommerceItem {
  id: string;
  name: string;
  brand: string;
  quantity: string;
  unit_price_inr: number;
  count: number;
  in_stock: boolean;
}

export interface QuickCommerceOrder {
  order_id: string;
  platform: 'Zepto' | 'Blinkit';
  items: QuickCommerceItem[];
  subtotal_inr: number;
  delivery_fee_inr: number;
  handling_fee_inr: number;
  total_amount_inr: number;
  delivery_address: string;
  eta_minutes: number;
  status: 'PLACED' | 'DISPATCHED' | 'DELIVERED';
  tracking_link: string;
}

export interface FlightOption {
  flight_number: string;
  airline: string;
  airline_code: string;
  origin: string;
  origin_city: string;
  destination: string;
  destination_city: string;
  departure_time: string;
  arrival_time: string;
  duration: string;
  stops: 'NON_STOP' | '1_STOP';
  price_inr: number;
  cabin_class: string;
  available_seats: number;
}

export interface FlightBooking {
  booking_id: string;
  pnr: string;
  airline: string;
  flight_number: string;
  origin: string;
  origin_city: string;
  destination: string;
  destination_city: string;
  date: string;
  departure_time: string;
  arrival_time: string;
  passenger_name: string;
  seat: string;
  terminal: string;
  gate?: string;
  fare_inr: number;
  taxes_fees_inr: number;
  total_amount_inr: number;
  status: 'CONFIRMED' | 'CHECKED_IN';
  e_ticket_url: string;
}

export interface OrbitConfig {
  geminiApiKeyMasked: string;
  hasGeminiKey: boolean;
  whatsappPhoneNumberId: string;
  whatsappVerifyToken: string;
  hasWhatsappToken: boolean;
  googleClientId: string;
  hasGoogleSecret: boolean;
  mode: 'SANDBOX_SIMULATOR' | 'PRODUCTION_CLOUD';
}
