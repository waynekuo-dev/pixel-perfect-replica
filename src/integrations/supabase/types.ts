export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      barber_photos: {
        Row: {
          barber_id: string
          caption: string | null
          created_at: string
          id: string
          is_featured: boolean
          sort_order: number
          storage_path: string
        }
        Insert: {
          barber_id: string
          caption?: string | null
          created_at?: string
          id?: string
          is_featured?: boolean
          sort_order?: number
          storage_path: string
        }
        Update: {
          barber_id?: string
          caption?: string | null
          created_at?: string
          id?: string
          is_featured?: boolean
          sort_order?: number
          storage_path?: string
        }
        Relationships: []
      }
      barbers: {
        Row: {
          address: string | null
          created_at: string
          id: string
          intro: string | null
          name: string
          shop_id: string
        }
        Insert: {
          address?: string | null
          created_at?: string
          id?: string
          intro?: string | null
          name: string
          shop_id: string
        }
        Update: {
          address?: string | null
          created_at?: string
          id?: string
          intro?: string | null
          name?: string
          shop_id?: string
        }
        Relationships: []
      }
      bookable_slots: {
        Row: {
          barber_id: string
          created_at: string
          ends_at: string
          id: string
          starts_at: string
        }
        Insert: {
          barber_id: string
          created_at?: string
          ends_at: string
          id?: string
          starts_at: string
        }
        Update: {
          barber_id?: string
          created_at?: string
          ends_at?: string
          id?: string
          starts_at?: string
        }
        Relationships: []
      }
      booking_slots: {
        Row: {
          booking_id: string
          slot_id: string
        }
        Insert: {
          booking_id: string
          slot_id: string
        }
        Update: {
          booking_id?: string
          slot_id?: string
        }
        Relationships: []
      }
      bookings: {
        Row: {
          created_at: string
          customer_id: string
          id: string
          paid_at: string | null
          payout_id: string | null
          price: number
          service_id: string
          status: string
          stripe_payment_intent_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          customer_id: string
          id?: string
          paid_at?: string | null
          payout_id?: string | null
          price: number
          service_id: string
          status?: string
          stripe_payment_intent_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          id?: string
          paid_at?: string | null
          payout_id?: string | null
          price?: number
          service_id?: string
          status?: string
          stripe_payment_intent_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      commission_rates: {
        Row: {
          effective_from: string
          id: string
          note: string | null
          platform_pct: number
        }
        Insert: {
          effective_from: string
          id?: string
          note?: string | null
          platform_pct: number
        }
        Update: {
          effective_from?: string
          id?: string
          note?: string | null
          platform_pct?: number
        }
        Relationships: []
      }
      payouts: {
        Row: {
          bank_reference: string | null
          bookings_count: number
          created_at: string
          created_by: string | null
          gross: number
          id: string
          marked_transferred_at: string | null
          note: string | null
          platform_cut: number
          platform_pct: number
          shop_cut: number
          shop_id: string
          shop_name: string | null
          status: string
          transferred_by: string | null
        }
        Insert: {
          bank_reference?: string | null
          bookings_count?: number
          created_at?: string
          created_by?: string | null
          gross?: number
          id?: string
          marked_transferred_at?: string | null
          note?: string | null
          platform_cut?: number
          platform_pct: number
          shop_cut?: number
          shop_id: string
          shop_name?: string | null
          status?: string
          transferred_by?: string | null
        }
        Update: {
          bank_reference?: string | null
          bookings_count?: number
          created_at?: string
          created_by?: string | null
          gross?: number
          id?: string
          marked_transferred_at?: string | null
          note?: string | null
          platform_cut?: number
          platform_pct?: number
          shop_cut?: number
          shop_id?: string
          shop_name?: string | null
          status?: string
          transferred_by?: string | null
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          currency: string
          currency_minor_units: number
          id: boolean
          slot_minutes: number
          updated_at: string
        }
        Insert: {
          currency?: string
          currency_minor_units?: number
          id?: boolean
          slot_minutes?: number
          updated_at?: string
        }
        Update: {
          currency?: string
          currency_minor_units?: number
          id?: boolean
          slot_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          bank_account_name: string | null
          bank_account_number: string | null
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          role: string
        }
        Insert: {
          bank_account_name?: string | null
          bank_account_number?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          role?: string
        }
        Update: {
          bank_account_name?: string | null
          bank_account_number?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          role?: string
        }
        Relationships: []
      }
      services: {
        Row: {
          barber_id: string
          category: string
          created_at: string
          id: string
          name: string
          price: number
          required_slots: number
        }
        Insert: {
          barber_id: string
          category: string
          created_at?: string
          id?: string
          name: string
          price: number
          required_slots: number
        }
        Update: {
          barber_id?: string
          category?: string
          created_at?: string
          id?: string
          name?: string
          price?: number
          required_slots?: number
        }
        Relationships: []
      }
      style_refs: {
        Row: {
          category: string
          created_at: string
          description: string
          embedding: string | null
          id: string
          name: string
        }
        Insert: {
          category: string
          created_at?: string
          description: string
          embedding?: string | null
          id?: string
          name: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          embedding?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
    }
    Views: {
      barbers_public: {
        Row: {
          address: string | null
          created_at: string | null
          id: string | null
          intro: string | null
          name: string | null
          shop_id: string | null
        }
        Insert: {
          address?: string | null
          created_at?: string | null
          id?: string | null
          intro?: string | null
          name?: string | null
          shop_id?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string | null
          id?: string | null
          intro?: string | null
          name?: string | null
          shop_id?: string | null
        }
        Relationships: []
      }
      bookings_with_start: {
        Row: {
          created_at: string | null
          customer_id: string | null
          ends_at: string | null
          id: string | null
          paid_at: string | null
          payout_id: string | null
          price: number | null
          service_id: string | null
          starts_at: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          customer_id?: string | null
          ends_at?: never
          id?: string | null
          paid_at?: string | null
          payout_id?: string | null
          price?: number | null
          service_id?: string | null
          starts_at?: never
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          customer_id?: string | null
          ends_at?: never
          id?: string | null
          paid_at?: string | null
          payout_id?: string | null
          price?: number | null
          service_id?: string | null
          starts_at?: never
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      owed_bookings: {
        Row: {
          barber_id: string | null
          barber_name: string | null
          booking_id: string | null
          customer_id: string | null
          paid_at: string | null
          platform_cut: number | null
          platform_pct: number | null
          price: number | null
          shop_cut: number | null
          shop_id: string | null
          shop_name: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      build_payout: {
        Args: { p_booking_ids: string[]; p_note?: string }
        Returns: string
      }
      cancel_payout: { Args: { p_payout_id: string }; Returns: undefined }
      create_booking: {
        Args: { p_service_id: string; p_start_slot_id: string }
        Returns: string
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      mark_payout_transferred: {
        Args: { p_bank_reference?: string; p_payout_id: string }
        Returns: undefined
      }
      match_style_refs: {
        Args: { match_count?: number; query_embedding: string }
        Returns: {
          category: string
          description: string
          id: string
          name: string
          similarity: number
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
