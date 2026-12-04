// ARQUIVO GERADO por scripts/gerar-tipos.mjs (npm run db:types). Não edite à mão.
// Reflete o schema definido em supabase/migrations/.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      appointment_services: {
        Row: {
          appointment_id: string;
          covered_by_plan: boolean;
          duration_min: number;
          price_cents: number;
          service_id: string;
          service_name: string;
        };
        Insert: {
          appointment_id: string;
          covered_by_plan?: boolean;
          duration_min: number;
          price_cents: number;
          service_id: string;
          service_name: string;
        };
        Update: {
          appointment_id?: string;
          covered_by_plan?: boolean;
          duration_min?: number;
          price_cents?: number;
          service_id?: string;
          service_name?: string;
        };
        Relationships: [];
      };
      appointments: {
        Row: {
          barber_id: string;
          cancel_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          client_id: string | null;
          created_at: string;
          created_by: string | null;
          ends_at: string;
          guest_name: string | null;
          id: string;
          notes: string;
          reminders_sent: number[];
          starts_at: string;
          status: Database["public"]["Enums"]["appointment_status"];
          subscription_id: string | null;
          total_duration_min: number;
          total_price_cents: number;
          updated_at: string;
        };
        Insert: {
          barber_id: string;
          cancel_reason?: string | null;
          cancelled_at?: string | null;
          cancelled_by?: string | null;
          client_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          ends_at: string;
          guest_name?: string | null;
          id?: string;
          notes?: string;
          reminders_sent?: number[];
          starts_at: string;
          status?: Database["public"]["Enums"]["appointment_status"];
          subscription_id?: string | null;
          total_duration_min: number;
          total_price_cents: number;
          updated_at?: string;
        };
        Update: {
          barber_id?: string;
          cancel_reason?: string | null;
          cancelled_at?: string | null;
          cancelled_by?: string | null;
          client_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          ends_at?: string;
          guest_name?: string | null;
          id?: string;
          notes?: string;
          reminders_sent?: number[];
          starts_at?: string;
          status?: Database["public"]["Enums"]["appointment_status"];
          subscription_id?: string | null;
          total_duration_min?: number;
          total_price_cents?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      demo_admins: {
        Row: {
          created_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      barber_services: {
        Row: {
          barber_id: string;
          service_id: string;
        };
        Insert: {
          barber_id: string;
          service_id: string;
        };
        Update: {
          barber_id?: string;
          service_id?: string;
        };
        Relationships: [];
      };
      barbers: {
        Row: {
          active: boolean;
          avatar_url: string | null;
          bio: string;
          created_at: string;
          display_name: string;
          id: string;
          sort_order: number;
          updated_at: string;
          user_id: string | null;
        };
        Insert: {
          active?: boolean;
          avatar_url?: string | null;
          bio?: string;
          created_at?: string;
          display_name: string;
          id?: string;
          sort_order?: number;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          active?: boolean;
          avatar_url?: string | null;
          bio?: string;
          created_at?: string;
          display_name?: string;
          id?: string;
          sort_order?: number;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      consents: {
        Row: {
          created_at: string;
          granted: boolean;
          id: string;
          kind: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          granted: boolean;
          id?: string;
          kind: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          granted?: boolean;
          id?: string;
          kind?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      notification_log: {
        Row: {
          appointment_id: string | null;
          body: string | null;
          created_at: string;
          data: Json;
          error: string | null;
          id: string;
          kind: string;
          sent_at: string | null;
          status: Database["public"]["Enums"]["notification_status"];
          title: string | null;
          user_id: string;
        };
        Insert: {
          appointment_id?: string | null;
          body?: string | null;
          created_at?: string;
          data?: Json;
          error?: string | null;
          id?: string;
          kind: string;
          sent_at?: string | null;
          status?: Database["public"]["Enums"]["notification_status"];
          title?: string | null;
          user_id: string;
        };
        Update: {
          appointment_id?: string | null;
          body?: string | null;
          created_at?: string;
          data?: Json;
          error?: string | null;
          id?: string;
          kind?: string;
          sent_at?: string | null;
          status?: Database["public"]["Enums"]["notification_status"];
          title?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          appointment_id: string | null;
          asaas_payment_id: string;
          billing_type: string | null;
          client_id: string | null;
          created_at: string;
          description: string | null;
          due_date: string | null;
          id: string;
          invoice_url: string | null;
          paid_at: string | null;
          status: Database["public"]["Enums"]["payment_status"];
          subscription_id: string | null;
          updated_at: string;
          value_cents: number;
        };
        Insert: {
          appointment_id?: string | null;
          asaas_payment_id: string;
          billing_type?: string | null;
          client_id?: string | null;
          created_at?: string;
          description?: string | null;
          due_date?: string | null;
          id?: string;
          invoice_url?: string | null;
          paid_at?: string | null;
          status?: Database["public"]["Enums"]["payment_status"];
          subscription_id?: string | null;
          updated_at?: string;
          value_cents: number;
        };
        Update: {
          appointment_id?: string | null;
          asaas_payment_id?: string;
          billing_type?: string | null;
          client_id?: string | null;
          created_at?: string;
          description?: string | null;
          due_date?: string | null;
          id?: string;
          invoice_url?: string | null;
          paid_at?: string | null;
          status?: Database["public"]["Enums"]["payment_status"];
          subscription_id?: string | null;
          updated_at?: string;
          value_cents?: number;
        };
        Relationships: [];
      };
      plan_services: {
        Row: {
          plan_id: string;
          service_id: string;
        };
        Insert: {
          plan_id: string;
          service_id: string;
        };
        Update: {
          plan_id?: string;
          service_id?: string;
        };
        Relationships: [];
      };
      plans: {
        Row: {
          active: boolean;
          billing_interval: Database["public"]["Enums"]["plan_interval"];
          cancellation_rules: string;
          created_at: string;
          description: string;
          id: string;
          name: string;
          price_cents: number;
          services_per_cycle: number | null;
          sort_order: number;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          billing_interval?: Database["public"]["Enums"]["plan_interval"];
          cancellation_rules: string;
          created_at?: string;
          description?: string;
          id?: string;
          name: string;
          price_cents: number;
          services_per_cycle?: number | null;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          billing_interval?: Database["public"]["Enums"]["plan_interval"];
          cancellation_rules?: string;
          created_at?: string;
          description?: string;
          id?: string;
          name?: string;
          price_cents?: number;
          services_per_cycle?: number | null;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          asaas_customer_id: string | null;
          avatar_url: string | null;
          created_at: string;
          email: string | null;
          full_name: string;
          id: string;
          marketing_opt_in: boolean;
          notif_reminders: boolean;
          phone: string | null;
          updated_at: string;
        };
        Insert: {
          asaas_customer_id?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          email?: string | null;
          full_name?: string;
          id: string;
          marketing_opt_in?: boolean;
          notif_reminders?: boolean;
          phone?: string | null;
          updated_at?: string;
        };
        Update: {
          asaas_customer_id?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          email?: string | null;
          full_name?: string;
          id?: string;
          marketing_opt_in?: boolean;
          notif_reminders?: boolean;
          phone?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      push_tokens: {
        Row: {
          created_at: string;
          id: string;
          last_seen_at: string;
          platform: string;
          token: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          last_seen_at?: string;
          platform: string;
          token: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          last_seen_at?: string;
          platform?: string;
          token?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      services: {
        Row: {
          active: boolean;
          category: string;
          created_at: string;
          description: string;
          duration_min: number;
          id: string;
          name: string;
          photo_url: string | null;
          price_cents: number;
          sort_order: number;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          category?: string;
          created_at?: string;
          description?: string;
          duration_min: number;
          id?: string;
          name: string;
          photo_url?: string | null;
          price_cents: number;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          category?: string;
          created_at?: string;
          description?: string;
          duration_min?: number;
          id?: string;
          name?: string;
          photo_url?: string | null;
          price_cents?: number;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      shop_settings: {
        Row: {
          business_hours: Json;
          demo_mode: boolean;
          id: boolean;
          max_booking_days_ahead: number;
          min_booking_notice_min: number;
          min_cancel_notice_min: number;
          no_show_policy: string;
          reminder_hours: number[];
          shop_name: string;
          slot_interval_min: number;
          timezone: string;
          updated_at: string;
        };
        Insert: {
          business_hours?: Json;
          demo_mode?: boolean;
          id?: boolean;
          max_booking_days_ahead?: number;
          min_booking_notice_min?: number;
          min_cancel_notice_min?: number;
          no_show_policy?: string;
          reminder_hours?: number[];
          shop_name?: string;
          slot_interval_min?: number;
          timezone?: string;
          updated_at?: string;
        };
        Update: {
          business_hours?: Json;
          demo_mode?: boolean;
          id?: boolean;
          max_booking_days_ahead?: number;
          min_booking_notice_min?: number;
          min_cancel_notice_min?: number;
          no_show_policy?: string;
          reminder_hours?: number[];
          shop_name?: string;
          slot_interval_min?: number;
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      subscription_usage: {
        Row: {
          appointment_id: string;
          created_at: string;
          id: string;
          period_start: string;
          services_count: number;
          subscription_id: string;
        };
        Insert: {
          appointment_id: string;
          created_at?: string;
          id?: string;
          period_start: string;
          services_count: number;
          subscription_id: string;
        };
        Update: {
          appointment_id?: string;
          created_at?: string;
          id?: string;
          period_start?: string;
          services_count?: number;
          subscription_id?: string;
        };
        Relationships: [];
      };
      subscriptions: {
        Row: {
          asaas_subscription_id: string | null;
          cancelled_at: string | null;
          checkout_url: string | null;
          client_id: string | null;
          created_at: string;
          current_period_end: string | null;
          current_period_start: string | null;
          id: string;
          next_due_date: string | null;
          plan_id: string;
          status: Database["public"]["Enums"]["subscription_status"];
          updated_at: string;
        };
        Insert: {
          asaas_subscription_id?: string | null;
          cancelled_at?: string | null;
          checkout_url?: string | null;
          client_id?: string | null;
          created_at?: string;
          current_period_end?: string | null;
          current_period_start?: string | null;
          id?: string;
          next_due_date?: string | null;
          plan_id: string;
          status?: Database["public"]["Enums"]["subscription_status"];
          updated_at?: string;
        };
        Update: {
          asaas_subscription_id?: string | null;
          cancelled_at?: string | null;
          checkout_url?: string | null;
          client_id?: string | null;
          created_at?: string;
          current_period_end?: string | null;
          current_period_start?: string | null;
          id?: string;
          next_due_date?: string | null;
          plan_id?: string;
          status?: Database["public"]["Enums"]["subscription_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
      time_off: {
        Row: {
          barber_id: string | null;
          created_at: string;
          created_by: string | null;
          ends_at: string;
          id: string;
          reason: string;
          starts_at: string;
        };
        Insert: {
          barber_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          ends_at: string;
          id?: string;
          reason?: string;
          starts_at: string;
        };
        Update: {
          barber_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          ends_at?: string;
          id?: string;
          reason?: string;
          starts_at?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          role: Database["public"]["Enums"]["app_role"];
          updated_at: string;
          updated_by: string | null;
          user_id: string;
        };
        Insert: {
          role?: Database["public"]["Enums"]["app_role"];
          updated_at?: string;
          updated_by?: string | null;
          user_id: string;
        };
        Update: {
          role?: Database["public"]["Enums"]["app_role"];
          updated_at?: string;
          updated_by?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      webhook_events: {
        Row: {
          error: string | null;
          event_type: string;
          id: string;
          payload: Json;
          processed_at: string | null;
          received_at: string;
        };
        Insert: {
          error?: string | null;
          event_type: string;
          id: string;
          payload: Json;
          processed_at?: string | null;
          received_at?: string;
        };
        Update: {
          error?: string | null;
          event_type?: string;
          id?: string;
          payload?: Json;
          processed_at?: string | null;
          received_at?: string;
        };
        Relationships: [];
      };
      working_hours: {
        Row: {
          barber_id: string;
          end_time: string;
          id: string;
          start_time: string;
          weekday: number;
        };
        Insert: {
          barber_id: string;
          end_time: string;
          id?: string;
          start_time: string;
          weekday: number;
        };
        Update: {
          barber_id?: string;
          end_time?: string;
          id?: string;
          start_time?: string;
          weekday?: number;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      admin_relatorio: { Args: { p_de: string; p_ate: string }; Returns: Json };
      admin_dashboard: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_enfileirar_marketing: { Args: { p_title: string; p_body: string }; Returns: number };
      admin_link_barber: { Args: { p_barber_id: string; p_user_id: string | null }; Returns: undefined };
      admin_set_role: { Args: { p_user_id: string; p_role: Database["public"]["Enums"]["app_role"] }; Returns: undefined };
      entrar_como_admin_demo: { Args: Record<PropertyKey, never>; Returns: undefined };
      is_admin_real: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_admin_demo: { Args: Record<PropertyKey, never>; Returns: boolean };
      admin_salvar_barbeiro: { Args: { p_id: string | null; p_nome: string; p_bio: string; p_ativo: boolean; p_servicos: string[]; p_expediente: Json }; Returns: string };
      cancel_appointment: { Args: { p_id: string; p_reason?: string }; Returns: undefined };
      create_appointment: { Args: { p_service_ids: string[]; p_starts_at: string; p_barber_id?: string; p_client_id?: string; p_guest_name?: string; p_notes?: string }; Returns: string };
      current_barber_id: { Args: Record<PropertyKey, never>; Returns: string };
      enfileirar_lembretes: { Args: Record<PropertyKey, never>; Returns: number };
      export_my_data: { Args: Record<PropertyKey, never>; Returns: Json };
      get_available_days: { Args: { p_service_ids: string[]; p_from: string; p_to: string; p_barber_id?: string }; Returns: string[] };
      get_available_slots: { Args: { p_service_ids: string[]; p_date: string; p_barber_id?: string }; Returns: { barber_id: string; starts_at: string; ends_at: string }[] };
      get_my_subscription: { Args: Record<PropertyKey, never>; Returns: Json };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_barber: { Args: Record<PropertyKey, never>; Returns: boolean };
      preparar_exclusao_conta: { Args: { p_user_id: string }; Returns: undefined };
      reschedule_appointment: { Args: { p_id: string; p_new_starts_at: string; p_barber_id?: string }; Returns: undefined };
      set_appointment_status: { Args: { p_id: string; p_status: Database["public"]["Enums"]["appointment_status"] }; Returns: undefined };
    };
    Enums: {
      app_role: "cliente" | "barbeiro" | "admin";
      appointment_status: "agendado" | "concluido" | "falta" | "cancelado";
      notification_status: "pendente" | "enviado" | "falhou" | "sem_token" | "ignorado";
      payment_status: "pendente" | "confirmado" | "atrasado" | "recusado" | "estornado" | "cancelado";
      plan_interval: "semanal" | "mensal" | "trimestral" | "semestral" | "anual";
      subscription_status: "pendente" | "ativa" | "inadimplente" | "cancelada" | "expirada";
    };
    CompositeTypes: { [_ in never]: never };
  };
};

type Publico = Database["public"];

/** Linha de uma tabela. Ex.: Tables<"services"> */
export type Tables<T extends keyof Publico["Tables"]> = Publico["Tables"][T]["Row"];
export type TablesInsert<T extends keyof Publico["Tables"]> = Publico["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof Publico["Tables"]> = Publico["Tables"][T]["Update"];
/** Valores de um enum. Ex.: Enums<"appointment_status"> */
export type Enums<T extends keyof Publico["Enums"]> = Publico["Enums"][T];
