export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      attendance_events: {
        Row: {
          checked_in_at: string
          checked_out_at: string | null
          checkout_type: string | null
          client_scan_id: string | null
          created_at: string
          entered_by: string | null
          gym_id: string
          id: string
          member_id: string
          source: string
          visit_day: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        Insert: {
          checked_in_at?: string
          checked_out_at?: string | null
          checkout_type?: string | null
          client_scan_id?: string | null
          created_at?: string
          entered_by?: string | null
          gym_id: string
          id?: string
          member_id: string
          source?: string
          visit_day: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          checked_in_at?: string
          checked_out_at?: string | null
          checkout_type?: string | null
          client_scan_id?: string | null
          created_at?: string
          entered_by?: string | null
          gym_id?: string
          id?: string
          member_id?: string
          source?: string
          visit_day?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_events_entered_by_fkey"
            columns: ["entered_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_events_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_events_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_events_voided_by_fkey"
            columns: ["voided_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_disclosure_requests: {
        Row: {
          answer: string | null
          answer_due_at: string
          answered_at: string | null
          answered_by: string | null
          audit_log_id: string
          gym_id: string
          id: string
          question: string
          requested_at: string
          requested_by: string
        }
        Insert: {
          answer?: string | null
          answer_due_at: string
          answered_at?: string | null
          answered_by?: string | null
          audit_log_id: string
          gym_id: string
          id?: string
          question: string
          requested_at?: string
          requested_by: string
        }
        Update: {
          answer?: string | null
          answer_due_at?: string
          answered_at?: string | null
          answered_by?: string | null
          audit_log_id?: string
          gym_id?: string
          id?: string
          question?: string
          requested_at?: string
          requested_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_disclosure_requests_answered_by_fkey"
            columns: ["answered_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_disclosure_requests_audit_log_id_fkey"
            columns: ["audit_log_id"]
            referencedRelation: "audit_log"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_disclosure_requests_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_disclosure_requests_requested_by_fkey"
            columns: ["requested_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action_type: string
          actor_display_name: string
          actor_id: string | null
          created_at: string
          gym_id: string | null
          id: string
          metadata: Json
          target_entity_id: string | null
          target_entity_type: string | null
        }
        Insert: {
          action_type: string
          actor_display_name: string
          actor_id?: string | null
          created_at?: string
          gym_id?: string | null
          id?: string
          metadata?: Json
          target_entity_id?: string | null
          target_entity_type?: string | null
        }
        Update: {
          action_type?: string
          actor_display_name?: string
          actor_id?: string | null
          created_at?: string
          gym_id?: string | null
          id?: string
          metadata?: Json
          target_entity_id?: string | null
          target_entity_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_actor_id_fkey"
            columns: ["actor_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      cities: {
        Row: {
          country_code: string
          created_at: string
          id: string
          lat: number | null
          lng: number | null
          name: string
          slug: string
          updated_at: string
        }
        Insert: {
          country_code: string
          created_at?: string
          id?: string
          lat?: number | null
          lng?: number | null
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          country_code?: string
          created_at?: string
          id?: string
          lat?: number | null
          lng?: number | null
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cities_country_code_fkey"
            columns: ["country_code"]
            referencedRelation: "countries"
            referencedColumns: ["code"]
          },
        ]
      }
      city_aliases: {
        Row: {
          alias: string
          alias_norm: string
          city_id: string
          country_code: string
          id: string
          is_name: boolean
        }
        Insert: {
          alias: string
          alias_norm: string
          city_id: string
          country_code: string
          id?: string
          is_name?: boolean
        }
        Update: {
          alias?: string
          alias_norm?: string
          city_id?: string
          country_code?: string
          id?: string
          is_name?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "city_aliases_city_id_fkey"
            columns: ["city_id"]
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_aliases_country_code_fkey"
            columns: ["country_code"]
            referencedRelation: "countries"
            referencedColumns: ["code"]
          },
        ]
      }
      city_slug_history: {
        Row: {
          city_id: string
          country_code: string
          created_at: string
          expires_at: string
          id: string
          old_slug: string
        }
        Insert: {
          city_id: string
          country_code: string
          created_at?: string
          expires_at: string
          id?: string
          old_slug: string
        }
        Update: {
          city_id?: string
          country_code?: string
          created_at?: string
          expires_at?: string
          id?: string
          old_slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "city_slug_history_city_id_fkey"
            columns: ["city_id"]
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_slug_history_country_code_fkey"
            columns: ["country_code"]
            referencedRelation: "countries"
            referencedColumns: ["code"]
          },
        ]
      }
      class_bookings: {
        Row: {
          attended_at: string | null
          class_session_id: string
          created_at: string
          gym_id: string
          id: string
          member_id: string
        }
        Insert: {
          attended_at?: string | null
          class_session_id: string
          created_at?: string
          gym_id: string
          id?: string
          member_id: string
        }
        Update: {
          attended_at?: string | null
          class_session_id?: string
          created_at?: string
          gym_id?: string
          id?: string
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_bookings_class_session_id_fkey"
            columns: ["class_session_id"]
            referencedRelation: "class_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_bookings_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_bookings_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      class_schedule_slots: {
        Row: {
          class_id: string
          created_at: string
          gym_id: string
          id: string
          start_time: string
          weekday: number
        }
        Insert: {
          class_id: string
          created_at?: string
          gym_id: string
          id?: string
          start_time: string
          weekday: number
        }
        Update: {
          class_id?: string
          created_at?: string
          gym_id?: string
          id?: string
          start_time?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "class_schedule_slots_class_id_fkey"
            columns: ["class_id"]
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_schedule_slots_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      class_sessions: {
        Row: {
          cancelled_at: string | null
          class_id: string
          created_at: string
          gym_id: string
          id: string
          scheduled_at: string
        }
        Insert: {
          cancelled_at?: string | null
          class_id: string
          created_at?: string
          gym_id: string
          id?: string
          scheduled_at: string
        }
        Update: {
          cancelled_at?: string | null
          class_id?: string
          created_at?: string
          gym_id?: string
          id?: string
          scheduled_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_sessions_class_id_fkey"
            columns: ["class_id"]
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_sessions_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      classes: {
        Row: {
          cancelled_at: string | null
          cancelled_by: string | null
          capacity: number
          coach_id: string
          created_at: string
          description: string | null
          gym_id: string
          id: string
          name: string
          one_off_session_at: string | null
          recurrence_days: number[] | null
          recurrence_start_date: string | null
          recurrence_time: string | null
          schedule_type: string
        }
        Insert: {
          cancelled_at?: string | null
          cancelled_by?: string | null
          capacity: number
          coach_id: string
          created_at?: string
          description?: string | null
          gym_id: string
          id?: string
          name: string
          one_off_session_at?: string | null
          recurrence_days?: number[] | null
          recurrence_start_date?: string | null
          recurrence_time?: string | null
          schedule_type: string
        }
        Update: {
          cancelled_at?: string | null
          cancelled_by?: string | null
          capacity?: number
          coach_id?: string
          created_at?: string
          description?: string | null
          gym_id?: string
          id?: string
          name?: string
          one_off_session_at?: string | null
          recurrence_days?: number[] | null
          recurrence_start_date?: string | null
          recurrence_time?: string | null
          schedule_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "classes_cancelled_by_fkey"
            columns: ["cancelled_by"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classes_coach_id_fkey"
            columns: ["coach_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classes_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_assignments: {
        Row: {
          coach_id: string
          created_at: string
          ended_at: string | null
          gym_id: string
          id: string
          member_id: string
          started_at: string
        }
        Insert: {
          coach_id: string
          created_at?: string
          ended_at?: string | null
          gym_id: string
          id?: string
          member_id: string
          started_at?: string
        }
        Update: {
          coach_id?: string
          created_at?: string
          ended_at?: string | null
          gym_id?: string
          id?: string
          member_id?: string
          started_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_assignments_coach_id_fkey"
            columns: ["coach_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coach_assignments_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coach_assignments_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      countries: {
        Row: {
          code: string
          name_en: string
          name_fr: string
        }
        Insert: {
          code: string
          name_en: string
          name_fr: string
        }
        Update: {
          code?: string
          name_en?: string
          name_fr?: string
        }
        Relationships: []
      }
      device_push_tokens: {
        Row: {
          created_at: string
          expo_push_token: string
          id: string
          platform: Database["public"]["Enums"]["device_platform"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          expo_push_token: string
          id?: string
          platform: Database["public"]["Enums"]["device_platform"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expo_push_token?: string
          id?: string
          platform?: Database["public"]["Enums"]["device_platform"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_push_tokens_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_library: {
        Row: {
          created_at: string
          gym_id: string | null
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          gym_id?: string | null
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          gym_id?: string | null
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercise_library_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      front_desk_alerts: {
        Row: {
          created_at: string
          dismissed_at: string | null
          dismissed_by: string | null
          expiry_date: string | null
          gym_id: string
          id: string
          kind: string
          member_id: string
          status: Database["public"]["Enums"]["subscription_status"] | null
        }
        Insert: {
          created_at?: string
          dismissed_at?: string | null
          dismissed_by?: string | null
          expiry_date?: string | null
          gym_id: string
          id?: string
          kind?: string
          member_id: string
          status?: Database["public"]["Enums"]["subscription_status"] | null
        }
        Update: {
          created_at?: string
          dismissed_at?: string | null
          dismissed_by?: string | null
          expiry_date?: string | null
          gym_id?: string
          id?: string
          kind?: string
          member_id?: string
          status?: Database["public"]["Enums"]["subscription_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "front_desk_alerts_dismissed_by_fkey"
            columns: ["dismissed_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "front_desk_alerts_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "front_desk_alerts_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      gym_data_escalations: {
        Row: {
          actor_id: string
          expires_at: string
          granted_at: string
          gym_id: string
          id: string
          reason: string
          revoke_reason: string | null
          revoked_at: string | null
          revoked_by: string | null
        }
        Insert: {
          actor_id: string
          expires_at: string
          granted_at?: string
          gym_id: string
          id?: string
          reason: string
          revoke_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
        }
        Update: {
          actor_id?: string
          expires_at?: string
          granted_at?: string
          gym_id?: string
          id?: string
          reason?: string
          revoke_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gym_data_escalations_actor_id_fkey"
            columns: ["actor_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gym_data_escalations_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gym_data_escalations_revoked_by_fkey"
            columns: ["revoked_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      guest_sessions: {
        Row: {
          consumed_at: string | null
          covered_attendance_id: string | null
          covered_booking_id: string | null
          covered_day: string | null
          covered_kind: string | null
          created_at: string
          gym_id: string
          id: string
          loyalty_grant_id: string | null
          loyalty_grant_event_type: string | null
          member_id: string
          payment_id: string | null
          usable_until: string
          validity_mode: string | null
          voided_at: string | null
        }
        Insert: {
          consumed_at?: string | null
          covered_attendance_id?: string | null
          covered_booking_id?: string | null
          covered_day?: string | null
          covered_kind?: string | null
          created_at?: string
          gym_id: string
          id?: string
          loyalty_grant_id?: string | null
          member_id: string
          payment_id?: string | null
          usable_until: string
          validity_mode?: string | null
          voided_at?: string | null
        }
        Update: {
          consumed_at?: string | null
          covered_attendance_id?: string | null
          covered_booking_id?: string | null
          covered_day?: string | null
          covered_kind?: string | null
          created_at?: string
          gym_id?: string
          id?: string
          loyalty_grant_id?: string | null
          member_id?: string
          payment_id?: string | null
          usable_until?: string
          validity_mode?: string | null
          voided_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "guest_sessions_covered_attendance_id_fkey"
            columns: ["covered_attendance_id"]
            referencedRelation: "attendance_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guest_sessions_covered_booking_id_fkey"
            columns: ["covered_booking_id"]
            referencedRelation: "class_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guest_sessions_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guest_sessions_loyalty_grant_fkey"
            columns: ["loyalty_grant_id", "loyalty_grant_event_type"]
            referencedRelation: "loyalty_events"
            referencedColumns: ["id", "event_type"]
          },
          {
            foreignKeyName: "guest_sessions_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guest_sessions_payment_id_fkey"
            columns: ["payment_id"]
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      gym_page_media: {
        Row: {
          attestation_version: string
          attested_at: string
          created_at: string
          deleted_at: string | null
          derivative_key: string
          gym_id: string
          id: string
          kind: string
          original_key: string
          original_purged_at: string | null
          purged_at: string | null
          sort_order: number
          uploaded_by: string | null
        }
        Insert: {
          attestation_version: string
          attested_at: string
          created_at?: string
          deleted_at?: string | null
          derivative_key: string
          gym_id: string
          id?: string
          kind: string
          original_key: string
          sort_order?: number
          uploaded_by?: string | null
        }
        Update: {
          attestation_version?: string
          attested_at?: string
          created_at?: string
          deleted_at?: string | null
          derivative_key?: string
          gym_id?: string
          id?: string
          kind?: string
          original_key?: string
          original_purged_at?: string | null
          purged_at?: string | null
          sort_order?: number
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gym_page_media_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      gym_pages: {
        Row: {
          content: Json
          gym_id: string
          page_name_id: string | null
          published_at: string | null
          schema_version: number
          taken_down_at: string | null
          taken_down_note: string | null
          taken_down_reason: string | null
          template: string
          unpublished_at: string | null
          unpublished_reason: string | null
          updated_at: string
        }
        Insert: {
          content?: Json
          gym_id: string
          page_name_id?: string | null
          published_at?: string | null
          schema_version?: number
          taken_down_at?: string | null
          taken_down_note?: string | null
          taken_down_reason?: string | null
          template: string
          unpublished_at?: string | null
          unpublished_reason?: string | null
          updated_at?: string
        }
        Update: {
          content?: Json
          gym_id?: string
          page_name_id?: string | null
          published_at?: string | null
          schema_version?: number
          taken_down_at?: string | null
          taken_down_note?: string | null
          taken_down_reason?: string | null
          template?: string
          unpublished_at?: string | null
          unpublished_reason?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gym_pages_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gym_pages_gym_page_name_fkey"
            columns: ["gym_id", "page_name_id"]
            referencedRelation: "page_names"
            referencedColumns: ["gym_id", "id"]
          },
        ]
      }
      gym_payment_credentials: {
        Row: {
          business_id_masked: string
          business_id_plain: string | null
          connected_at: string
          connected_by: string | null
          credentials_secret_id: string
          gym_id: string
          id: string
          needs_attention: boolean
          provider_key: string
          retired_at: string | null
          secret_deleted_at: string | null
          updated_at: string
        }
        Insert: {
          business_id_masked: string
          business_id_plain?: string | null
          connected_at?: string
          connected_by?: string | null
          credentials_secret_id: string
          gym_id: string
          id?: string
          needs_attention?: boolean
          provider_key: string
          retired_at?: string | null
          secret_deleted_at?: string | null
          updated_at?: string
        }
        Update: {
          business_id_masked?: string
          business_id_plain?: string | null
          connected_at?: string
          connected_by?: string | null
          credentials_secret_id?: string
          gym_id?: string
          id?: string
          needs_attention?: boolean
          provider_key?: string
          retired_at?: string | null
          secret_deleted_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gym_payment_credentials_connected_by_fkey"
            columns: ["connected_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gym_payment_credentials_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gym_payment_credentials_provider_key_fkey"
            columns: ["provider_key"]
            referencedRelation: "payment_providers"
            referencedColumns: ["provider_key"]
          },
        ]
      }
      gyms: {
        Row: {
          alert_auto_dismiss_minutes: number
          allow_gymos_support: boolean
          capacity: number | null
          category: string
          charge_guests_per_session: boolean
          checkin_timeout_hours: number
          city_id: string | null
          class_booking_cancellation_cutoff_minutes: number
          closing_time: string | null
          country: string
          created_at: string
          default_language: string
          excluded_from_metrics: boolean
          grace_period_days: number
          gym_token: string
          id: string
          logo_url: string | null
          loyalty_enabled: boolean
          loyalty_guest_threshold: number | null
          loyalty_renewal_threshold: number | null
          loyalty_reward_days: number | null
          member_cap_override: number | null
          name: string
          opening_time: string | null
          page_about_en: string | null
          page_about_fr: string | null
          page_address: string | null
          page_city: string | null
          page_contact_phone: string | null
          page_contact_whatsapp: string | null
          page_hours: Json | null
          page_lat: number | null
          page_lng: number | null
          page_services_en: string | null
          page_services_fr: string | null
          primary_color: string | null
          registration_fee: number
          saas_billing_anchor_date: string
          saas_billing_interval: Database["public"]["Enums"]["billing_interval"]
          saas_billing_status: Database["public"]["Enums"]["saas_billing_status"]
          saas_grace_period_days: number
          session_validity: string
          status: Database["public"]["Enums"]["gym_status"]
          tier_id: string
          timezone: string
        }
        Insert: {
          alert_auto_dismiss_minutes?: number
          allow_gymos_support?: boolean
          capacity?: number | null
          category?: string
          charge_guests_per_session?: boolean
          checkin_timeout_hours?: number
          city_id?: string | null
          class_booking_cancellation_cutoff_minutes?: number
          closing_time?: string | null
          country?: string
          created_at?: string
          default_language?: string
          excluded_from_metrics?: boolean
          grace_period_days?: number
          gym_token?: string
          id?: string
          logo_url?: string | null
          loyalty_enabled?: boolean
          loyalty_guest_threshold?: number | null
          loyalty_renewal_threshold?: number | null
          loyalty_reward_days?: number | null
          member_cap_override?: number | null
          name: string
          opening_time?: string | null
          page_about_en?: string | null
          page_about_fr?: string | null
          page_address?: string | null
          page_city?: string | null
          page_contact_phone?: string | null
          page_contact_whatsapp?: string | null
          page_hours?: Json | null
          page_lat?: number | null
          page_lng?: number | null
          page_services_en?: string | null
          page_services_fr?: string | null
          primary_color?: string | null
          registration_fee?: number
          saas_billing_anchor_date?: string
          saas_billing_interval?: Database["public"]["Enums"]["billing_interval"]
          saas_billing_status?: Database["public"]["Enums"]["saas_billing_status"]
          saas_grace_period_days?: number
          session_validity?: string
          status?: Database["public"]["Enums"]["gym_status"]
          tier_id: string
          timezone?: string
        }
        Update: {
          alert_auto_dismiss_minutes?: number
          allow_gymos_support?: boolean
          capacity?: number | null
          category?: string
          charge_guests_per_session?: boolean
          checkin_timeout_hours?: number
          city_id?: string | null
          class_booking_cancellation_cutoff_minutes?: number
          closing_time?: string | null
          country?: string
          created_at?: string
          default_language?: string
          excluded_from_metrics?: boolean
          grace_period_days?: number
          gym_token?: string
          id?: string
          logo_url?: string | null
          loyalty_enabled?: boolean
          loyalty_guest_threshold?: number | null
          loyalty_renewal_threshold?: number | null
          loyalty_reward_days?: number | null
          member_cap_override?: number | null
          name?: string
          opening_time?: string | null
          page_about_en?: string | null
          page_about_fr?: string | null
          page_address?: string | null
          page_city?: string | null
          page_contact_phone?: string | null
          page_contact_whatsapp?: string | null
          page_hours?: Json | null
          page_lat?: number | null
          page_lng?: number | null
          page_services_en?: string | null
          page_services_fr?: string | null
          primary_color?: string | null
          registration_fee?: number
          saas_billing_anchor_date?: string
          saas_billing_interval?: Database["public"]["Enums"]["billing_interval"]
          saas_billing_status?: Database["public"]["Enums"]["saas_billing_status"]
          saas_grace_period_days?: number
          session_validity?: string
          status?: Database["public"]["Enums"]["gym_status"]
          tier_id?: string
          timezone?: string
        }
        Relationships: [
          {
            foreignKeyName: "gyms_city_id_fkey"
            columns: ["city_id"]
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gyms_tier_id_fkey"
            columns: ["tier_id"]
            referencedRelation: "tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      job_runs: {
        Row: {
          error: string | null
          finished_at: string | null
          id: string
          job_name: string
          started_at: string
          status: Database["public"]["Enums"]["job_status"] | null
        }
        Insert: {
          error?: string | null
          finished_at?: string | null
          id?: string
          job_name: string
          started_at?: string
          status?: Database["public"]["Enums"]["job_status"] | null
        }
        Update: {
          error?: string | null
          finished_at?: string | null
          id?: string
          job_name?: string
          started_at?: string
          status?: Database["public"]["Enums"]["job_status"] | null
        }
        Relationships: []
      }
      loyalty_events: {
        Row: {
          counter: string
          details: Json
          event_type: string
          gym_id: string
          id: string
          member_id: string
          occurred_at: string
          origin_id: string
        }
        Insert: {
          counter: string
          details?: Json
          event_type: string
          gym_id: string
          id?: string
          member_id: string
          occurred_at?: string
          origin_id: string
        }
        Update: {
          counter?: string
          details?: Json
          event_type?: string
          gym_id?: string
          id?: string
          member_id?: string
          occurred_at?: string
          origin_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_events_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loyalty_events_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      loyalty_progress: {
        Row: {
          guest_last_event_at: string | null
          guest_stamps: number
          gym_id: string
          member_id: string
          subscriber_last_event_at: string | null
          subscriber_stamps: number
        }
        Insert: {
          guest_last_event_at?: string | null
          guest_stamps?: number
          gym_id: string
          member_id: string
          subscriber_last_event_at?: string | null
          subscriber_stamps?: number
        }
        Update: {
          guest_last_event_at?: string | null
          guest_stamps?: number
          gym_id?: string
          member_id?: string
          subscriber_last_event_at?: string | null
          subscriber_stamps?: number
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_progress_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loyalty_progress_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      member_preferences: {
        Row: {
          class_reminder_opted_out: boolean
          created_at: string
          gym_id: string
          id: string
          leaderboard_hidden: boolean
          leaderboard_notice_seen_at: string | null
          member_id: string
          quiet_gym_alerts_opted_out: boolean
          streak_reminder_opted_out: boolean
          updated_at: string
        }
        Insert: {
          class_reminder_opted_out?: boolean
          created_at?: string
          gym_id: string
          id?: string
          leaderboard_hidden?: boolean
          leaderboard_notice_seen_at?: string | null
          member_id: string
          quiet_gym_alerts_opted_out?: boolean
          streak_reminder_opted_out?: boolean
          updated_at?: string
        }
        Update: {
          class_reminder_opted_out?: boolean
          created_at?: string
          gym_id?: string
          id?: string
          leaderboard_hidden?: boolean
          leaderboard_notice_seen_at?: string | null
          member_id?: string
          quiet_gym_alerts_opted_out?: boolean
          streak_reminder_opted_out?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_preferences_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_preferences_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      member_weekly_goals: {
        Row: {
          created_at: string
          effective_week: string
          goal: number
          gym_id: string
          member_id: string
        }
        Insert: {
          created_at?: string
          effective_week: string
          goal: number
          gym_id: string
          member_id: string
        }
        Update: {
          created_at?: string
          effective_week?: string
          goal?: number
          gym_id?: string
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_weekly_goals_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_weekly_goals_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      members: {
        Row: {
          birth_year: number | null
          created_at: string
          created_by_support: boolean
          deactivated_at: string | null
          dob: string | null
          email: string | null
          emergency_contact: string | null
          experience_level: string | null
          goal: string | null
          gym_id: string
          height_cm: number | null
          id: string
          join_date: string
          name: string
          neighborhood: string | null
          onboarding_completed_at: string | null
          phone: string | null
          photo_url: string | null
          profession: string | null
          registration_fee_settled_at: string | null
          role: Database["public"]["Enums"]["member_role"]
          starting_weight_kg: number | null
          user_id: string
        }
        Insert: {
          birth_year?: number | null
          created_at?: string
          created_by_support?: boolean
          deactivated_at?: string | null
          dob?: string | null
          email?: string | null
          emergency_contact?: string | null
          experience_level?: string | null
          goal?: string | null
          gym_id: string
          height_cm?: number | null
          id?: string
          join_date?: string
          name: string
          neighborhood?: string | null
          onboarding_completed_at?: string | null
          phone?: string | null
          photo_url?: string | null
          profession?: string | null
          registration_fee_settled_at?: string | null
          role: Database["public"]["Enums"]["member_role"]
          starting_weight_kg?: number | null
          user_id: string
        }
        Update: {
          birth_year?: number | null
          created_at?: string
          created_by_support?: boolean
          deactivated_at?: string | null
          dob?: string | null
          email?: string | null
          emergency_contact?: string | null
          experience_level?: string | null
          goal?: string | null
          gym_id?: string
          height_cm?: number | null
          id?: string
          join_date?: string
          name?: string
          neighborhood?: string | null
          onboarding_completed_at?: string | null
          phone?: string | null
          photo_url?: string | null
          profession?: string | null
          registration_fee_settled_at?: string | null
          role?: Database["public"]["Enums"]["member_role"]
          starting_weight_kg?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "members_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "members_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      messaging_provider_config: {
        Row: {
          id: string
          instance_id: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          instance_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          instance_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messaging_provider_config_updated_by_fkey"
            columns: ["updated_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          gym_id: string
          id: string
          member_id: string
          read_at: string | null
          title: string
          type: string
        }
        Insert: {
          body: string
          created_at?: string
          gym_id: string
          id?: string
          member_id: string
          read_at?: string | null
          title: string
          type: string
        }
        Update: {
          body?: string
          created_at?: string
          gym_id?: string
          id?: string
          member_id?: string
          read_at?: string | null
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      otp_resend_attempts: {
        Row: {
          locked_until: string | null
          phone: string
          resend_count: number
          updated_at: string
        }
        Insert: {
          locked_until?: string | null
          phone: string
          resend_count?: number
          updated_at?: string
        }
        Update: {
          locked_until?: string | null
          phone?: string
          resend_count?: number
          updated_at?: string
        }
        Relationships: []
      }
      page_name_words: {
        Row: {
          created_at: string
          created_by: string | null
          is_prefix: boolean
          kind: string
          word: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          is_prefix?: boolean
          kind: string
          word: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          is_prefix?: boolean
          kind?: string
          word?: string
        }
        Relationships: []
      }
      page_names: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_reason: string | null
          gym_id: string
          held_at: string | null
          held_reason: string | null
          id: string
          name: string
          origin: string
          reminded_at: string | null
          reserved_until: string | null
          state: string
          taken_down_at: string | null
        }
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_reason?: string | null
          gym_id: string
          held_at?: string | null
          held_reason?: string | null
          id?: string
          name: string
          origin: string
          reminded_at?: string | null
          reserved_until?: string | null
          state: string
          taken_down_at?: string | null
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_reason?: string | null
          gym_id?: string
          held_at?: string | null
          held_reason?: string | null
          id?: string
          name?: string
          origin?: string
          reminded_at?: string | null
          reserved_until?: string | null
          state?: string
          taken_down_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "page_names_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_discrepancies: {
        Row: {
          details: Json
          detected_at: string
          discrepancy_type: Database["public"]["Enums"]["payment_discrepancy_type"]
          gym_id: string | null
          id: string
          payment_id: string | null
          webhook_event_id: string | null
        }
        Insert: {
          details?: Json
          detected_at?: string
          discrepancy_type: Database["public"]["Enums"]["payment_discrepancy_type"]
          gym_id?: string | null
          id?: string
          payment_id?: string | null
          webhook_event_id?: string | null
        }
        Update: {
          details?: Json
          detected_at?: string
          discrepancy_type?: Database["public"]["Enums"]["payment_discrepancy_type"]
          gym_id?: string | null
          id?: string
          payment_id?: string | null
          webhook_event_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_discrepancies_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_discrepancies_payment_id_fkey"
            columns: ["payment_id"]
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_discrepancies_webhook_event_id_fkey"
            columns: ["webhook_event_id"]
            referencedRelation: "payment_webhook_events"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_providers: {
        Row: {
          created_at: string
          display_name: string
          id: string
          is_active: boolean
          provider_key: string
        }
        Insert: {
          created_at?: string
          display_name: string
          id?: string
          is_active?: boolean
          provider_key: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          is_active?: boolean
          provider_key?: string
        }
        Relationships: []
      }
      payment_webhook_events: {
        Row: {
          amount: number
          currency: string
          id: string
          matched_payment_id: string | null
          matched_saas_billing_payment_id: string | null
          provider_key: string
          provider_transaction_ref: string
          raw_payload: Json
          received_at: string
          reference: string | null
          status: string
        }
        Insert: {
          amount: number
          currency: string
          id?: string
          matched_payment_id?: string | null
          matched_saas_billing_payment_id?: string | null
          provider_key: string
          provider_transaction_ref: string
          raw_payload: Json
          received_at?: string
          reference?: string | null
          status: string
        }
        Update: {
          amount?: number
          currency?: string
          id?: string
          matched_payment_id?: string | null
          matched_saas_billing_payment_id?: string | null
          provider_key?: string
          provider_transaction_ref?: string
          raw_payload?: Json
          received_at?: string
          reference?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_webhook_events_matched_payment_id_fkey"
            columns: ["matched_payment_id"]
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_webhook_events_matched_saas_billing_payment_id_fkey"
            columns: ["matched_saas_billing_payment_id"]
            referencedRelation: "saas_billing_payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_webhook_events_provider_key_fkey"
            columns: ["provider_key"]
            referencedRelation: "payment_providers"
            referencedColumns: ["provider_key"]
          },
        ]
      }
      payments: {
        Row: {
          actor_id: string | null
          amount: number
          created_at: string
          credentials_id: string | null
          currency: string
          flagged_reason: string | null
          gym_id: string
          id: string
          member_id: string
          method: string
          provider: string | null
          provider_fee_amount: number | null
          provider_transaction_ref: string | null
          purpose: string
          reason: string | null
          status: Database["public"]["Enums"]["payment_status"]
          subscription_id: string | null
          voided_at: string | null
        }
        Insert: {
          actor_id?: string | null
          amount: number
          created_at?: string
          credentials_id?: string | null
          currency?: string
          flagged_reason?: string | null
          gym_id: string
          id?: string
          member_id: string
          method: string
          provider?: string | null
          provider_fee_amount?: number | null
          provider_transaction_ref?: string | null
          purpose?: string
          reason?: string | null
          status: Database["public"]["Enums"]["payment_status"]
          subscription_id?: string | null
          voided_at?: string | null
        }
        Update: {
          actor_id?: string | null
          amount?: number
          created_at?: string
          credentials_id?: string | null
          currency?: string
          flagged_reason?: string | null
          gym_id?: string
          id?: string
          member_id?: string
          method?: string
          provider?: string | null
          provider_fee_amount?: number | null
          provider_transaction_ref?: string | null
          purpose?: string
          reason?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          subscription_id?: string | null
          voided_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_actor_id_fkey"
            columns: ["actor_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_provider_fkey"
            columns: ["provider"]
            referencedRelation: "payment_providers"
            referencedColumns: ["provider_key"]
          },
          {
            foreignKeyName: "payments_subscription_id_fkey"
            columns: ["subscription_id"]
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_subscription_id_fkey"
            columns: ["subscription_id"]
            referencedRelation: "subscriptions_current"
            referencedColumns: ["subscription_id"]
          },
        ]
      }
      platform_engagement_config: {
        Row: {
          comeback_visits: number
          comeback_window_days: number
          daily_streak_min: number
          goal_default: number
          goal_max: number
          goal_min: number
          id: string
          release_week_start: string | null
          reminder_window_end_hour: number
          reminder_window_start_hour: number
          shield_cap: number
          shield_every_weeks: number
        }
        Insert: {
          comeback_visits: number
          comeback_window_days: number
          daily_streak_min: number
          goal_default: number
          goal_max: number
          goal_min: number
          id?: string
          release_week_start?: string | null
          reminder_window_end_hour?: number
          reminder_window_start_hour?: number
          shield_cap: number
          shield_every_weeks: number
        }
        Update: {
          comeback_visits?: number
          comeback_window_days?: number
          daily_streak_min?: number
          goal_default?: number
          goal_max?: number
          goal_min?: number
          id?: string
          release_week_start?: string | null
          reminder_window_end_hour?: number
          reminder_window_start_hour?: number
          shield_cap?: number
          shield_every_weeks?: number
        }
        Relationships: []
      }
      platform_session_config: {
        Row: {
          free_session_validity_days: number
          id: string
          loyalty_idle_reset_days: number
          paid_session_validity_days: number
          single_use_visit_limit_minutes: number
        }
        Insert: {
          free_session_validity_days: number
          id?: string
          loyalty_idle_reset_days: number
          paid_session_validity_days: number
          single_use_visit_limit_minutes?: number
        }
        Update: {
          free_session_validity_days?: number
          id?: string
          loyalty_idle_reset_days?: number
          paid_session_validity_days?: number
          single_use_visit_limit_minutes?: number
        }
        Relationships: []
      }
      plans: {
        Row: {
          annual_discount_percent: number | null
          billing_interval: Database["public"]["Enums"]["billing_interval"]
          created_at: string
          currency: string
          duration_days: number | null
          gym_id: string
          id: string
          is_public: boolean
          name: string
          plan_type: Database["public"]["Enums"]["plan_type"]
          price: number
          public_label_en: string | null
          public_label_fr: string | null
        }
        Insert: {
          annual_discount_percent?: number | null
          billing_interval: Database["public"]["Enums"]["billing_interval"]
          created_at?: string
          currency?: string
          duration_days?: number | null
          gym_id: string
          id?: string
          is_public?: boolean
          name: string
          plan_type: Database["public"]["Enums"]["plan_type"]
          price: number
          public_label_en?: string | null
          public_label_fr?: string | null
        }
        Update: {
          annual_discount_percent?: number | null
          billing_interval?: Database["public"]["Enums"]["billing_interval"]
          created_at?: string
          currency?: string
          duration_days?: number | null
          gym_id?: string
          id?: string
          is_public?: boolean
          name?: string
          plan_type?: Database["public"]["Enums"]["plan_type"]
          price?: number
          public_label_en?: string | null
          public_label_fr?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plans_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      progress_entries: {
        Row: {
          arms_cm: number | null
          chest_cm: number | null
          client_entry_id: string | null
          deactivated_at: string | null
          gym_id: string
          hips_cm: number | null
          id: string
          logged_at: string
          member_id: string
          note: string | null
          thighs_cm: number | null
          waist_cm: number | null
          weight_kg: number | null
        }
        Insert: {
          arms_cm?: number | null
          chest_cm?: number | null
          client_entry_id?: string | null
          deactivated_at?: string | null
          gym_id: string
          hips_cm?: number | null
          id?: string
          logged_at?: string
          member_id: string
          note?: string | null
          thighs_cm?: number | null
          waist_cm?: number | null
          weight_kg?: number | null
        }
        Update: {
          arms_cm?: number | null
          chest_cm?: number | null
          client_entry_id?: string | null
          deactivated_at?: string | null
          gym_id?: string
          hips_cm?: number | null
          id?: string
          logged_at?: string
          member_id?: string
          note?: string | null
          thighs_cm?: number | null
          waist_cm?: number | null
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "progress_entries_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "progress_entries_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      progress_photos: {
        Row: {
          created_at: string
          gym_id: string
          id: string
          member_id: string
          photo_path: string
          progress_entry_id: string
          shared_with_coach: boolean
        }
        Insert: {
          created_at?: string
          gym_id: string
          id?: string
          member_id: string
          photo_path: string
          progress_entry_id: string
          shared_with_coach?: boolean
        }
        Update: {
          created_at?: string
          gym_id?: string
          id?: string
          member_id?: string
          photo_path?: string
          progress_entry_id?: string
          shared_with_coach?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "progress_photos_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "progress_photos_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "progress_photos_progress_entry_id_fkey"
            columns: ["progress_entry_id"]
            referencedRelation: "progress_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      refunds: {
        Row: {
          actor_id: string
          amount: number
          created_at: string
          currency: string
          gym_id: string
          id: string
          payment_id: string
          reason: string
        }
        Insert: {
          actor_id: string
          amount: number
          created_at?: string
          currency?: string
          gym_id: string
          id?: string
          payment_id: string
          reason: string
        }
        Update: {
          actor_id?: string
          amount?: number
          created_at?: string
          currency?: string
          gym_id?: string
          id?: string
          payment_id?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "refunds_actor_id_fkey"
            columns: ["actor_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_payment_id_fkey"
            columns: ["payment_id"]
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      saas_billing_notices: {
        Row: {
          billing_anchor_date_at_notice: string
          created_at: string
          email_error: string | null
          email_status: string
          gym_id: string
          id: string
          notice_day_offset: number
          sms_error: string | null
          sms_status: string
          whatsapp_error: string | null
          whatsapp_status: string
        }
        Insert: {
          billing_anchor_date_at_notice: string
          created_at?: string
          email_error?: string | null
          email_status: string
          gym_id: string
          id?: string
          notice_day_offset: number
          sms_error?: string | null
          sms_status: string
          whatsapp_error?: string | null
          whatsapp_status: string
        }
        Update: {
          billing_anchor_date_at_notice?: string
          created_at?: string
          email_error?: string | null
          email_status?: string
          gym_id?: string
          id?: string
          notice_day_offset?: number
          sms_error?: string | null
          sms_status?: string
          whatsapp_error?: string | null
          whatsapp_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "saas_billing_notices_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      saas_billing_payments: {
        Row: {
          amount: number
          billing_interval: Database["public"]["Enums"]["billing_interval"] | null
          created_at: string
          currency: string
          gym_id: string
          id: string
          provider: string | null
          provider_fee_amount: number | null
          provider_transaction_ref: string | null
          status: Database["public"]["Enums"]["payment_status"]
          tier_id: string | null
        }
        Insert: {
          amount: number
          billing_interval?: Database["public"]["Enums"]["billing_interval"] | null
          created_at?: string
          currency?: string
          gym_id: string
          id?: string
          provider?: string | null
          provider_fee_amount?: number | null
          provider_transaction_ref?: string | null
          status: Database["public"]["Enums"]["payment_status"]
          tier_id?: string | null
        }
        Update: {
          amount?: number
          billing_interval?: Database["public"]["Enums"]["billing_interval"] | null
          created_at?: string
          currency?: string
          gym_id?: string
          id?: string
          provider?: string | null
          provider_fee_amount?: number | null
          provider_transaction_ref?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          tier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "saas_billing_payments_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saas_billing_payments_provider_fkey"
            columns: ["provider"]
            referencedRelation: "payment_providers"
            referencedColumns: ["provider_key"]
          },
          {
            foreignKeyName: "saas_billing_payments_tier_id_fkey"
            columns: ["tier_id"]
            referencedRelation: "tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      session_attempts: {
        Row: {
          class_session_id: string | null
          scan_id: string | null
          source: string
          created_at: string
          gym_id: string
          id: string
          member_id: string
          scanned_at: string | null
        }
        Insert: {
          class_session_id?: string | null
          scan_id?: string | null
          source?: string
          created_at?: string
          gym_id: string
          id?: string
          member_id: string
          scanned_at?: string | null
        }
        Update: {
          class_session_id?: string | null
          scan_id?: string | null
          source?: string
          created_at?: string
          gym_id?: string
          id?: string
          member_id?: string
          scanned_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "session_attempts_class_session_id_fkey"
            columns: ["class_session_id"]
            referencedRelation: "class_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_attempts_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_attempts_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      session_notes: {
        Row: {
          coach_assignment_id: string
          coach_id: string
          created_at: string
          edited_at: string | null
          gym_id: string
          id: string
          member_id: string
          note_text: string
        }
        Insert: {
          coach_assignment_id: string
          coach_id: string
          created_at?: string
          edited_at?: string | null
          gym_id: string
          id?: string
          member_id: string
          note_text: string
        }
        Update: {
          coach_assignment_id?: string
          coach_id?: string
          created_at?: string
          edited_at?: string | null
          gym_id?: string
          id?: string
          member_id?: string
          note_text?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_notes_coach_assignment_id_fkey"
            columns: ["coach_assignment_id"]
            referencedRelation: "coach_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_notes_coach_id_fkey"
            columns: ["coach_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_notes_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_notes_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          created_at: string
          expiry_date: string | null
          gym_id: string
          id: string
          member_id: string
          plan_id: string
          start_date: string
          status: Database["public"]["Enums"]["subscription_status"]
        }
        Insert: {
          created_at?: string
          expiry_date?: string | null
          gym_id: string
          id?: string
          member_id: string
          plan_id: string
          start_date: string
          status: Database["public"]["Enums"]["subscription_status"]
        }
        Update: {
          created_at?: string
          expiry_date?: string | null
          gym_id?: string
          id?: string
          member_id?: string
          plan_id?: string
          start_date?: string
          status?: Database["public"]["Enums"]["subscription_status"]
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      support_action_identity: {
        Row: {
          gym_id: string
          id: string
          real_user_id: string
          recorded_at: string
          subject_id: string
          subject_table: string
        }
        Insert: {
          gym_id: string
          id?: string
          real_user_id: string
          recorded_at?: string
          subject_id: string
          subject_table: string
        }
        Update: {
          gym_id?: string
          id?: string
          real_user_id?: string
          recorded_at?: string
          subject_id?: string
          subject_table?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_action_identity_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      support_assignments: {
        Row: {
          activated_at: string | null
          created_at: string
          created_by: string | null
          ended_at: string | null
          gym_id: string
          id: string
          reason: string | null
          state: string
          suspended_by_switch: boolean
          support_user_id: string
          updated_at: string
        }
        Insert: {
          activated_at?: string | null
          created_at?: string
          created_by?: string | null
          ended_at?: string | null
          gym_id: string
          id?: string
          reason?: string | null
          state?: string
          suspended_by_switch?: boolean
          support_user_id: string
          updated_at?: string
        }
        Update: {
          activated_at?: string | null
          created_at?: string
          created_by?: string | null
          ended_at?: string | null
          gym_id?: string
          id?: string
          reason?: string | null
          state?: string
          suspended_by_switch?: boolean
          support_user_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_assignments_created_by_fkey"
            columns: ["created_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_assignments_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_assignments_support_user_id_fkey"
            columns: ["support_user_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      tiers: {
        Row: {
          annual_price: number
          created_at: string
          id: string
          member_cap: number | null
          monthly_price: number
          name: string
          price_locked: boolean
        }
        Insert: {
          annual_price: number
          created_at?: string
          id?: string
          member_cap?: number | null
          monthly_price: number
          name: string
          price_locked?: boolean
        }
        Update: {
          annual_price?: number
          created_at?: string
          id?: string
          member_cap?: number | null
          monthly_price?: number
          name?: string
          price_locked?: boolean
        }
        Relationships: []
      }
      users: {
        Row: {
          active_gym_id: string | null
          created_at: string
          display_name: string | null
          id: string
          is_super_admin: boolean
          is_support_proxy: boolean
          must_change_password: boolean
          phone: string | null
          photo_url: string | null
          preferred_language: string
          support_proxy_gym_id: string | null
        }
        Insert: {
          active_gym_id?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          is_super_admin?: boolean
          is_support_proxy?: boolean
          must_change_password?: boolean
          phone?: string | null
          photo_url?: string | null
          preferred_language?: string
          support_proxy_gym_id?: string | null
        }
        Update: {
          active_gym_id?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          is_super_admin?: boolean
          is_support_proxy?: boolean
          must_change_password?: boolean
          phone?: string | null
          photo_url?: string | null
          preferred_language?: string
          support_proxy_gym_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "users_active_gym_id_fkey"
            columns: ["active_gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "users_support_proxy_gym_id_fkey"
            columns: ["support_proxy_gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_plan_completions: {
        Row: {
          client_completion_id: string | null
          completed_at: string
          exercise_id: string
          gym_id: string
          id: string
          member_id: string
          plan_id: string
        }
        Insert: {
          client_completion_id?: string | null
          completed_at?: string
          exercise_id: string
          gym_id: string
          id?: string
          member_id: string
          plan_id: string
        }
        Update: {
          client_completion_id?: string | null
          completed_at?: string
          exercise_id?: string
          gym_id?: string
          id?: string
          member_id?: string
          plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_plan_completions_exercise_id_fkey"
            columns: ["exercise_id"]
            referencedRelation: "exercise_library"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_plan_completions_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_plan_completions_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_plan_completions_plan_id_fkey"
            columns: ["plan_id"]
            referencedRelation: "workout_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_plan_exercises: {
        Row: {
          exercise_id: string
          gym_id: string
          id: string
          member_id: string
          note: string | null
          order_index: number
          plan_id: string
          reps: number
          sets: number
        }
        Insert: {
          exercise_id: string
          gym_id: string
          id?: string
          member_id: string
          note?: string | null
          order_index: number
          plan_id: string
          reps: number
          sets: number
        }
        Update: {
          exercise_id?: string
          gym_id?: string
          id?: string
          member_id?: string
          note?: string | null
          order_index?: number
          plan_id?: string
          reps?: number
          sets?: number
        }
        Relationships: [
          {
            foreignKeyName: "workout_plan_exercises_exercise_id_fkey"
            columns: ["exercise_id"]
            referencedRelation: "exercise_library"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_plan_exercises_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_plan_exercises_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_plan_exercises_plan_id_fkey"
            columns: ["plan_id"]
            referencedRelation: "workout_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_plans: {
        Row: {
          coach_id: string
          created_at: string
          gym_id: string
          id: string
          member_id: string
          name: string
        }
        Insert: {
          coach_id: string
          created_at?: string
          gym_id: string
          id?: string
          member_id: string
          name: string
        }
        Update: {
          coach_id?: string
          created_at?: string
          gym_id?: string
          id?: string
          member_id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_plans_coach_id_fkey"
            columns: ["coach_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_plans_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_plans_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      attendance_counted: {
        Row: {
          checked_in_at: string | null
          checked_out_at: string | null
          checkout_type: string | null
          client_scan_id: string | null
          created_at: string | null
          gym_id: string | null
          id: string | null
          member_id: string | null
          source: string | null
          visit_day: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_events_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_events_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      class_sessions_with_match: {
        Row: {
          cancelled_at: string | null
          class_id: string | null
          class_session_id: string | null
          gym_id: string | null
          matches_slots: boolean | null
          scheduled_at: string | null
        }
        Relationships: [
          {
            foreignKeyName: "class_sessions_class_id_fkey"
            columns: ["class_id"]
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_sessions_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      member_visit_days: {
        Row: {
          gym_id: string | null
          member_id: string | null
          visit_day: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_events_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_events_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions_current: {
        Row: {
          deactivated_at: string | null
          expiry_date: string | null
          gym_id: string | null
          join_date: string | null
          member_id: string | null
          member_name: string | null
          member_phone: string | null
          plan_id: string | null
          plan_name: string | null
          plan_type: Database["public"]["Enums"]["plan_type"] | null
          start_date: string | null
          status: Database["public"]["Enums"]["subscription_status"] | null
          subscription_created_at: string | null
          subscription_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_gym_id_fkey"
            columns: ["gym_id"]
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_member_id_fkey"
            columns: ["member_id"]
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      acknowledge_milestone: { Args: { p_milestone: number }; Returns: number | null }
      activate_payment_provider: {
        Args: { p_provider_key: string }
        Returns: undefined
      }
      activate_support_account: {
        Args: { p_token: string }
        Returns: { ok: boolean; reason: string }[]
      }
      active_payment_provider: { Args: never; Returns: string }
      add_city: {
        Args: { p_aliases?: string[]; p_country_code: string; p_lat?: number; p_lng?: number; p_name: string; p_slug?: string }
        Returns: string
      }
      add_page_name_word: {
        Args: { p_kind: string; p_prefix?: boolean; p_word: string }
        Returns: undefined
      }
      add_session_note: {
        Args: { p_member_id: string; p_note_text: string }
        Returns: string
      }
      analytics_id: { Args: never; Returns: string }
      analytics_id_for_deletion: { Args: { p_user_id: string }; Returns: string }
      apply_saas_billing_credit: {
        Args: { p_days: number; p_gym_id: string }
        Returns: {
          new_anchor_date: string
          previous_anchor_date: string
        }[]
      }
      assign_coach: {
        Args: { p_coach_id: string; p_member_id: string }
        Returns: string
      }
      answer_audit_disclosure_request: {
        Args: { p_answer: string; p_request_id: string }
        Returns: { code: string; ok: boolean }[]
      }
      assign_support: {
        Args: { p_gym_id: string; p_reason: string; p_user_id: string }
        Returns: { assignment_id: string | null; code: string; ok: boolean }[]
      }
      book_class_session: {
        Args: { p_class_session_id: string }
        Returns: {
          attended_at: string | null
          class_session_id: string
          created_at: string
          gym_id: string
          id: string
          member_id: string
        }
        SetofOptions: {
          from: "*"
          to: "class_bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      caller_has_membership: { Args: never; Returns: boolean }
      cancel_class: { Args: { p_class_id: string }; Returns: Json }
      cancel_class_booking: {
        Args: { p_booking_id: string }
        Returns: undefined
      }
      check_in: {
        Args: { p_client_scan_id?: string; p_scanned_at?: string }
        Returns: {
          checked_in_at: string
          checked_out_at: string | null
          checkout_type: string | null
          client_scan_id: string | null
          created_at: string
          entered_by: string | null
          gym_id: string
          id: string
          member_id: string
          source: string
          visit_day: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "attendance_events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      check_otp_resend_allowed: {
        Args: { p_phone: string }
        Returns: {
          allowed: boolean
          locked_until: string
        }[]
      }
      check_out: {
        Args: never
        Returns: {
          checked_in_at: string
          checked_out_at: string | null
          checkout_type: string | null
          client_scan_id: string | null
          created_at: string
          entered_by: string | null
          gym_id: string
          id: string
          member_id: string
          source: string
          visit_day: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "attendance_events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      check_out_member: {
        Args: { p_member_id: string }
        Returns: {
          checked_in_at: string
          checked_out_at: string | null
          checkout_type: string | null
          client_scan_id: string | null
          created_at: string
          entered_by: string | null
          gym_id: string
          id: string
          member_id: string
          source: string
          visit_day: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "attendance_events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      claim_member_invite: {
        Args: { p_gym_id: string; p_member_id: string }
        Returns: string
      }
      claim_page_name: {
        Args: { p_gym_id: string; p_name: string }
        Returns: Json
      }
      complete_flagged_payment: {
        Args: { p_payment_id: string }
        Returns: undefined
      }
      complete_flagged_saas_billing_payment: {
        Args: { p_payment_id: string }
        Returns: undefined
      }
      complete_verified_payment: {
        Args: { p_fee_amount: number; p_payment_id: string }
        Returns: string
      }
      complete_verified_saas_billing_payment: {
        Args: { p_fee_amount: number; p_payment_id: string }
        Returns: undefined
      }
      confirm_renewal: {
        Args: {
          p_backdate?: boolean
          p_member_id: string
          p_method: string
          p_reason: string
        }
        Returns: Record<string, unknown>
      }
      confirm_support_assignment: {
        Args: { p_assignment_id: string; p_reason: string }
        Returns: { assignment_id: string | null; code: string; ok: boolean }[]
      }
      connect_gym_payment_credentials: {
        Args: {
          p_api_key: string
          p_business_id: string
          p_provider_key: string
          p_webhook_secret: string
        }
        Returns: undefined
      }
      correct_plan_eligibility: {
        Args: { p_member_id: string }
        Returns: {
          block_amount: number | null
          block_at: string | null
          block_method: string | null
          block_more: number | null
          block_payment_id: string | null
          block_refunded_amount: number | null
          block_state: string | null
          billing_interval: Database["public"]["Enums"]["billing_interval"]
          duration_days: number | null
          expiry_date: string | null
          plan_id: string
          plan_name: string
          plan_type: Database["public"]["Enums"]["plan_type"]
          price: number
          start_date: string
          status: Database["public"]["Enums"]["subscription_status"]
          subscription_id: string
        }[]
      }
      correct_subscription_plan: {
        Args: { p_member_id: string; p_new_plan_id: string; p_reason: string; p_subscription_id?: string }
        Returns: {
          expiry_date: string | null
          plan_id: string
          plan_name: string
          plan_type: Database["public"]["Enums"]["plan_type"]
          status: Database["public"]["Enums"]["subscription_status"]
          subscription_id: string
        }[]
      }
      create_class:
        | {
            Args: {
              p_capacity: number
              p_coach_id: string
              p_description: string
              p_name: string
              p_one_off_session_at: string
              p_recurrence_days: number[]
              p_recurrence_start_date: string
              p_recurrence_time: string
              p_schedule_type: string
            }
            Returns: string
          }
        | {
            Args: {
              p_capacity: number
              p_coach_id: string
              p_description: string
              p_name: string
              p_one_off_session_at: string
              p_recurrence_days: number[]
              p_recurrence_start_date: string
              p_recurrence_time: string
              p_schedule_type: string
              p_slots: Json
            }
            Returns: string
          }
      create_staff_member: {
        Args: {
          p_name: string
          p_phone: string
          p_role: Database["public"]["Enums"]["member_role"]
          p_user_id: string
        }
        Returns: {
          created_at: string
          deactivated_at: string | null
          dob: string | null
          email: string | null
          emergency_contact: string | null
          experience_level: string | null
          goal: string | null
          gym_id: string
          height_cm: number | null
          id: string
          join_date: string
          name: string
          onboarding_completed_at: string | null
          phone: string | null
          photo_url: string | null
          role: Database["public"]["Enums"]["member_role"]
          starting_weight_kg: number | null
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "members"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_support_account: {
        Args: { p_display_name: string; p_email: string; p_user_id: string }
        Returns: string
      }
      create_workout_plan: {
        Args: { p_exercises: Json; p_member_id: string; p_name: string }
        Returns: string
      }
      custom_access_token_hook: { Args: { event: Json }; Returns: Json }
      deactivate_staff_member: {
        Args: { p_member_id: string; p_reason: string }
        Returns: {
          created_at: string
          deactivated_at: string | null
          dob: string | null
          email: string | null
          emergency_contact: string | null
          experience_level: string | null
          goal: string | null
          gym_id: string
          height_cm: number | null
          id: string
          join_date: string
          name: string
          onboarding_completed_at: string | null
          phone: string | null
          photo_url: string | null
          role: Database["public"]["Enums"]["member_role"]
          starting_weight_kg: number | null
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "members"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      deactivate_support_account: {
        Args: { p_reason: string; p_user_id: string }
        Returns: { assignment_id: string | null; code: string; ok: boolean }[]
      }
      decide_held_page_name: {
        Args: { p_approve: boolean; p_id: string; p_reason: string }
        Returns: Json
      }
      delete_page_media: { Args: { p_media_id: string }; Returns: undefined }
      disconnect_gym_payment_credentials: {
        Args: { p_provider_key: string }
        Returns: undefined
      }
      edit_session_note: {
        Args: { p_note_id: string; p_note_text: string }
        Returns: undefined
      }
      effective_loyalty: { Args: { p_member_id: string }; Returns: Json }
      escalate_gym_data_access: {
        Args: { p_gym_id: string; p_reason: string }
        Returns: string
      }
      get_active_escalation_expiry: {
        Args: { p_gym_id: string }
        Returns: string
      }
      file_audit_disclosure_request: {
        Args: { p_audit_log_id: string; p_question: string }
        Returns: { answer_due_at: string | null; code: string; ok: boolean; request_id: string | null }[]
      }
      get_disclosure_inbox: {
        Args: never
        Returns: {
          answer: string | null
          answer_due_at: string
          answered_at: string | null
          audit_action_type: string
          audit_created_at: string
          audit_log_id: string
          gym_id: string
          gym_name: string
          id: string
          overdue: boolean
          question: string
          requested_at: string
        }[]
      }
      get_gym_disclosure_requests: {
        Args: never
        Returns: {
          answer: string | null
          answer_due_at: string
          answered_at: string | null
          audit_log_id: string
          id: string
          question: string
          requested_at: string
        }[]
      }
      get_coach_assigned_member: {
        Args: { p_coach_id: string; p_member_id: string }
        Returns: {
          experience_level: string | null
          expiry_date: string | null
          goal: string | null
          join_date: string
          member_id: string
          member_name: string
          phone: string | null
          photo_url: string | null
          plan_name: string | null
          status: Database["public"]["Enums"]["subscription_status"] | null
        }[]
      }
      get_coach_member_workout_plan: {
        Args: { p_coach_id: string; p_member_id: string }
        Returns: {
          author_id: string | null
          author_name: string | null
          exercise_name: string | null
          note: string | null
          order_index: number | null
          plan_exercise_id: string | null
          plan_id: string
          plan_name: string
          reps: number | null
          sets: number | null
        }[]
      }
      get_gym_page_name: { Args: { p_gym_id: string }; Returns: Json }
      get_gym_page_status: { Args: { p_gym_id: string }; Returns: Json }
      get_my_badges: {
        Args: never
        Returns: {
          code: string
          earned: boolean
          earned_on: string | null
          silent: boolean | null
          visits_remaining: number | null
          weeks_progress: number | null
        }[]
      }
      get_session_validity_settings: {
        Args: never
        Returns: {
          session_validity: string
          single_use_visit_limit_minutes: number
        }[]
      }
      get_gym_support_proxy_id: {
        Args: never
        Returns: string
      }
      get_support_action_identity: {
        Args: { p_subject_ids: string[]; p_subject_table: string }
        Returns: {
          gym_id: string
          real_email: string | null
          real_name: string | null
          real_user_id: string
          recorded_at: string
          subject_id: string
          subject_table: string
        }[]
      }
      get_gymos_support_status: {
        Args: { p_gym_id: string }
        Returns: {
          allowed: boolean
          last_acted_at: string | null
          state: string
        }[]
      }
      get_gym_payment_connection_status: {
        Args: { p_provider_key: string }
        Returns: {
          business_id_masked: string
          connected_at: string
          needs_attention: boolean
        }[]
      }
      get_gym_payment_credentials_by_business_id: {
        Args: { p_business_id: string; p_product_id?: string | null; p_provider_key: string; p_provider_ref?: string | null }
        Returns: {
          api_key: string
          business_id: string
          credentials_id: string
          gym_id: string
          webhook_secret: string
        }[]
      }
      get_gym_payment_credentials_for_service: {
        Args: { p_credentials_id?: string | null; p_gym_id: string; p_provider_key: string }
        Returns: {
          api_key: string
          business_id: string
          credentials_id: string
          webhook_secret: string
        }[]
      }
      get_staff_notices: {
        Args: { p_limit?: number }
        Returns: {
          body_en: string
          body_fr: string
          created_at: string
          id: string
          notice_type: string
          read_at: string | null
          title_en: string
          title_fr: string
        }[]
      }
      count_unread_staff_notices: { Args: never; Returns: number }
      mark_staff_notices_read: { Args: { p_ids?: string[] | null }; Returns: number }
      get_support_connection_gym: { Args: never; Returns: string | null }
      support_connect_gym_payment_credentials: {
        Args: {
          p_api_key: string
          p_business_id: string
          p_provider_key: string
          p_webhook_secret: string
        }
        Returns: undefined
      }
      claim_email_outbox: {
        Args: { p_limit?: number }
        Returns: { attempts: number; body: string; id: string; recipient_email: string; subject: string }[]
      }
      finish_email_outbox: { Args: { p_error?: string | null; p_id: string; p_sent: boolean }; Returns: undefined }
      record_email_outbox_run: { Args: { p_failed: number; p_sent: number; p_started_at?: string }; Returns: undefined }
      cancel_support_factor_reset: { Args: { p_token: string }; Returns: { ok: boolean }[] }
      change_support_contact: {
        Args: { p_email: string; p_phone?: string | null; p_reason: string; p_user_id: string }
        Returns: { code: string; ok: boolean; previous_email: string | null }[]
      }
      claim_support_factor_resets: {
        Args: { p_limit?: number }
        Returns: { email: string | null; reset_id: string; user_id: string }[]
      }
      get_support_lifecycle: {
        Args: never
        Returns: {
          activated: boolean
          deactivated: boolean
          display_name: string | null
          email: string | null
          last_active_at: string | null
          locked_at: string | null
          locked_reason: string | null
          recertification_lapsed: boolean
          recertify_due_at: string | null
          reset_executes_at: string | null
          reset_pending_at: string | null
          reset_state: string | null
          user_id: string
        }[]
      }
      issue_support_reset_invite: { Args: { p_reset_id: string; p_token: string }; Returns: string }
      recertify_support_account: {
        Args: { p_reason: string; p_user_id: string }
        Returns: { assignment_id: string | null; code: string; ok: boolean }[]
      }
      record_support_factor_reset_run: { Args: { p_done: number; p_failed: number; p_started_at?: string }; Returns: undefined }
      staff_check_in: {
        Args: { p_member_id: string }
        Returns: {
          attendance_id: string | null
          checked_in_at: string | null
          days_since_expiry: number | null
          expiry_date: string | null
          grace_ends_on: string | null
          member_status: Database["public"]["Enums"]["subscription_status"] | null
          outcome: string
          session_amount: number | null
          since: string | null
        }[]
      }
      start_support_factor_reset: {
        Args: { p_cancel_link: string; p_cancel_token: string; p_identity_note: string; p_user_id: string }
        Returns: { code: string; executes_at: string | null; ok: boolean; reset_id: string | null }[]
      }
      support_factor_reset_done: { Args: { p_factors_removed?: number; p_reset_id: string }; Returns: boolean }
      support_factor_reset_failed: { Args: { p_error: string; p_reset_id: string }; Returns: boolean }
      get_support_accounts: {
        Args: never
        Returns: {
          activated: boolean
          activated_at: string | null
          assignable: boolean
          display_name: string | null
          email: string
          invite_expires_at: string | null
          invite_state: string
          user_id: string
        }[]
      }
      get_support_assignments: {
        Args: { p_gym_id?: string; p_user_id?: string }
        Returns: {
          activated_at: string | null
          assignment_id: string
          created_at: string
          display_name: string | null
          email: string | null
          ended_at: string | null
          gym_id: string
          gym_name: string
          reason: string | null
          state: string
          support_user_id: string
          suspended_by_switch: boolean
        }[]
      }
      get_support_locks: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string | null
          email: string | null
          gym_names: string | null
          locked_at: string
          locked_reason: string | null
          user_id: string
        }[]
      }
      get_support_review_queue: {
        Args: Record<PropertyKey, never>
        Returns: {
          flagged_at: string
          member_id: string
          member_since: string
          name: string
          role: Database["public"]["Enums"]["member_role"]
        }[]
      }
      clear_support_review: {
        Args: { p_member_id: string }
        Returns: { code: string; ok: boolean }[]
      }
      unlock_support_account: {
        Args: { p_reason: string; p_user_id: string }
        Returns: { assignment_id: string | null; code: string; ok: boolean }[]
      }
      get_workout_plan_viewer_context: {
        Args: { p_plan_id: string }
        Returns: {
          author_name: string | null
          is_authoring_coach: boolean
        }[]
      }
      guest_charging_impact: { Args: never; Returns: number }
      guest_sessions_summary: {
        Args: { p_period: string }
        Returns: {
          blocked_count: number
          blocked_members: number
          free_count: number
          paid_count: number
        }[]
      }
      gym_absent_guests: {
        Args: { p_limit?: number; p_offset?: number }
        Returns: {
          last_visit: string | null
          member_id: string
          member_name: string
          phone: string | null
          total_count: number
        }[]
      }
      gym_absent_members: {
        Args: { p_limit?: number; p_offset?: number }
        Returns: {
          expiry_date: string | null
          last_visit: string | null
          member_id: string | null
          member_name: string | null
          phone: string | null
          total_count: number | null
        }[]
      }
      gym_busy_times: {
        Args: { p_weeks?: number }
        Returns: {
          average: number | null
          from_day: string | null
          hour: number | null
          isodow: number | null
          to_day: string | null
          weeks: number
        }[]
      }
      gym_effective_member_cap: { Args: never; Returns: number }
      gym_local_period_bounds: {
        Args: never
        Returns: {
          day_start: string
          month_start_date: string
          next_day_start: string
          next_month_start_date: string
        }[]
      }
      gym_leaderboard: {
        Args: { p_month: string }
        Returns: {
          is_anonymous: boolean
          is_self: boolean
          is_tied: boolean
          label: string | null
          position: number | null
          rank: number | null
          ranked_total: number
          self_ranked: boolean
          visits: number | null
          visits_behind: number | null
        }[]
      }
      gym_last_visits: {
        Args: { p_gym_ids: string[] }
        Returns: {
          gym_id: string
          last_visit_day: string | null
        }[]
      }
      gym_lost_members: {
        Args: { p_limit?: number; p_month?: string; p_offset?: number }
        Returns: {
          came_back: boolean
          expiry_date: string
          member_id: string
          member_name: string
          month: string
          phone: string | null
          plan_name: string
          total_count: number
        }[]
      }
      gym_member_count: { Args: { p_gym_id: string }; Returns: number }
      gym_monthly_trends: {
        Args: { p_gym_id: string }
        Returns: {
          days_to_first_visit: number | null
          in_progress: boolean
          last_visit_day: string | null
          member_retention: number | null
          members_added: number | null
          money_recorded: Json | null
          month: string
          refunds: Json | null
          staff_added: number | null
          subscription_payments: Json | null
          visits_per_active_member: number | null
          weekly_training_members: number | null
        }[]
      }
      gym_registration_fee_revenue_mtd: { Args: never; Returns: number }
      gym_renewal_months: {
        Args: never
        Returns: {
          expired_members: number | null
          in_progress: boolean
          lost_members: number | null
          month: string
          provisional: boolean
          renewal_rate: number | null
          renewed_members: number | null
        }[]
      }
      gym_revenue_mtd: { Args: never; Returns: number }
      gym_revenue_months: {
        Args: never
        Returns: {
          currency: string
          in_progress: boolean
          memberships: number | null
          month: string
          net: number | null
          paying_members: number | null
          previous_net: number | null
          previous_to_day: string | null
          refunds: number | null
          registration_fees: number | null
          revenue: number | null
          revenue_per_paying_member: number | null
          sessions: number | null
          to_day: string | null
        }[]
      }
      gym_session_revenue_mtd: { Args: never; Returns: number }
      initiate_member_payment: { Args: never; Returns: string }
      initiate_registration_fee_payment: {
        Args: { p_member_id: string }
        Returns: {
          payment_id: string
          provider_key: string
        }[]
      }
      initiate_saas_billing_payment: {
        Args: {
          p_interval?: Database["public"]["Enums"]["billing_interval"]
          p_tier_id?: string
        }
        Returns: string
      }
      initiate_session_payment: {
        Args: never
        Returns: {
          payment_id: string
          provider_key: string
        }[]
      }
      issue_support_invite: {
        Args: { p_actor: string; p_token: string; p_user_id: string }
        Returns: string
      }
      list_active_gym_data_escalations: {
        Args: { p_gym_id: string }
        Returns: {
          actor_id: string
          expires_at: string
          grant_count: number
          granted_at: string
        }[]
      }
      list_bookable_class_sessions: {
        Args: never
        Returns: {
          booked_count: number
          capacity: number
          class_name: string
          class_session_id: string
          coach_name: string
          description: string
          my_booking_id: string
          scheduled_at: string
        }[]
      }
      list_attendance_log: {
        Args: { p_from: string; p_member_id?: string; p_to: string }
        Returns: {
          attendance_id: string
          checked_in_at: string
          checked_out_at: string | null
          checkout_type: string | null
          consumed_session: boolean | null
          consumed_session_paid: boolean | null
          earned_stamp: boolean | null
          entered_by_label: string | null
          member_id: string
          member_name: string
          source: string
          visit_day: string
          void_reason: string | null
          voidable: boolean
          voided_at: string | null
          voided_by_label: string | null
        }[]
      }
      list_free_guest_sessions: {
        Args: { p_limit?: number; p_offset?: number; p_period: string }
        Returns: {
          earned_at: string
          member_id: string
          member_name: string
          session_id: string
          status: string
          total_count: number
          usable_until: string
        }[]
      }
      list_guest_sessions_paid: {
        Args: {
          p_group_by_recorder?: boolean
          p_limit?: number
          p_offset?: number
          p_period: string
          p_refunded_after_use_only?: boolean
        }
        Returns: {
          amount: number
          class_name: string | null
          class_starts_at: string | null
          consumed_at: string | null
          covered_booking_id: string | null
          covered_kind: string | null
          created_at: string
          group_sessions: number | null
          group_total: number | null
          gym_timezone: string | null
          member_id: string
          member_name: string
          method: string
          payment_id: string
          recorder_id: string | null
          recorder_kind: string
          recorder_name: string | null
          refund_state: string
          total_count: number
        }[]
      }
      list_held_page_names: {
        Args: never
        Returns: {
          current_name: string | null
          due_at: string
          gym_id: string
          gym_name: string
          held_at: string
          held_reason: string
          id: string
          name: string
          origin: string
          overdue: boolean
        }[]
      }
      close_page_report: { Args: { p_id: string; p_note?: string; p_outcome: string }; Returns: Json }
      decide_page_appeal: { Args: { p_decision: string; p_id: string; p_reason: string }; Returns: Json }
      lift_gym_page_takedown: { Args: { p_gym_id: string; p_reason: string }; Returns: Json }
      list_page_appeals: {
        Args: never
        Returns: {
          appeal_reason: string
          appealed_at: string
          decided_at: string | null
          decision: string | null
          decision_reason: string | null
          gym_id: string
          gym_name: string
          id: string
          page_name: string | null
          taken_down_at: string
          takedown_lifted: boolean
          takedown_note: string | null
          takedown_reason: string
        }[]
      }
      list_page_reports: {
        Args: never
        Returns: {
          created_at: string
          details: string
          due_at: string
          gym_id: string
          gym_name: string
          id: string
          overdue: boolean
          page_name: string
          page_taken_down: boolean
          reason: string
          status: string
        }[]
      }
      list_gyms_without_city: {
        Args: never
        Returns: {
          country: string
          gym_id: string
          gym_name: string
          page_city: string
        }[]
      }
      list_published_pages: {
        Args: never
        Returns: {
          gym_id: string
          gym_name: string
          page_name: string
          published_at: string
          status: string
          template: string
        }[]
      }
      page_media_purge_candidates: {
        Args: { p_limit?: number }
        Returns: {
          derivative_key: string
          id: string
          original_key: string
          purge_derivative: boolean
          purge_original: boolean
        }[]
      }
      page_media_purge_orphans: { Args: { p_limit?: number }; Returns: { bucket_id: string; name: string }[] }
      page_media_purge_mark: { Args: { p_derivative: boolean; p_id: string; p_original: boolean }; Returns: boolean }
      page_media_rederive_done: { Args: { p_gym_id: string; p_ids: string[] }; Returns: number }
      page_media_rederive_list: {
        Args: { p_gym_id: string }
        Returns: { derivative_key: string; id: string; kind: string; original_key: string }[]
      }
      record_page_media_purge_run: { Args: { p_ok: boolean; p_started_at: string; p_summary: string }; Returns: undefined }
      submit_page_appeal: { Args: { p_reason: string }; Returns: Json }
      take_down_gym_page: { Args: { p_gym_id: string; p_note?: string; p_reason: string }; Returns: Json }
      list_coach_assigned_members: {
        Args: { p_coach_id: string }
        Returns: {
          experience_level: string | null
          expiry_date: string | null
          goal: string | null
          join_date: string
          last_note_snippet: string | null
          member_id: string
          member_name: string
          phone: string | null
          photo_url: string | null
          plan_name: string | null
          status: Database["public"]["Enums"]["subscription_status"] | null
        }[]
      }
      list_coach_class_session_roster: {
        Args: { p_class_session_id: string; p_coach_id: string }
        Returns: {
          attended_at: string | null
          member_id: string
          member_name: string
        }[]
      }
      list_coach_classes: {
        Args: { p_coach_id: string }
        Returns: {
          booked_count: number
          cancelled_at: string | null
          capacity: number
          class_id: string
          class_name: string
          class_session_id: string | null
          gym_timezone: string
          matches_slots: boolean | null
          one_off_session_at: string | null
          schedule_type: string
          scheduled_at: string | null
          slots: Json
        }[]
      }
      list_coach_member_session_notes: {
        Args: { p_coach_id: string; p_member_id: string }
        Returns: {
          coach_id: string
          coach_name: string
          created_at: string
          edited_at: string | null
          note_id: string
          note_text: string
        }[]
      }
      list_picker_coaches: {
        Args: never
        Returns: {
          coach_id: string
          coach_name: string
          is_active: boolean
        }[]
      }
      list_my_class_bookings: {
        Args: never
        Returns: {
          booking_id: string
          can_cancel: boolean
          class_cancelled: boolean
          class_name: string
          scheduled_at: string
        }[]
      }
      list_my_class_session_roster: {
        Args: { p_class_session_id: string }
        Returns: {
          attended_at: string | null
          member_id: string
          member_name: string
        }[]
      }
      list_my_classes: {
        Args: never
        Returns: {
          booked_count: number
          cancelled_at: string | null
          capacity: number
          class_id: string
          class_name: string
          class_session_id: string | null
          description: string | null
          gym_timezone: string
          matches_slots: boolean | null
          one_off_session_at: string | null
          recurrence_start_date: string | null
          schedule_type: string
          scheduled_at: string | null
          slots: Json
        }[]
      }
      list_own_active_gym_memberships: {
        Args: never
        Returns: {
          gym_id: string
          gym_name: string
          role: Database["public"]["Enums"]["member_role"]
        }[]
      }
      list_own_support_gyms: {
        Args: never
        Returns: { gym_id: string; gym_name: string }[]
      }
      list_page_name_words: {
        Args: never
        Returns: {
          created_at: string
          is_prefix: boolean
          kind: string
          word: string
        }[]
      }
      list_session_attempts: {
        Args: { p_limit?: number; p_offset?: number; p_period: string }
        Returns: {
          attempt_id: string
          attempt_time: string
          class_name: string | null
          member_id: string
          member_name: string
          scanned_at: string | null
          synced_at: string
          source: string
          total_count: number
        }[]
      }
      list_selectable_saas_billing_tiers: {
        Args: never
        Returns: {
          annual_price: number
          id: string
          monthly_price: number
          name: string
        }[]
      }
      list_super_admins: {
        Args: never
        Returns: {
          display_name: string | null
          id: string
          since: string | null
        }[]
      }
      log_audit_event: {
        Args: {
          p_action_type: string
          p_gym_id?: string
          p_metadata?: Json
          p_system_actor_label?: string
          p_target_entity_id?: string
          p_target_entity_type?: string
        }
        Returns: string
      }
      mark_class_attendance: {
        Args: { p_booking_id: string }
        Returns: {
          attended_at: string | null
          class_session_id: string
          created_at: string
          gym_id: string
          id: string
          member_id: string
        }
        SetofOptions: {
          from: "*"
          to: "class_bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mark_gym_payment_credentials_needs_attention: {
        Args: { p_credentials_id?: string | null; p_gym_id: string; p_provider_key: string }
        Returns: undefined
      }
      mark_leaderboard_notice_seen: { Args: never; Returns: undefined }
      materialize_class_sessions: {
        Args: { p_class_id: string; p_reschedule?: boolean }
        Returns: undefined
      }
      member_occupancy_band: { Args: never; Returns: string }
      my_engagement: {
        Args: never
        Returns: {
          at_risk_daily: boolean
          at_risk_weekly: boolean
          best_streak_weeks: number
          comeback_state: string
          comeback_visits_done: number
          comeback_visits_goal: number
          comeback_window_days: number
          comeback_window_ends_on: string | null
          comeback_window_start: string | null
          daily_run: number | null
          day_ends_at: string
          day_starts_at: string
          days_left_in_week: number
          enabled: boolean
          goal: number
          goal_is_default: boolean
          goal_met: boolean
          gym_today: string
          has_settled_week: boolean
          in_release_week: boolean
          needs_settle: boolean
          pending_effective_week: string | null
          pending_goal: number | null
          pending_milestone: number | null
          saved_week_start: string | null
          saved_week_streak: number | null
          server_now: string
          shield_cap: number
          shield_earned_week: string | null
          shield_every_weeks: number
          shields_held: number
          streak_if_met: number | null
          streak_weeks: number | null
          visited_today: boolean
          visits_needed: number
          visits_this_week: number
          week_end: string
          week_start: string
          weeks_to_next_shield: number | null
        }[]
      }
      my_first_visit_day: { Args: never; Returns: string }
      my_leaderboard_settings: {
        Args: never
        Returns: {
          hidden: boolean
          notice_seen: boolean
          own_label: string
        }[]
      }
      my_saved_weeks: {
        Args: { p_month: string }
        Returns: {
          week_start: string
        }[]
      }
      my_streak_reminder_hour: {
        Args: never
        Returns: number
      }
      my_visit_days: {
        Args: { p_month: string }
        Returns: {
          milestone: number | null
          visit_day: string
        }[]
      }
      my_weekly_goal: {
        Args: never
        Returns: {
          current_goal: number
          current_goal_is_default: boolean
          goal_max: number
          goal_min: number
          next_effective_week: string
          pending_effective_week: string | null
          pending_goal: number | null
        }[]
      }
      open_engagement: {
        Args: never
        Returns: {
          at_risk_daily: boolean
          at_risk_weekly: boolean
          best_streak_weeks: number
          comeback_state: string
          comeback_visits_done: number
          comeback_visits_goal: number
          comeback_window_days: number
          comeback_window_ends_on: string | null
          comeback_window_start: string | null
          daily_run: number | null
          day_ends_at: string
          day_starts_at: string
          days_left_in_week: number
          enabled: boolean
          goal: number
          goal_is_default: boolean
          goal_met: boolean
          gym_today: string
          has_settled_week: boolean
          in_release_week: boolean
          needs_settle: boolean
          pending_effective_week: string | null
          pending_goal: number | null
          pending_milestone: number | null
          saved_week_start: string | null
          saved_week_streak: number | null
          server_now: string
          shield_cap: number
          shield_earned_week: string | null
          shield_every_weeks: number
          shields_held: number
          streak_if_met: number | null
          streak_weeks: number | null
          visited_today: boolean
          visits_needed: number
          visits_this_week: number
          week_end: string
          week_start: string
          weeks_to_next_shield: number | null
        }[]
      }
      phone_has_membership: { Args: { p_phone: string }; Returns: boolean }
      platform_monthly_usage: {
        Args: never
        Returns: {
          active_cities: number | null
          active_gyms: number | null
          computed_at: string
          gym_retention: number | null
          gyms_without_city: number | null
          gyms_without_visit: number | null
          in_progress: boolean
          median_days_to_first_visit: number | null
          member_retention: number | null
          members_added: number | null
          money_recorded: Json | null
          month: string
          refunds: Json | null
          staff_added: number | null
          subscription_payments: Json | null
          visits_per_active_member: number | null
          weekly_training_members: number | null
        }[]
      }
      platform_metrics: {
        Args: never
        Returns: {
          active_gyms: number
          deactivated_gyms: number
          excluded_gyms: number
          suspended_gyms: number
          total_gyms: number
          total_members: number
          total_payments_processed: Json | null
          total_staff: number
        }[]
      }
      promote_to_super_admin: {
        Args: { p_fallback_display_name: string; p_user_id: string }
        Returns: {
          already_super_admin: boolean
          display_name_set: boolean
        }[]
      }
      publish_gym_page: {
        Args: { p_gym_id: string; p_template?: string }
        Returns: Json
      }
      record_otp_resend: {
        Args: { p_phone: string }
        Returns: {
          allowed: boolean
          attempts_remaining: number
          locked_until: string
        }[]
      }
      record_out_of_band_saas_billing_payment: {
        Args: { p_gym_id: string }
        Returns: {
          amount: number
          id: string
          new_anchor_date: string
          previous_anchor_date: string
        }[]
      }
      record_registration_fee: {
        Args: { p_member_id: string; p_method: string; p_reason: string }
        Returns: string
      }
      register_page_media: {
        Args: {
          p_attested: boolean
          p_attestation_version: string
          p_derivative_key: string
          p_dry_run?: boolean
          p_gym_id: string
          p_kind: string
          p_original_key: string
        }
        Returns: string
      }
      record_session_payment: {
        Args: { p_member_id: string; p_method: string; p_reason?: string }
        Returns: {
          consumed_at: string | null
          covered_day: string | null
          created_at: string
          gym_id: string
          id: string
          loyalty_grant_id: string | null
          member_id: string
          payment_id: string | null
          usable_until: string
          voided_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "guest_sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      renew_subscription: {
        Args: { p_member_id: string; p_reason: string }
        Returns: string
      }
      revert_super_admin_promotion: {
        Args: { p_revert_display_name: boolean; p_user_id: string }
        Returns: undefined
      }
      revoke_gym_data_access: {
        Args: { p_actor_id: string; p_gym_id: string; p_reason: string }
        Returns: number
      }
      run_check_in_auto_timeout_job: { Args: never; Returns: undefined }
      run_class_reminder_job: { Args: never; Returns: undefined }
      run_class_session_materializer_job: { Args: never; Returns: undefined }
      run_loyalty_sweep_job: { Args: never; Returns: undefined }
      run_payment_reconciliation_job: { Args: never; Returns: undefined }
      run_quiet_gym_alert_job: { Args: never; Returns: undefined }
      run_saas_billing_lifecycle_job: { Args: never; Returns: undefined }
      run_subscription_lifecycle_job: { Args: never; Returns: undefined }
      set_allow_gymos_support: {
        Args: { p_gym_id: string; p_on: boolean }
        Returns: undefined
      }
      set_guest_charging: { Args: { p_enabled: boolean }; Returns: undefined }
      set_gym_category: {
        Args: { p_category: string; p_gym_id: string }
        Returns: undefined
      }
      set_gym_excluded_from_metrics: {
        Args: { p_excluded: boolean; p_gym_id: string }
        Returns: undefined
      }
      set_gym_location: {
        Args: { p_city_id: string; p_country: string; p_gym_id: string }
        Returns: undefined
      }
      set_gym_page_content: {
        Args: { p_content: Json; p_gym_id: string; p_plans?: Json }
        Returns: undefined
      }
      set_leaderboard_visibility: { Args: { p_hidden: boolean }; Returns: undefined }
      set_loyalty_program: {
        Args: { p_enabled: boolean; p_k: number; p_n: number; p_r: number }
        Returns: undefined
      }
      set_registration_fee: { Args: { p_amount: number }; Returns: undefined }
      set_session_validity: {
        Args: { p_gym_id: string; p_validity: string }
        Returns: undefined
      }
      set_weekly_goal: {
        Args: { p_goal: number }
        Returns: {
          current_goal: number
          current_goal_is_default: boolean
          effective_week: string | null
          goal: number
        }[]
      }
      staff_account_for_reset: {
        Args: { p_member_id: string }
        Returns: {
          name: string
          phone: string
          user_id: string
        }[]
      }
      super_admin_job_failures: {
        Args: never
        Returns: {
          error: string
          finished_at: string
          id: string
          job_name: string
          started_at: string
        }[]
      }
      support_invite_code_failed: { Args: { p_token: string }; Returns: boolean }
      support_invite_inspect: {
        Args: { p_token: string }
        Returns: { email: string; ok: boolean; step: string; user_id: string }[]
      }
      support_invite_mark_password_set: { Args: { p_token: string }; Returns: boolean }
      remove_page_name_word: {
        Args: { p_kind: string; p_prefix?: boolean; p_word: string }
        Returns: undefined
      }
      remove_support_account: {
        Args: { p_reason: string; p_user_id: string }
        Returns: { assignment_id: string | null; code: string; ok: boolean }[]
      }
      support_begin_session: { Args: never; Returns: undefined }
      switch_active_gym: { Args: { p_gym_id: string }; Returns: undefined }
      unassign_support: {
        Args: { p_assignment_id: string; p_reason: string }
        Returns: { assignment_id: string | null; code: string; ok: boolean }[]
      }
      take_ownership_of_workout_plan: {
        Args: { p_plan_id: string }
        Returns: undefined
      }
      unpublish_gym_page: { Args: { p_gym_id: string }; Returns: boolean }
      update_city: {
        Args: { p_aliases?: string[]; p_city_id: string; p_lat?: number; p_lng?: number; p_name: string; p_slug?: string }
        Returns: undefined
      }
      update_class:
        | {
            Args: {
              p_capacity: number
              p_class_id: string
              p_coach_id: string
              p_description: string
              p_name: string
              p_one_off_session_at: string
              p_recurrence_days: number[]
              p_recurrence_start_date: string
              p_recurrence_time: string
              p_schedule_type: string
            }
            Returns: undefined
          }
        | {
            Args: {
              p_capacity: number
              p_class_id: string
              p_coach_id: string
              p_description: string
              p_name: string
              p_one_off_session_at: string
              p_recurrence_days: number[]
              p_recurrence_start_date: string
              p_recurrence_time: string
              p_schedule_type: string
              p_slots: Json
            }
            Returns: Json
          }
      update_messaging_instance: {
        Args: { p_instance_id: string }
        Returns: undefined
      }
      update_own_owner_notification_email: {
        Args: { p_email: string }
        Returns: undefined
      }
      update_plan_pricing: {
        Args: {
          p_annual_discount_percent: number | null
          p_billing_interval: Database["public"]["Enums"]["billing_interval"]
          p_duration_days: number | null
          p_name?: string | null
          p_plan_id: string
          p_plan_type: Database["public"]["Enums"]["plan_type"]
          p_price: number
        }
        Returns: undefined
      }
      update_staff_role: {
        Args: {
          p_member_id: string
          p_name: string
          p_role: Database["public"]["Enums"]["member_role"]
        }
        Returns: {
          created_at: string
          deactivated_at: string | null
          dob: string | null
          email: string | null
          emergency_contact: string | null
          experience_level: string | null
          goal: string | null
          gym_id: string
          height_cm: number | null
          id: string
          join_date: string
          name: string
          onboarding_completed_at: string | null
          phone: string | null
          photo_url: string | null
          role: Database["public"]["Enums"]["member_role"]
          starting_weight_kg: number | null
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "members"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_workout_plan: {
        Args: { p_exercises: Json; p_name: string; p_plan_id: string }
        Returns: undefined
      }
      void_staff_check_in: {
        Args: { p_attendance_id: string; p_reason: string }
        Returns: {
          attendance_id: string | null
          later_is_staff_entry: boolean | null
          outcome: string
          session_released: boolean | null
          stamp_removed: boolean | null
          voided_at: string | null
        }[]
      }
      void_registration_fee_payment: {
        Args: { p_payment_id: string; p_reason: string }
        Returns: undefined
      }
      waive_registration_fee: {
        Args: { p_member_id: string; p_reason: string }
        Returns: undefined
      }
    }
    Enums: {
      billing_interval: "monthly" | "annual"
      device_platform: "ios" | "android"
      gym_status: "active" | "suspended" | "deactivated"
      job_status: "success" | "failure"
      member_role:
        | "member"
        | "coach"
        | "receptionist"
        | "manager"
        | "owner"
        | "supervisor"
        | "support"
      payment_discrepancy_type:
        | "missing_internal_record"
        | "stale_processing"
        | "amount_mismatch"
        | "wrong_account_settlement"
      payment_status: "pending" | "processing" | "verified" | "flagged"
      plan_type:
        | "pay_per_session"
        | "monthly"
        | "coach_inclusive"
        | "class_only"
      saas_billing_status: "active" | "past_due" | "grace_period" | "suspended"
      subscription_status:
        | "active"
        | "expiring_soon"
        | "grace_period"
        | "expired"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      billing_interval: ["monthly", "annual"],
      device_platform: ["ios", "android"],
      gym_status: ["active", "suspended", "deactivated"],
      job_status: ["success", "failure"],
      member_role: [
        "member",
        "coach",
        "receptionist",
        "manager",
        "owner",
        "supervisor",
        "support",
      ],
      payment_discrepancy_type: [
        "missing_internal_record",
        "stale_processing",
        "amount_mismatch",
        "wrong_account_settlement",
      ],
      payment_status: ["pending", "processing", "verified", "flagged"],
      plan_type: [
        "pay_per_session",
        "monthly",
        "coach_inclusive",
        "class_only",
      ],
      saas_billing_status: ["active", "past_due", "grace_period", "suspended"],
      subscription_status: [
        "active",
        "expiring_soon",
        "grace_period",
        "expired",
      ],
    },
  },
} as const
