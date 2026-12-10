// Auto-generated base + manual extensions for multi-tenant schema.
// Regenerate with: npx supabase gen types typescript --project-id <id> > types/database.ts

export type Json =
  | string | number | boolean | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole         = "superadmin" | "owner" | "brand" | "terminal";
export type PaymentMethod    = "cash" | "pos" | "transfer" | "mixed" | "credit";
/** How a customer pays an abono (customer_payments, 032). */
export type AbonoMethod      = "cash" | "pos" | "transfer";
/** Expense categories (expenses.category, 032). */
export type ExpenseCategory  = "alquiler" | "servicios" | "internet" | "sueldos" | "publicidad" | "transporte" | "mantenimiento" | "impuestos" | "insumos" | "envios" | "otros";
/** Kardex (031): tipos de movimiento de existencias. */
export type MoveKind = "inicial" | "entrada" | "venta" | "anulacion" | "ajuste" | "retiro" | "importacion";
/** Los que la app puede marcar al guardar un producto (venta y anulación los pone el servidor). */
export type ClientMoveKind = Exclude<MoveKind, "venta" | "anulacion">;
export type SettlementStatus = "pending" | "paid";
export type SettlementModel  = "commission" | "space_fee" | "both" | "none";
export type SettlementPeriod = "quincenal" | "mensual";
export type CurrencyCode     = "NIO" | "USD";
export type BrandPaymentType = "payout" | "fee_charge" | "fee_payment" | "shipping_charge";
export type BrandSalesVisibility = "daily" | "settlement";
export type DeliveryStatus = "pending" | "confirmed" | "returned" | "withdrawn";
export type VerticalType     = "colectivo" | "retail" | "restaurante";
export type ModuleId         = "pos" | "inventory" | "customers" | "cash" | "brands" | "settlements" | "restaurant" | "kitchen";
export type SaleSource       = "pos" | "restaurant";
export type TableStatus      = "free" | "occupied" | "bill_requested";
export type OrderStatus      = "open" | "paid" | "cancelled";
export type OrderType        = "dine_in" | "takeaway" | "delivery";
export type OrderItemStatus  = "pending" | "sent" | "preparing" | "ready" | "served" | "cancelled";
export type PrepStation      = "kitchen" | "bar";

export type SubscriptionPaymentMethod = "efectivo" | "transferencia" | "tarjeta" | "otro";
export type BillingStatus = "prueba" | "al_dia" | "por_vencer" | "gracia" | "vencido" | "suspendido" | "exento";

/** my_org_access(): the business's subscription state, readable even while it is blocked. */
export interface OrgAccess {
  org_id:         string;
  org_name:       string;
  vertical:       VerticalType;
  status:         BillingStatus;
  days_left:      number | null;
  is_open:        boolean;
  trial_ends_at:  string | null;
  paid_until:     string | null;
  grace_days:     number;
  monthly_fee:    number | null;
  currency:       CurrencyCode;
  sales_whatsapp: string | null;
  support_hours:  string;
  last_payment:   { amount: number; paid_at: string; period_start: string; period_end: string } | null;
}

/** admin_orgs_overview(): one row per business for the superadmin panel. */
export interface AdminOrgOverview {
  id:             string;
  name:           string;
  slug:           string;
  vertical:       VerticalType;
  created_at:     string;
  active:         boolean;
  billing_exempt: boolean;
  trial_ends_at:  string | null;
  paid_until:     string | null;
  monthly_fee:    number | null;
  currency:       CurrencyCode;
  owner_phone:    string | null;
  owner_name:     string | null;
  owner_email:    string | null;
  users:          number;
  status:         BillingStatus;
  days_left:      number | null;
  is_open:        boolean;
  last_activity:  string | null;
  sales_month:    number;
  sales_count:    number;
  menu_items:     number;
  dining_tables:  number;
  staff_with_pin: number;
  products:       number;
  paid_total:     number;
}

/** Snapshot of a modifier stored in order_items.modifiers */
export interface OrderItemModifier {
  id:          string;
  name:        string;
  price_delta: number;
}

/** Line of a printed kitchen ticket (snapshot taken when sent to the kitchen). */
export interface KitchenTicketItem {
  qty:       number;
  name:      string;
  modifiers: string[];
  notes:     string | null;
  station:   PrepStation;
}

/** Result of staff_login (PIN). On failure only { ok: false, error }. */
export type StaffLoginResult =
  | { ok: true; token: string; staff_member_id: string; name: string; position: string; permissions: string[] }
  | { ok: false; error: string };

/** Result of current_staff (null when there is no valid PIN session). */
export interface CurrentStaff {
  staff_member_id: string;
  name:            string;
  position:        string;
  permissions:     string[];
}

export type Database = {
  public: {
    Tables: {
      // ── organizations ──────────────────────────────────────
      organizations: {
        Row: {
          id:                 string;
          name:               string;
          slug:               string;
          currency:           CurrencyCode;
          settlement_model:   SettlementModel;
          settlement_period:  SettlementPeriod;
          exchange_rate:      number;
          vertical:           VerticalType;
          enabled_modules:    ModuleId[];
          timezone:           string;
          ticket_address:     string | null;
          ticket_phone:       string | null;
          ticket_tax_id:      string | null;
          ticket_footer:      string | null;
          active:             boolean;
          trial_ends_at:      string | null;
          paid_until:         string | null;
          billing_exempt:     boolean;
          monthly_fee:        number | null;
          owner_phone:        string | null;
          logo_url:           string | null;
          slogan:             string | null;
          brand_color:        string | null;
          menu_public:        boolean;
          ticket_show_logo:   boolean;
          ticket_paper:       58 | 80;
          ticket_header:      string | null;
          ticket_social:      string | null;
          ticket_tip_percent: number | null;
          ticket_show_qr:     boolean;
          terms_accepted_at:    string | null;
          terms_version:        string | null;
          contract_accepted_at: string | null;
          contract_version:     string | null;
          contract_accepted_by: string | null;
          transfer_accounts:  string[];
          card_fee_rate:      number;
          credit_enabled:     boolean;
          credit_days:        number;
          brand_sales_visibility: BrandSalesVisibility;
          created_at:         string;
        };
        Insert: {
          id?:                string;
          name:               string;
          slug:               string;
          currency?:          CurrencyCode;
          settlement_model?:  SettlementModel;
          settlement_period?: SettlementPeriod;
          exchange_rate?:     number;
          vertical?:          VerticalType;
          enabled_modules?:   ModuleId[];
          timezone?:          string;
          ticket_address?:    string | null;
          ticket_phone?:      string | null;
          ticket_tax_id?:     string | null;
          ticket_footer?:     string | null;
          active?:            boolean;
          trial_ends_at?:     string | null;
          paid_until?:        string | null;
          billing_exempt?:    boolean;
          monthly_fee?:       number | null;
          owner_phone?:       string | null;
          logo_url?:           string | null;
          slogan?:             string | null;
          brand_color?:        string | null;
          menu_public?:        boolean;
          ticket_show_logo?:   boolean;
          ticket_paper?:       58 | 80;
          ticket_header?:      string | null;
          ticket_social?:      string | null;
          ticket_tip_percent?: number | null;
          ticket_show_qr?:     boolean;
          terms_accepted_at?:    string | null;
          terms_version?:        string | null;
          contract_accepted_at?: string | null;
          contract_version?:     string | null;
          contract_accepted_by?: string | null;
          transfer_accounts?:  string[];
          card_fee_rate?:      number;
          credit_enabled?:     boolean;
          credit_days?:        number;
          brand_sales_visibility?: BrandSalesVisibility;
          created_at?:        string;
        };
        Update: {
          transfer_accounts?:  string[];
          card_fee_rate?:      number;
          credit_enabled?:     boolean;
          credit_days?:        number;
          brand_sales_visibility?: BrandSalesVisibility;
          id?:                string;
          name?:              string;
          slug?:              string;
          currency?:          CurrencyCode;
          settlement_model?:  SettlementModel;
          settlement_period?: SettlementPeriod;
          exchange_rate?:     number;
          vertical?:          VerticalType;
          enabled_modules?:   ModuleId[];
          timezone?:          string;
          ticket_address?:    string | null;
          ticket_phone?:      string | null;
          ticket_tax_id?:     string | null;
          ticket_footer?:     string | null;
          active?:            boolean;
          trial_ends_at?:     string | null;
          paid_until?:        string | null;
          billing_exempt?:    boolean;
          monthly_fee?:       number | null;
          owner_phone?:       string | null;
          logo_url?:           string | null;
          slogan?:             string | null;
          brand_color?:        string | null;
          menu_public?:        boolean;
          ticket_show_logo?:   boolean;
          ticket_paper?:       58 | 80;
          ticket_header?:      string | null;
          ticket_social?:      string | null;
          ticket_tip_percent?: number | null;
          ticket_show_qr?:     boolean;
          terms_accepted_at?:    string | null;
          terms_version?:        string | null;
          contract_accepted_at?: string | null;
          contract_version?:     string | null;
          contract_accepted_by?: string | null;
          created_at?:        string;
        };
        Relationships: [];
      };
      // ── profiles ────────────────────────────────────────────
      profiles: {
        Row: {
          id:              string;
          role:            UserRole;
          brand_id:        string | null;
          organization_id: string | null;    // null solo para superadmin
          full_name:       string | null;
          created_at:      string;
        };
        Insert: {
          id:               string;
          role?:            UserRole;
          brand_id?:        string | null;
          organization_id?: string | null;
          full_name?:       string | null;
          created_at?:      string;
        };
        Update: {
          id?:              string;
          role?:            UserRole;
          brand_id?:        string | null;
          organization_id?: string | null;
          full_name?:       string | null;
          created_at?:      string;
        };
        Relationships: [
          { foreignKeyName: "profiles_brand_id_fkey"; columns: ["brand_id"]; isOneToOne: false; referencedRelation: "brands"; referencedColumns: ["id"] },
          { foreignKeyName: "profiles_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
        ];
      };
      // ── brands ──────────────────────────────────────────────
      brands: {
        Row: {
          id:              string;
          organization_id: string;
          name:            string;
          contact_name:    string | null;
          phone:           string | null;
          email:           string | null;
          space_fee:       number;
          commission_rate: number;
          fee_day:         1 | 15;
          fee_mode:        "discount" | "separate";
          active:          boolean;
          created_at:      string;
        };
        Insert: {
          id?:              string;
          organization_id:  string;
          name:             string;
          contact_name?:    string | null;
          phone?:           string | null;
          email?:           string | null;
          space_fee?:       number;
          commission_rate?: number;
          fee_day?:         1 | 15;
          fee_mode?:        "discount" | "separate";
          active?:          boolean;
          created_at?:      string;
        };
        Update: {
          id?:              string;
          organization_id?: string;
          name?:            string;
          contact_name?:    string | null;
          phone?:           string | null;
          email?:           string | null;
          space_fee?:       number;
          commission_rate?: number;
          fee_day?:         1 | 15;
          fee_mode?:        "discount" | "separate";
          active?:          boolean;
          created_at?:      string;
        };
        Relationships: [
          { foreignKeyName: "brands_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
        ];
      };
      // ── products ────────────────────────────────────────────
      products: {
        Row: {
          id:                  string;
          organization_id:     string;
          brand_id:            string | null;
          code:                string;
          name:                string;
          description:         string | null;
          price:               number;
          cost:                number | null;
          stock_quantity:      number;
          low_stock_threshold: number;
          image_url:           string | null;
          active:              boolean;
          move_kind:           MoveKind | null;
          move_note:           string | null;
          move_cost:           number | null;
          created_at:          string;
          updated_at:          string;
        };
        Insert: {
          id?:                  string;
          organization_id:      string;
          brand_id:             string | null;
          code:                 string;
          name:                 string;
          description?:         string | null;
          price?:               number;
          cost?:                number | null;
          stock_quantity?:      number;
          low_stock_threshold?: number;
          image_url?:           string | null;
          active?:              boolean;
          /** Kardex (031): qué movimiento es este cambio de existencias; se borra al guardar. */
          move_kind?:           ClientMoveKind | null;
          move_note?:           string | null;
          move_cost?:           number | null;
          created_at?:          string;
          updated_at?:          string;
        };
        Update: {
          id?:                  string;
          organization_id?:     string;
          brand_id?:            string | null;
          code?:                string;
          name?:                string;
          description?:         string | null;
          price?:               number;
          cost?:                number | null;
          stock_quantity?:      number;
          low_stock_threshold?: number;
          image_url?:           string | null;
          active?:              boolean;
          /** Kardex (031): qué movimiento es este cambio de existencias; se borra al guardar. */
          move_kind?:           ClientMoveKind | null;
          move_note?:           string | null;
          move_cost?:           number | null;
          created_at?:          string;
          updated_at?:          string;
        };
        Relationships: [
          { foreignKeyName: "products_brand_id_fkey"; columns: ["brand_id"]; isOneToOne: false; referencedRelation: "brands"; referencedColumns: ["id"] },
          { foreignKeyName: "products_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
        ];
      };
      // ── customers ───────────────────────────────────────────
      customers: {
        Row: {
          id:              string;
          organization_id: string;
          name:            string;
          phone:           string | null;
          email:           string | null;
          notes:           string | null;
          created_at:      string;
        };
        Insert: {
          id?:              string;
          organization_id:  string;
          name:             string;
          phone?:           string | null;
          email?:           string | null;
          notes?:           string | null;
          created_at?:      string;
        };
        Update: {
          id?:              string;
          organization_id?: string;
          name?:            string;
          phone?:           string | null;
          email?:           string | null;
          notes?:           string | null;
          created_at?:      string;
        };
        Relationships: [
          { foreignKeyName: "customers_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
        ];
      };
      // ── sales ────────────────────────────────────────────────
      sales: {
        Row: {
          id:              string;
          organization_id: string;
          sale_number:     number;
          customer_id:     string | null;
          subtotal:        number;
          discount_total:  number;
          total:           number;
          payment_method:  PaymentMethod;
          sold_by:         string | null;
          created_at:      string;
          cancelled:       boolean;
          cancelled_at:    string | null;
          tip_amount:      number;
          source:          SaleSource;
          order_id:        string | null;
          credit_due:      string | null;
          shipping:        number;
        };
        Insert: {
          id?:              string;
          organization_id:  string;
          sale_number?:     number;
          customer_id?:     string | null;
          subtotal?:        number;
          discount_total?:  number;
          total?:           number;
          payment_method?:  PaymentMethod;
          sold_by?:         string | null;
          created_at?:      string;
          cancelled?:       boolean;
          cancelled_at?:    string | null;
          tip_amount?:      number;
          source?:          SaleSource;
          order_id?:        string | null;
          credit_due?:      string | null;
          shipping?:        number;
        };
        Update: {
          id?:              string;
          organization_id?: string;
          sale_number?:     number;
          customer_id?:     string | null;
          subtotal?:        number;
          discount_total?:  number;
          total?:           number;
          payment_method?:  PaymentMethod;
          sold_by?:         string | null;
          created_at?:      string;
          cancelled?:       boolean;
          cancelled_at?:    string | null;
          tip_amount?:      number;
          source?:          SaleSource;
          order_id?:        string | null;
        };
        Relationships: [
          { foreignKeyName: "sales_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
          { foreignKeyName: "sales_customer_id_fkey"; columns: ["customer_id"]; isOneToOne: false; referencedRelation: "customers"; referencedColumns: ["id"] },
          { foreignKeyName: "sales_sold_by_fkey"; columns: ["sold_by"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ];
      };
      // ── sale_items ──────────────────────────────────────────
      sale_items: {
        Row: {
          id:              string;
          organization_id: string;
          sale_id:         string;
          product_id:      string;
          brand_id:        string | null;
          quantity:        number;
          unit_price:      number;
          discount:        number;
          line_total:      number;
        };
        Insert: {
          id?:              string;
          organization_id:  string;
          sale_id:          string;
          product_id:       string;
          brand_id:         string | null;
          quantity:         number;
          unit_price:       number;
          discount?:        number;
          line_total:       number;
        };
        Update: {
          id?:              string;
          organization_id?: string;
          sale_id?:         string;
          product_id?:      string;
          brand_id?:        string | null;
          quantity?:        number;
          unit_price?:      number;
          discount?:        number;
          line_total?:      number;
        };
        Relationships: [
          { foreignKeyName: "sale_items_sale_id_fkey"; columns: ["sale_id"]; isOneToOne: false; referencedRelation: "sales"; referencedColumns: ["id"] },
          { foreignKeyName: "sale_items_product_id_fkey"; columns: ["product_id"]; isOneToOne: false; referencedRelation: "products"; referencedColumns: ["id"] },
          { foreignKeyName: "sale_items_brand_id_fkey"; columns: ["brand_id"]; isOneToOne: false; referencedRelation: "brands"; referencedColumns: ["id"] },
          { foreignKeyName: "sale_items_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
        ];
      };
      // ── sale_payments (030) ─────────────────────────────────
      sale_payments: {
        Row: {
          id:              string;
          organization_id: string;
          sale_id:         string;
          method:          Exclude<PaymentMethod, "mixed">;
          amount:          number;
          account:         string | null;
          created_at:      string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          { foreignKeyName: "sale_payments_sale_id_fkey"; columns: ["sale_id"]; isOneToOne: false; referencedRelation: "sales"; referencedColumns: ["id"] },
        ];
      };
      // ── inventory_movements (031, kardex) ───────────────────
      inventory_movements: {
        Row: {
          id:              string;
          organization_id: string;
          product_id:      string;
          brand_id:        string | null;
          kind:            MoveKind;
          quantity:        number;
          balance:         number;
          unit_cost:       number | null;
          note:            string | null;
          sale_id:         string | null;
          created_by:      string | null;
          created_at:      string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          { foreignKeyName: "inventory_movements_product_id_fkey"; columns: ["product_id"]; isOneToOne: false; referencedRelation: "products"; referencedColumns: ["id"] },
          { foreignKeyName: "inventory_movements_sale_id_fkey"; columns: ["sale_id"]; isOneToOne: false; referencedRelation: "sales"; referencedColumns: ["id"] },
        ];
      };
      // ── customer_payments (032, abonos de fiado) ────────────
      customer_payments: {
        Row: {
          id:              string;
          organization_id: string;
          customer_id:     string;
          amount:          number;
          method:          AbonoMethod;
          account:         string | null;
          note:            string | null;
          created_by:      string | null;
          created_at:      string;
          cancelled:       boolean;
          cancelled_at:    string | null;
        };
        Insert: never;
        Update: never;
        Relationships: [
          { foreignKeyName: "customer_payments_customer_id_fkey"; columns: ["customer_id"]; isOneToOne: false; referencedRelation: "customers"; referencedColumns: ["id"] },
        ];
      };
      // ── expenses (032, gastos) ──────────────────────────────
      expenses: {
        Row: {
          id:              string;
          organization_id: string;
          spent_on:        string;
          category:        ExpenseCategory;
          description:     string | null;
          amount:          number;
          paid_from_cash:  boolean;
          brand_id:        string | null;
          brand_payment_id: string | null;
          created_by:      string | null;
          created_at:      string;
        };
        Insert: {
          id?:              string;
          organization_id?: string;
          spent_on:         string;
          category:         ExpenseCategory;
          description?:     string | null;
          amount:           number;
          paid_from_cash?:  boolean;
          brand_id?:        string | null;
          created_by?:      string | null;
          created_at?:      string;
        };
        Update: {
          spent_on?:        string;
          category?:        ExpenseCategory;
          description?:     string | null;
          amount?:          number;
          paid_from_cash?:  boolean;
        };
        Relationships: [];
      };
      // ── brand_deliveries (033, entregas de mercadería) ──────
      brand_deliveries: {
        Row: {
          id:               string;
          organization_id:  string;
          brand_id:         string;
          number:           number;
          status:           DeliveryStatus;
          note:             string | null;
          review_note:      string | null;
          created_by:       string | null;
          created_by_store: boolean;
          created_at:       string;
          reviewed_by:      string | null;
          reviewed_at:      string | null;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      brand_delivery_items: {
        Row: {
          id:              string;
          organization_id: string;
          delivery_id:     string;
          product_id:      string | null;
          code:            string;
          name:            string;
          price:           number;
          quantity:        number;
          orig_code:       string | null;
          orig_name:       string | null;
          orig_price:      number | null;
          orig_quantity:   number | null;
          position:        number;
          added_in_review: boolean;
          removed:         boolean;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      // ── settlements ─────────────────────────────────────────
      settlements: {
        Row: {
          card_sales:        number;
          card_fee_rate:     number;
          card_fee_amount:   number;
          id:                string;
          organization_id:   string;
          brand_id:          string;
          period_start:      string;
          period_end:        string;
          gross_sales:       number;
          commission_rate:   number;
          commission_amount: number;
          space_fee_amount:  number;
          net_payout:        number;
          status:            SettlementStatus;
          created_at:        string;
          paid_at:           string | null;
        };
        Insert: {
          card_sales?:        number;
          card_fee_rate?:     number;
          card_fee_amount?:   number;
          id?:                string;
          organization_id:    string;
          brand_id:           string;
          period_start:       string;
          period_end:         string;
          gross_sales?:       number;
          commission_rate?:   number;
          commission_amount?: number;
          space_fee_amount?:  number;
          net_payout?:        number;
          status?:            SettlementStatus;
          created_at?:        string;
          paid_at?:           string | null;
        };
        Update: {
          card_sales?:        number;
          card_fee_rate?:     number;
          card_fee_amount?:   number;
          id?:                string;
          organization_id?:   string;
          brand_id?:          string;
          period_start?:      string;
          period_end?:        string;
          gross_sales?:       number;
          commission_rate?:   number;
          commission_amount?: number;
          space_fee_amount?:  number;
          net_payout?:        number;
          status?:            SettlementStatus;
          created_at?:        string;
          paid_at?:           string | null;
        };
        Relationships: [
          { foreignKeyName: "settlements_brand_id_fkey"; columns: ["brand_id"]; isOneToOne: false; referencedRelation: "brands"; referencedColumns: ["id"] },
          { foreignKeyName: "settlements_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
        ];
      };
      // ── cash_closures ───────────────────────────────────────
      cash_closures: {
        Row: {
          id:                string;
          organization_id:   string;
          closure_date:      string;
          expected_cash:     number;
          counted_cash:      number;
          expected_pos:      number;
          expected_transfer: number;
          expected_mixed:    number;
          opening_cash:      number;
          counted_nio:       number | null;
          counted_usd:       number;
          exchange_rate:     number | null;
          cash_abonos:       number;
          cash_expenses:     number;
          expected_credit:   number;
          difference:        number;
          notes:             string | null;
          closed_by:         string | null;
          created_at:        string;
        };
        Insert: {
          id?:                string;
          organization_id:    string;
          closure_date:       string;
          expected_cash?:     number;
          counted_cash?:      number;
          expected_pos?:      number;
          expected_transfer?: number;
          expected_mixed?:    number;
          opening_cash?:      number;
          counted_nio?:       number | null;
          counted_usd?:       number;
          exchange_rate?:     number | null;
          cash_abonos?:       number;
          cash_expenses?:     number;
          expected_credit?:   number;
          difference?:        number;
          notes?:             string | null;
          closed_by?:         string | null;
          created_at?:        string;
        };
        Update: {
          id?:                string;
          organization_id?:   string;
          closure_date?:      string;
          expected_cash?:     number;
          counted_cash?:      number;
          expected_pos?:      number;
          expected_transfer?: number;
          expected_mixed?:    number;
          opening_cash?:      number;
          counted_nio?:       number | null;
          counted_usd?:       number;
          exchange_rate?:     number | null;
          cash_abonos?:       number;
          cash_expenses?:     number;
          expected_credit?:   number;
          difference?:        number;
          notes?:             string | null;
          closed_by?:         string | null;
          created_at?:        string;
        };
        Relationships: [
          { foreignKeyName: "cash_closures_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
          { foreignKeyName: "cash_closures_closed_by_fkey"; columns: ["closed_by"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ];
      };
      // ── cash_openings (apertura de caja: fondo inicial del día) ──
      cash_openings: {
        Row: {
          id:              string;
          organization_id: string;
          opening_date:    string;
          opening_cash:    number;
          notes:           string | null;
          opened_by:       string | null;
          opened_by_staff: string | null;
          created_at:      string;
          updated_at:      string;
        };
        Insert: {
          id?:              string;
          organization_id:  string;
          opening_date:     string;
          opening_cash:     number;
          notes?:           string | null;
          opened_by?:       string | null;
          opened_by_staff?: string | null;
          created_at?:      string;
          updated_at?:      string;
        };
        Update: {
          opening_cash?:    number;
          notes?:           string | null;
          opened_by?:       string | null;
          updated_at?:      string;
        };
        Relationships: [
          { foreignKeyName: "cash_openings_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
          { foreignKeyName: "cash_openings_opened_by_fkey"; columns: ["opened_by"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "cash_openings_opened_by_staff_fkey"; columns: ["opened_by_staff"]; isOneToOne: false; referencedRelation: "staff_members"; referencedColumns: ["id"] },
        ];
      };
      // ── brand_payments ──────────────────────────────────────
      brand_payments: {
        Row: {
          id:              string;
          organization_id: string;
          brand_id:        string;
          settlement_id:   string | null;
          amount:          number;
          type:            BrandPaymentType;
          method:          PaymentMethod | null;
          occurred_on:     string;
          notes:           string | null;
          created_at:      string;
        };
        Insert: {
          id?:              string;
          organization_id:  string;
          brand_id:         string;
          settlement_id?:   string | null;
          amount:           number;
          type:             BrandPaymentType;
          method?:          PaymentMethod | null;
          occurred_on?:     string;
          notes?:           string | null;
          created_at?:      string;
        };
        Update: {
          id?:              string;
          organization_id?: string;
          brand_id?:        string;
          settlement_id?:   string | null;
          amount?:          number;
          type?:            BrandPaymentType;
          method?:          PaymentMethod | null;
          occurred_on?:     string;
          notes?:           string | null;
          created_at?:      string;
        };
        Relationships: [
          { foreignKeyName: "brand_payments_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
          { foreignKeyName: "brand_payments_brand_id_fkey"; columns: ["brand_id"]; isOneToOne: false; referencedRelation: "brands"; referencedColumns: ["id"] },
          { foreignKeyName: "brand_payments_settlement_id_fkey"; columns: ["settlement_id"]; isOneToOne: false; referencedRelation: "settlements"; referencedColumns: ["id"] },
        ];
      };
      // ── staff_members (equipo con PIN; el hash vive en staff_pins, inaccesible) ──
      staff_members: {
        Row: {
          id:              string;
          organization_id: string;
          profile_id:      string | null;
          name:            string;
          position:        string;
          permissions:     string[];
          active:          boolean;
          created_at:      string;
        };
        Insert: {
          id?:              string;
          organization_id:  string;
          profile_id?:      string | null;
          name:             string;
          position?:        string;
          permissions?:     string[];
          active?:          boolean;
          created_at?:      string;
        };
        Update: {
          id?:              string;
          organization_id?: string;
          profile_id?:      string | null;
          name?:            string;
          position?:        string;
          permissions?:     string[];
          active?:          boolean;
          created_at?:      string;
        };
        Relationships: [
          { foreignKeyName: "staff_members_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
          { foreignKeyName: "staff_members_profile_id_fkey"; columns: ["profile_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ];
      };
      // ── dining_areas ────────────────────────────────────────
      dining_areas: {
        Row: {
          id:              string;
          organization_id: string;
          name:            string;
          sort_order:      number;
          created_at:      string;
        };
        Insert: {
          id?:              string;
          organization_id:  string;
          name:             string;
          sort_order?:      number;
          created_at?:      string;
        };
        Update: {
          id?:              string;
          organization_id?: string;
          name?:            string;
          sort_order?:      number;
          created_at?:      string;
        };
        Relationships: [
          { foreignKeyName: "dining_areas_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
        ];
      };
      // ── dining_tables ───────────────────────────────────────
      dining_tables: {
        Row: {
          id:              string;
          organization_id: string;
          area_id:         string | null;
          name:            string;
          seats:           number;
          status:          TableStatus;
          sort_order:      number;
          active:          boolean;
          created_at:      string;
        };
        Insert: {
          id?:              string;
          organization_id:  string;
          area_id?:         string | null;
          name:             string;
          seats?:           number;
          status?:          TableStatus;
          sort_order?:      number;
          active?:          boolean;
          created_at?:      string;
        };
        Update: {
          id?:              string;
          organization_id?: string;
          area_id?:         string | null;
          name?:            string;
          seats?:           number;
          status?:          TableStatus;
          sort_order?:      number;
          active?:          boolean;
          created_at?:      string;
        };
        Relationships: [
          { foreignKeyName: "dining_tables_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
          { foreignKeyName: "dining_tables_area_id_fkey"; columns: ["area_id"]; isOneToOne: false; referencedRelation: "dining_areas"; referencedColumns: ["id"] },
        ];
      };
      // ── menu_categories ─────────────────────────────────────
      menu_categories: {
        Row: {
          id:              string;
          organization_id: string;
          name:            string;
          sort_order:      number;
          active:          boolean;
        };
        Insert: {
          id?:              string;
          organization_id:  string;
          name:             string;
          sort_order?:      number;
          active?:          boolean;
        };
        Update: {
          id?:              string;
          organization_id?: string;
          name?:            string;
          sort_order?:      number;
          active?:          boolean;
        };
        Relationships: [
          { foreignKeyName: "menu_categories_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
        ];
      };
      // ── menu_items ──────────────────────────────────────────
      menu_items: {
        Row: {
          id:              string;
          organization_id: string;
          category_id:     string | null;
          name:            string;
          description:     string | null;
          price:           number;
          cost:            number | null;
          image_url:       string | null;
          prep_station:    PrepStation;
          available:       boolean;
          active:          boolean;
          sort_order:      number;
          created_at:      string;
        };
        Insert: {
          id?:              string;
          organization_id:  string;
          category_id?:     string | null;
          name:             string;
          description?:     string | null;
          price:            number;
          cost?:            number | null;
          image_url?:       string | null;
          prep_station?:    PrepStation;
          available?:       boolean;
          active?:          boolean;
          sort_order?:      number;
          created_at?:      string;
        };
        Update: {
          id?:              string;
          organization_id?: string;
          category_id?:     string | null;
          name?:            string;
          description?:     string | null;
          price?:           number;
          cost?:            number | null;
          image_url?:       string | null;
          prep_station?:    PrepStation;
          available?:       boolean;
          active?:          boolean;
          sort_order?:      number;
          created_at?:      string;
        };
        Relationships: [
          { foreignKeyName: "menu_items_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
          { foreignKeyName: "menu_items_category_id_fkey"; columns: ["category_id"]; isOneToOne: false; referencedRelation: "menu_categories"; referencedColumns: ["id"] },
        ];
      };
      // ── modifier_groups ─────────────────────────────────────
      modifier_groups: {
        Row: {
          id:              string;
          organization_id: string;
          name:            string;
          min_select:      number;
          max_select:      number;
        };
        Insert: {
          id?:              string;
          organization_id:  string;
          name:             string;
          min_select?:      number;
          max_select?:      number;
        };
        Update: {
          id?:              string;
          organization_id?: string;
          name?:            string;
          min_select?:      number;
          max_select?:      number;
        };
        Relationships: [
          { foreignKeyName: "modifier_groups_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
        ];
      };
      // ── modifiers ───────────────────────────────────────────
      modifiers: {
        Row: {
          id:              string;
          organization_id: string;
          group_id:        string;
          name:            string;
          price_delta:     number;
          sort_order:      number;
        };
        Insert: {
          id?:              string;
          organization_id:  string;
          group_id:         string;
          name:             string;
          price_delta?:     number;
          sort_order?:      number;
        };
        Update: {
          id?:              string;
          organization_id?: string;
          group_id?:        string;
          name?:            string;
          price_delta?:     number;
          sort_order?:      number;
        };
        Relationships: [
          { foreignKeyName: "modifiers_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
          { foreignKeyName: "modifiers_group_id_fkey"; columns: ["group_id"]; isOneToOne: false; referencedRelation: "modifier_groups"; referencedColumns: ["id"] },
        ];
      };
      // ── menu_item_modifier_groups ───────────────────────────
      menu_item_modifier_groups: {
        Row: {
          menu_item_id:    string;
          group_id:        string;
          organization_id: string;
          sort_order:      number;
        };
        Insert: {
          menu_item_id:     string;
          group_id:         string;
          organization_id:  string;
          sort_order?:      number;
        };
        Update: {
          menu_item_id?:    string;
          group_id?:        string;
          organization_id?: string;
          sort_order?:      number;
        };
        Relationships: [
          { foreignKeyName: "menu_item_modifier_groups_menu_item_id_fkey"; columns: ["menu_item_id"]; isOneToOne: false; referencedRelation: "menu_items"; referencedColumns: ["id"] },
          { foreignKeyName: "menu_item_modifier_groups_group_id_fkey"; columns: ["group_id"]; isOneToOne: false; referencedRelation: "modifier_groups"; referencedColumns: ["id"] },
          { foreignKeyName: "menu_item_modifier_groups_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
        ];
      };
      // ── kitchen_tickets (comandas; se crean en send_order_to_kitchen) ──
      kitchen_tickets: {
        Row: {
          id:               string;
          organization_id:  string;
          order_id:         string;
          ticket_number:    number;
          round:            number;
          items:            KitchenTicketItem[];
          created_by_staff: string | null;
          created_at:       string;
          printed_at:       string | null;
        };
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [
          { foreignKeyName: "kitchen_tickets_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
          { foreignKeyName: "kitchen_tickets_order_id_fkey"; columns: ["order_id"]; isOneToOne: false; referencedRelation: "orders"; referencedColumns: ["id"] },
          { foreignKeyName: "kitchen_tickets_created_by_staff_fkey"; columns: ["created_by_staff"]; isOneToOne: false; referencedRelation: "staff_members"; referencedColumns: ["id"] },
        ];
      };
      // ── orders (solo lectura desde el cliente; se escribe vía RPC) ──
      orders: {
        Row: {
          id:                 string;
          organization_id:    string;
          order_number:       number;
          table_id:           string | null;
          order_type:         OrderType;
          status:             OrderStatus;
          guests:             number;
          opened_by_staff:    string | null;
          closed_by_staff:    string | null;
          cancelled_by_staff: string | null;
          customer_id:        string | null;
          customer_name:      string | null;
          discount_total:     number;
          notes:              string | null;
          sale_id:            string | null;
          cancel_reason:      string | null;
          opened_at:          string;
          closed_at:          string | null;
        };
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [
          { foreignKeyName: "orders_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
          { foreignKeyName: "orders_table_id_fkey"; columns: ["table_id"]; isOneToOne: false; referencedRelation: "dining_tables"; referencedColumns: ["id"] },
          { foreignKeyName: "orders_opened_by_staff_fkey"; columns: ["opened_by_staff"]; isOneToOne: false; referencedRelation: "staff_members"; referencedColumns: ["id"] },
          { foreignKeyName: "orders_closed_by_staff_fkey"; columns: ["closed_by_staff"]; isOneToOne: false; referencedRelation: "staff_members"; referencedColumns: ["id"] },
          { foreignKeyName: "orders_cancelled_by_staff_fkey"; columns: ["cancelled_by_staff"]; isOneToOne: false; referencedRelation: "staff_members"; referencedColumns: ["id"] },
          { foreignKeyName: "orders_customer_id_fkey"; columns: ["customer_id"]; isOneToOne: false; referencedRelation: "customers"; referencedColumns: ["id"] },
          { foreignKeyName: "orders_sale_id_fkey"; columns: ["sale_id"]; isOneToOne: false; referencedRelation: "sales"; referencedColumns: ["id"] },
        ];
      };
      // ── order_items (solo lectura desde el cliente; se escribe vía RPC) ──
      order_items: {
        Row: {
          id:              string;
          organization_id: string;
          order_id:        string;
          menu_item_id:    string;
          item_name:       string;
          quantity:        number;
          unit_price:      number;
          modifiers:       OrderItemModifier[];
          modifiers_total: number;
          line_total:      number;
          notes:           string | null;
          status:          OrderItemStatus;
          voided_by_staff: string | null;
          created_at:      string;
          sent_at:         string | null;
        };
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [
          { foreignKeyName: "order_items_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
          { foreignKeyName: "order_items_order_id_fkey"; columns: ["order_id"]; isOneToOne: false; referencedRelation: "orders"; referencedColumns: ["id"] },
          { foreignKeyName: "order_items_menu_item_id_fkey"; columns: ["menu_item_id"]; isOneToOne: false; referencedRelation: "menu_items"; referencedColumns: ["id"] },
          { foreignKeyName: "order_items_voided_by_staff_fkey"; columns: ["voided_by_staff"]; isOneToOne: false; referencedRelation: "staff_members"; referencedColumns: ["id"] },
        ];
      };
      // ── platform_settings (fila única: prueba, gracia, tarifas, contacto de ventas) ──
      platform_settings: {
        Row: {
          id:              number;
          trial_days:      number;
          grace_days:      number;
          warn_days:       number;
          fee_restaurante: number;
          fee_retail:      number | null;
          fee_colectivo:   number | null;
          sales_whatsapp:  string | null;
          support_hours:   string;
          updated_at:      string;
        };
        Insert: Record<string, never>;
        Update: {
          trial_days?:      number;
          grace_days?:      number;
          warn_days?:       number;
          fee_restaurante?: number;
          fee_retail?:      number | null;
          fee_colectivo?:   number | null;
          sales_whatsapp?:  string | null;
          support_hours?:   string;
          updated_at?:      string;
        };
        Relationships: [];
      };
      // ── subscription_payments (mensualidades; se escriben vía admin_record_payment) ──
      subscription_payments: {
        Row: {
          id:              string;
          organization_id: string;
          amount:          number;
          currency:        string;
          method:          SubscriptionPaymentMethod;
          months:          number;
          paid_at:         string;
          period_start:    string;
          period_end:      string;
          notes:           string | null;
          recorded_by:     string | null;
          created_at:      string;
        };
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
      // ── admin_notes (notas internas del superadmin por negocio) ──
      admin_notes: {
        Row: {
          id:              string;
          organization_id: string;
          author_id:       string | null;
          body:            string;
          created_at:      string;
        };
        Insert: {
          organization_id: string;
          author_id?:      string | null;
          body:            string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      // ── admin_audit_log (bitácora; se escribe vía admin_log) ──
      admin_audit_log: {
        Row: {
          id:              number;
          actor_id:        string | null;
          actor_email:     string | null;
          action:          string;
          organization_id: string | null;
          details:         Json;
          created_at:      string;
        };
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [
          { foreignKeyName: "admin_audit_log_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
        ];
      };
      // ── signup_attempts (límite de registros por IP; solo servidor) ──
      signup_attempts: {
        Row: {
          id:         number;
          ip:         string;
          email:      string | null;
          blocked:    boolean;
          created_at: string;
        };
        Insert: {
          ip:       string;
          email?:   string | null;
          blocked?: boolean;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      // ── Contrato de servicio (025) ──
      accept_contract: { Args: { p_version: string }; Returns: string };
      // ── Carta pública (024): null si el negocio no la publicó o su cuenta está cerrada ──
      public_menu: {
        Args: { p_slug: string; p_table?: string | null };
        Returns: PublicMenu | null;
      };
      // ── Catálogo público (028): tiendas y colectivos; null si no está publicado o la cuenta está cerrada ──
      public_catalog: {
        Args: { p_slug: string };
        Returns: PublicCatalog | null;
      };
      // ── Portal de marca (023): solo las líneas de la propia marca, ventas no anuladas ──
      brand_sales: {
        Args: { p_from?: string | null; p_to?: string | null };
        Returns: {
          sale_item_id: string; sale_number: number; created_at: string; payment_method: PaymentMethod;
          product_code: string | null; product_name: string | null;
          quantity: number; unit_price: number; discount: number; line_total: number;
        }[];
      };
      // ── Suscripciones (017) ──
      my_org_access:        { Args: Record<string, never>; Returns: OrgAccess | null };
      admin_orgs_overview:  { Args: Record<string, never>; Returns: AdminOrgOverview[] };
      admin_record_payment: {
        Args: {
          p_org:      string;
          p_amount:   number;
          p_months?:  number;
          p_method?:  SubscriptionPaymentMethod;
          p_paid_at?: string | null;
          p_start?:   string | null;
          p_notes?:   string | null;
        };
        Returns: Database["public"]["Tables"]["subscription_payments"]["Row"];
      };
      admin_delete_payment: { Args: { p_payment_id: string }; Returns: void };
      admin_update_billing: { Args: { p_org: string; p_patch: Json }; Returns: void };
      admin_log:            { Args: { p_action: string; p_org?: string | null; p_details?: Json }; Returns: void };
      cancel_sale:             { Args: { p_sale_id: string }; Returns: void };
      customer_balance:        { Args: { p_customer_id: string }; Returns: number };
      register_customer_payment: {
        Args: { p_customer_id: string; p_amount: number; p_method: AbonoMethod; p_account?: string | null; p_note?: string | null };
        Returns: number;
      };
      cancel_customer_payment: { Args: { p_payment_id: string }; Returns: void };
      stock_move: {
        Args: {
          p_product_id: string;
          p_kind:       "entrada" | "ajuste" | "retiro";
          p_quantity:   number;
          p_note?:      string | null;
          p_unit_cost?: number | null;
        };
        Returns: number;
      };
      current_org_id:          { Args: Record<string, never>; Returns: string | null };
      current_role_is_owner:   { Args: Record<string, never>; Returns: boolean };
      current_brand_id:        { Args: Record<string, never>; Returns: string | null };
      is_superadmin:           { Args: Record<string, never>; Returns: boolean };
      register_sale: {
        Args: {
          p_customer_id:     string | null;
          p_payment_method:  PaymentMethod;
          p_sold_by:         string;
          p_items:           Json;
          p_organization_id?: string | null;
          p_payments?:       Json | null;
          p_shipping?:       number;
          // Venta sin conexión (035)
          p_client_id?:      string | null;
          p_sold_at?:        string | null;
          p_offline?:        boolean;
        };
        Returns: string;
      };
      // ── Entregas de mercadería y envíos (033) ──
      submit_brand_delivery:   { Args: { p_brand_id: string | null; p_note: string | null; p_items: Json }; Returns: string };
      update_brand_delivery:   { Args: { p_delivery_id: string; p_note: string | null; p_items: Json }; Returns: void };
      withdraw_brand_delivery: { Args: { p_delivery_id: string }; Returns: void };
      return_brand_delivery:   { Args: { p_delivery_id: string; p_note: string }; Returns: void };
      confirm_brand_delivery:  { Args: { p_delivery_id: string; p_items: Json; p_note?: string | null }; Returns: number };
      register_shipping_payment: {
        Args: { p_amount: number; p_spent_on: string; p_paid_from_cash: boolean; p_description: string | null; p_brand_id?: string | null };
        Returns: string;
      };
      current_user_is_team:    { Args: Record<string, never>; Returns: boolean };
      // ── Equipo con PIN ──
      staff_login:             { Args: { p_pin: string; p_one_shot?: boolean }; Returns: StaffLoginResult };
      current_staff:           { Args: { p_token: string }; Returns: CurrentStaff | null };
      staff_logout:            { Args: { p_token: string }; Returns: void };
      set_staff_pin:           { Args: { p_member_id: string; p_pin: string }; Returns: void };
      staff_members_with_pin:  { Args: Record<string, never>; Returns: string[] };
      // ── Restaurante (todas requieren sesión de PIN) ──
      open_order: {
        Args: {
          p_staff_token:    string;
          p_table_id?:      string | null;
          p_order_type?:    OrderType;
          p_guests?:        number;
          p_customer_name?: string | null;
        };
        Returns: string;
      };
      add_order_item: {
        Args: {
          p_staff_token:   string;
          p_order_id:      string;
          p_menu_item_id:  string;
          p_quantity:      number;
          p_modifier_ids?: string[];
          p_notes?:        string | null;
        };
        Returns: string;
      };
      update_order_item: {
        Args: { p_staff_token: string; p_item_id: string; p_quantity: number; p_notes?: string | null };
        Returns: void;
      };
      set_order_guests:        { Args: { p_staff_token: string; p_order_id: string; p_guests: number }; Returns: void };
      send_order_to_kitchen:   { Args: { p_staff_token: string; p_order_id: string }; Returns: number };
      set_order_item_status: {
        Args: { p_staff_token: string; p_item_id: string; p_status: OrderItemStatus };
        Returns: void;
      };
      request_bill:            { Args: { p_staff_token: string; p_order_id: string }; Returns: void };
      open_cash: {
        Args: { p_staff_token: string; p_amount: number; p_notes?: string | null };
        Returns: void;
      };
      mark_kitchen_ticket_printed: { Args: { p_ticket_id: string }; Returns: void };
      reprint_kitchen_ticket:      { Args: { p_ticket_id: string }; Returns: void };
      /** Owner-only restaurant report; shape in lib/restaurant-report.ts */
      restaurant_report:       { Args: { p_from: string; p_to: string }; Returns: Json };
      order_payments: {
        Args: { p_order_id: string };
        Returns: { payment_method: PaymentMethod; amount: number; discount: number; created_at: string }[];
      };
      set_order_discount: {
        Args: { p_staff_token: string; p_order_id: string; p_amount: number };
        Returns: void;
      };
      /** Registers a (partial) payment; returns the remaining balance (0 = order paid). */
      pay_order: {
        Args: {
          p_staff_token:    string;
          p_order_id:       string;
          p_amount:         number;
          p_payment_method: PaymentMethod;
          p_customer_id?:   string | null;
        };
        Returns: number;
      };
      cancel_order:            { Args: { p_staff_token: string; p_order_id: string; p_reason: string }; Returns: void };
      set_menu_item_available: {
        Args: { p_staff_token: string; p_menu_item_id: string; p_available: boolean };
        Returns: void;
      };
    };
    Enums: {
      user_role:         UserRole;
      payment_method:    PaymentMethod;
      settlement_status: SettlementStatus;
      settlement_model:  SettlementModel;
      currency_code:     CurrencyCode;
      vertical_type:     VerticalType;
      table_status:      TableStatus;
      order_status:      OrderStatus;
      order_type:        OrderType;
      order_item_status: OrderItemStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};

// ── Carta pública (024) ──────────────────────────────────────
export interface PublicMenuItem {
  id:          string;
  name:        string;
  description: string | null;
  price:       number;
  image_url:   string | null;
  available:   boolean;
}
export interface PublicMenuCategory { id: string | null; name: string; items: PublicMenuItem[] }
export interface PublicMenu {
  name:        string;
  slogan:      string | null;
  logo_url:    string | null;
  brand_color: string | null;
  currency:    CurrencyCode;
  exchange_rate: number;
  address:     string | null;
  phone:       string | null;
  social:      string | null;
  table:       string | null;
  categories:  PublicMenuCategory[];
}

// Catálogo público (028). Solo campos públicos: nunca costo, existencias, cuotas ni comisiones.
export interface PublicCatalogBrand { id: string; name: string }
export interface PublicCatalogProduct {
  id:          string;
  code:        string;
  name:        string;
  description: string | null;
  price:       number;
  image_url:   string | null;
  brand_id:    string | null;
  available:   boolean;
}
export interface PublicCatalog {
  name:          string;
  slogan:        string | null;
  logo_url:      string | null;
  brand_color:   string | null;
  currency:      CurrencyCode;
  exchange_rate: number;
  address:       string | null;
  phone:         string | null;
  social:        string | null;
  vertical:      Exclude<VerticalType, "restaurante">;
  brands:        PublicCatalogBrand[];
  products:      PublicCatalogProduct[];
}
