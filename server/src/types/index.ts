// Project Orbit — PRD Data Models and Domain Types

export type UserStatus = 'ACTIVE' | 'PAUSED' | 'REVOKED' | 'ONBOARDING';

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

export interface User {
  id: string;
  phone_hash: string;
  phone_masked: string;
  locale: string;
  timezone: string;
  status: UserStatus;
  wallet_balance_inr?: number; // BookMyShow / Quick Pay wallet balance
  installed_apps?: InstalledApp[];
  created_at: string;
  updated_at: string;
}

export interface Workspace {
  id: string;
  owner_user_id: string;
  plan: 'FREE_PILOT' | 'PRO';
  settings: {
    quiet_hours_enabled: boolean;
    quiet_hours_start: string; // e.g. "22:00"
    quiet_hours_end: string;   // e.g. "08:00"
    notifications_enabled: boolean;
    require_approval_all_external: boolean;
  };
  created_at: string;
}

export type IntegrationProvider = 'google_workspace' | 'whatsapp';

export interface Integration {
  id: string;
  user_id: string;
  provider: IntegrationProvider;
  scopes: string[];
  token_ref: string; // Token reference only; raw secret stored outside app DB
  status: 'CONNECTED' | 'DISCONNECTED' | 'EXPIRED' | 'REVOKED';
  connected_at: string;
  expires_at?: string;
  account_email?: string;
}

export type ChannelType = 'whatsapp' | 'web_simulator';

export interface Conversation {
  id: string;
  user_id: string;
  channel: ChannelType;
  external_thread_id: string; // WhatsApp sender phone number or simulator session ID
  last_interaction_at: string;
}

export type MessageDirection = 'INBOUND' | 'OUTBOUND';
export type MessageType = 'TEXT' | 'INTERACTIVE_BUTTONS' | 'INTERACTIVE_LIST' | 'UPI_PAYMENT_REQUEST' | 'FILE' | 'STATUS_NOTIFICATION';

export interface Message {
  id: string;
  conversation_id: string;
  direction: MessageDirection;
  type: MessageType;
  content: string;
  content_ref?: string;
  metadata?: {
    whatsapp_message_id?: string;
    action_type?: string;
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
    file_type?: string;
    quick_chips?: string[];
  };
  timestamp: string;
}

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

export type ApprovalDecision = 'PENDING' | 'APPROVED' | 'DENIED' | 'EXPIRED' | 'CANCELLED';

export interface ActionPreview {
  action_type:
    | 'EMAIL_SEND'
    | 'CALENDAR_CREATE'
    | 'REMINDER_CREATE'
    | 'MEMORY_DELETE'
    | 'DATA_PURGE'
    | 'MOVIE_TICKET_PURCHASE'
    | 'PAYMENT_GATEWAY_CHARGE'
    | 'QUICK_COMMERCE_ORDER'
    | 'FLIGHT_BOOKING';
  title: string;
  summary: string;
  recipient_or_target?: string;
  details: Record<string, any>;
  warning?: string;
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

export interface MovieShow {
  id: string;
  movie_title: string;
  cinema_name: string;
  cinema_location: string;
  show_time: string;
  language: string;
  format: string;
  available_tiers: Array<{
    tier_name: string;
    price_inr: number;
    available_seats: string[];
  }>;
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

export interface Approval {
  id: string;
  task_id: string;
  task_step_id: string;
  user_id: string;
  payload_hash: string; // SHA-256 hash of immutable canonical JSON
  action_preview: ActionPreview;
  canonical_payload: Record<string, any>;
  nonce: string; // One-time use nonce
  expires_at: string;
  decision: ApprovalDecision;
  decision_at?: string;
  used: boolean;
  used_at?: string;
  decided_by_channel?: ChannelType;
}

export interface MemoryItem {
  id: string;
  user_id: string;
  category: 'PREFERENCE' | 'CONTACT' | 'CONSTRAINT' | 'NOTE';
  key: string;
  value: string;
  source: 'USER_EXPLICIT' | 'CONVERSATION_INFERRED';
  consent: boolean;
  created_at: string;
  expires_at?: string;
}

export type AuditActor = 'USER' | 'AGENT' | 'SYSTEM' | 'APPROVAL_GATEWAY';

export interface AuditEvent {
  id: string;
  user_id: string;
  task_id?: string;
  correlation_id?: string;
  actor: AuditActor;
  action: string;
  tool?: string;
  approval_id?: string;
  status: 'SUCCESS' | 'WARNING' | 'FAILED' | 'BLOCKED';
  payload_summary: string;
  provider_reference?: string;
  security_flag?: string;
  timestamp: string;
}

export type ReminderStatus = 'PENDING' | 'SNOOZED' | 'DELIVERED' | 'CANCELLED';

export interface Reminder {
  id: string;
  user_id: string;
  text: string;
  due_at: string; // ISO string
  timezone: string;
  status: ReminderStatus;
  snoozed_until?: string;
  delivered_at?: string;
  created_at: string;
}

export interface WebhookEventLog {
  id: string;
  event_id: string; // Idempotency key from provider
  channel: ChannelType;
  raw_payload: any;
  received_at: string;
  processed: boolean;
  status: 'PROCESSED' | 'DUPLICATE_IGNORED' | 'SIGNATURE_INVALID' | 'FAILED';
}
