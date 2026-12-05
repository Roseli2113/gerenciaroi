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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      agent_actions: {
        Row: {
          acao: string
          ad_id: string | null
          adset_id: string | null
          api_key_id: string | null
          data: string
          endpoint: string
          id: string
          resultado: string
          user_id: string
          valor_antigo: Json | null
          valor_novo: Json | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          ad_id?: string | null
          adset_id?: string | null
          api_key_id?: string | null
          data?: string
          endpoint: string
          id?: string
          resultado: string
          user_id: string
          valor_antigo?: Json | null
          valor_novo?: Json | null
        }
        Update: {
          acao?: string
          ad_id?: string | null
          adset_id?: string | null
          api_key_id?: string | null
          data?: string
          endpoint?: string
          id?: string
          resultado?: string
          user_id?: string
          valor_antigo?: Json | null
          valor_novo?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_actions_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_webhook_deliveries: {
        Row: {
          created_at: string
          event_key: string
          id: string
          payload: NonNullable<Json>
          resultado: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_key: string
          id?: string
          payload: NonNullable<Json>
          resultado?: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_key?: string
          id?: string
          payload?: NonNullable<Json>
          resultado?: string
          user_id?: string
        }
        Relationships: []
      }
      agent_webhooks: {
        Row: {
          ativa: boolean
          updated_at: string
          url: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          updated_at?: string
          url: string
          user_id: string
        }
        Update: {
          ativa?: boolean
          updated_at?: string
          url?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_insights: {
        Row: {
          applied_at: string | null
          category: string
          context: Json | null
          created_at: string
          description: string
          id: string
          recommendation: string | null
          severity: string
          status: string
          suggested_action: Json | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string | null
          category: string
          context?: Json | null
          created_at?: string
          description: string
          id?: string
          recommendation?: string | null
          severity?: string
          status?: string
          suggested_action?: Json | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          applied_at?: string | null
          category?: string
          context?: Json | null
          created_at?: string
          description?: string
          id?: string
          recommendation?: string | null
          severity?: string
          status?: string
          suggested_action?: Json | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_insights_runs: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          insights_generated: number
          status: string
          trigger: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          insights_generated?: number
          status?: string
          trigger?: string
          user_id: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          insights_generated?: number
          status?: string
          trigger?: string
          user_id?: string
        }
        Relationships: []
      }
      api_credentials: {
        Row: {
          created_at: string
          id: string
          name: string
          status: string
          token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          status?: string
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          status?: string
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      api_keys: {
        Row: {
          ativa: boolean
          chave_hash: string
          criada_em: string
          id: string
          nome: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          chave_hash: string
          criada_em?: string
          id?: string
          nome: string
          user_id: string
        }
        Update: {
          ativa?: boolean
          chave_hash?: string
          criada_em?: string
          id?: string
          nome?: string
          user_id?: string
        }
        Relationships: []
      }
      automation_rules: {
        Row: {
          action_type: string
          action_value: number | null
          action_value_type: string | null
          applied_to: string
          condition_type: string
          condition_value: string
          created_at: string
          executions: number
          frequency: string
          id: string
          is_active: boolean
          last_execution: string | null
          last_execution_affected: number | null
          last_execution_result: string | null
          name: string
          target_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          action_value?: number | null
          action_value_type?: string | null
          applied_to?: string
          condition_type: string
          condition_value: string
          created_at?: string
          executions?: number
          frequency: string
          id?: string
          is_active?: boolean
          last_execution?: string | null
          last_execution_affected?: number | null
          last_execution_result?: string | null
          name: string
          target_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          action_type?: string
          action_value?: number | null
          action_value_type?: string | null
          applied_to?: string
          condition_type?: string
          condition_value?: string
          created_at?: string
          executions?: number
          frequency?: string
          id?: string
          is_active?: boolean
          last_execution?: string | null
          last_execution_affected?: number | null
          last_execution_result?: string | null
          name?: string
          target_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      budget_alerts: {
        Row: {
          account_id: string | null
          account_name: string | null
          alert_threshold: number
          budget_amount: number
          created_at: string
          id: string
          is_active: boolean
          last_alert_sent_at: string | null
          last_spent: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          account_name?: string | null
          alert_threshold?: number
          budget_amount?: number
          created_at?: string
          id?: string
          is_active?: boolean
          last_alert_sent_at?: string | null
          last_spent?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          account_id?: string | null
          account_name?: string | null
          alert_threshold?: number
          budget_amount?: number
          created_at?: string
          id?: string
          is_active?: boolean
          last_alert_sent_at?: string | null
          last_spent?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      capi_event_queue: {
        Row: {
          attempts: number
          created_at: string
          event_name: string
          event_payload: NonNullable<Json>
          id: string
          last_error: string | null
          last_response: Json | null
          max_attempts: number
          meta_pixel_id: string
          next_attempt_at: string
          pixel_meta_id_ref: string | null
          sale_id: string | null
          sent_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          event_name: string
          event_payload: NonNullable<Json>
          id?: string
          last_error?: string | null
          last_response?: Json | null
          max_attempts?: number
          meta_pixel_id: string
          next_attempt_at?: string
          pixel_meta_id_ref?: string | null
          sale_id?: string | null
          sent_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          event_name?: string
          event_payload?: NonNullable<Json>
          id?: string
          last_error?: string | null
          last_response?: Json | null
          max_attempts?: number
          meta_pixel_id?: string
          next_attempt_at?: string
          pixel_meta_id_ref?: string | null
          sale_id?: string | null
          sent_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      checkout_tracking: {
        Row: {
          created_at: string
          customer_email: string
          id: string
          page_url: string | null
          utm_data: NonNullable<Json>
          webhook_token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_email: string
          id?: string
          page_url?: string | null
          utm_data?: NonNullable<Json>
          webhook_token: string
        }
        Update: {
          created_at?: string
          customer_email?: string
          id?: string
          page_url?: string | null
          utm_data?: NonNullable<Json>
          webhook_token?: string
        }
        Relationships: []
      }
      dashboard_layouts: {
        Row: {
          created_at: string
          id: string
          layout: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          layout?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          layout?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      duplication_logs: {
        Row: {
          created_at: string
          entity_type: string
          id: string
          meta_error_code: number | null
          meta_error_message: string | null
          meta_error_subcode: number | null
          new_entity_id: string | null
          source_entity_id: string
          strategy: string
          success: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_type: string
          id?: string
          meta_error_code?: number | null
          meta_error_message?: string | null
          meta_error_subcode?: number | null
          new_entity_id?: string | null
          source_entity_id: string
          strategy?: string
          success?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          entity_type?: string
          id?: string
          meta_error_code?: number | null
          meta_error_message?: string | null
          meta_error_subcode?: number | null
          new_entity_id?: string | null
          source_entity_id?: string
          strategy?: string
          success?: boolean
          user_id?: string
        }
        Relationships: []
      }
      integration_tests: {
        Row: {
          created_at: string
          id: string
          link: string
          platform: string
          source: string
          status: string
          use_pixel: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          link: string
          platform: string
          source: string
          status?: string
          use_pixel?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          link?: string
          platform?: string
          source?: string
          status?: string
          use_pixel?: boolean
          user_id?: string
        }
        Relationships: []
      }
      investment_tax_settings: {
        Row: {
          rate: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          rate?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          rate?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      live_visitors: {
        Row: {
          city: string | null
          country: string | null
          created_at: string
          id: string
          last_seen_at: string
          page_url: string | null
          region: string | null
          session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string
          id?: string
          last_seen_at?: string
          page_url?: string | null
          region?: string | null
          session_id: string
          user_id: string
        }
        Update: {
          city?: string | null
          country?: string | null
          created_at?: string
          id?: string
          last_seen_at?: string
          page_url?: string | null
          region?: string | null
          session_id?: string
          user_id?: string
        }
        Relationships: []
      }
      manual_sale_attributions: {
        Row: {
          ad_id: string | null
          ad_name: string | null
          adset_id: string | null
          adset_name: string | null
          campaign_id: string
          campaign_name: string
          sale_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ad_id?: string | null
          ad_name?: string | null
          adset_id?: string | null
          adset_name?: string | null
          campaign_id: string
          campaign_name: string
          sale_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          ad_id?: string | null
          ad_name?: string | null
          adset_id?: string | null
          adset_name?: string | null
          campaign_id?: string
          campaign_name?: string
          sale_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "manual_sale_attributions_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_ad_accounts: {
        Row: {
          account_id: string
          account_status: number
          connection_id: string
          created_at: string
          currency: string | null
          id: string
          is_active: boolean
          name: string
          timezone_name: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          account_status?: number
          connection_id: string
          created_at?: string
          currency?: string | null
          id?: string
          is_active?: boolean
          name: string
          timezone_name?: string | null
          user_id: string
        }
        Update: {
          account_id?: string
          account_status?: number
          connection_id?: string
          created_at?: string
          currency?: string | null
          id?: string
          is_active?: boolean
          name?: string
          timezone_name?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_ad_accounts_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "meta_connections"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_connections: {
        Row: {
          access_token: string
          created_at: string
          expires_at: string
          id: string
          meta_user_email: string | null
          meta_user_id: string
          meta_user_name: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_token: string
          created_at?: string
          expires_at: string
          id?: string
          meta_user_email?: string | null
          meta_user_id: string
          meta_user_name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string
          created_at?: string
          expires_at?: string
          id?: string
          meta_user_email?: string | null
          meta_user_id?: string
          meta_user_name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pixel_meta_ids: {
        Row: {
          apelido: string | null
          created_at: string
          id: string
          meta_pixel_id: string
          pixel_id: string
          token: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          apelido?: string | null
          created_at?: string
          id?: string
          meta_pixel_id: string
          pixel_id: string
          token?: string | null
          user_id: string
        }
        Update: {
          apelido?: string | null
          created_at?: string
          id?: string
          meta_pixel_id?: string
          pixel_id?: string
          token?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pixel_meta_ids_pixel_id_fkey"
            columns: ["pixel_id"]
            isOneToOne: false
            referencedRelation: "pixels"
            referencedColumns: ["id"]
          },
        ]
      }
      pixels: {
        Row: {
          add_to_cart_rule: string
          checkout_button_text: string | null
          checkout_detection_rule: string
          created_at: string
          id: string
          initiate_checkout_rule: string
          ip_config: string
          lead_rule: string
          name: string
          pixel_type: string
          purchase_product: string
          purchase_send_config: string
          purchase_value_type: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          add_to_cart_rule?: string
          checkout_button_text?: string | null
          checkout_detection_rule?: string
          created_at?: string
          id?: string
          initiate_checkout_rule?: string
          ip_config?: string
          lead_rule?: string
          name: string
          pixel_type?: string
          purchase_product?: string
          purchase_send_config?: string
          purchase_value_type?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          add_to_cart_rule?: string
          checkout_button_text?: string | null
          checkout_detection_rule?: string
          created_at?: string
          id?: string
          initiate_checkout_rule?: string
          ip_config?: string
          lead_rule?: string
          name?: string
          pixel_type?: string
          purchase_product?: string
          purchase_send_config?: string
          purchase_value_type?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      platform_fees: {
        Row: {
          created_at: string
          fee_per_orderbump: number
          fee_per_sale: number
          fee_per_withdrawal: number
          id: string
          platform: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fee_per_orderbump?: number
          fee_per_sale?: number
          fee_per_withdrawal?: number
          id?: string
          platform: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          fee_per_orderbump?: number
          fee_per_sale?: number
          fee_per_withdrawal?: number
          id?: string
          platform?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          is_blocked: boolean | null
          notification_sound: string | null
          notify_email: boolean | null
          notify_push: boolean | null
          notify_slack: boolean | null
          notify_sms: boolean | null
          phone: string | null
          plan: string | null
          plan_status: string | null
          sale_notif_customer_name: string
          sale_notif_dashboard_name: string | null
          sale_notif_product_name: string | null
          sale_notif_sale_value: string | null
          sale_notif_send_approved: string | null
          sale_notif_send_pending: string | null
          sale_notif_utm_campaign: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          is_blocked?: boolean | null
          notification_sound?: string | null
          notify_email?: boolean | null
          notify_push?: boolean | null
          notify_slack?: boolean | null
          notify_sms?: boolean | null
          phone?: string | null
          plan?: string | null
          plan_status?: string | null
          sale_notif_customer_name?: string
          sale_notif_dashboard_name?: string | null
          sale_notif_product_name?: string | null
          sale_notif_sale_value?: string | null
          sale_notif_send_approved?: string | null
          sale_notif_send_pending?: string | null
          sale_notif_utm_campaign?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          is_blocked?: boolean | null
          notification_sound?: string | null
          notify_email?: boolean | null
          notify_push?: boolean | null
          notify_slack?: boolean | null
          notify_sms?: boolean | null
          phone?: string | null
          plan?: string | null
          plan_status?: string | null
          sale_notif_customer_name?: string
          sale_notif_dashboard_name?: string | null
          sale_notif_product_name?: string | null
          sale_notif_sale_value?: string | null
          sale_notif_send_approved?: string | null
          sale_notif_send_pending?: string | null
          sale_notif_utm_campaign?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      rule_execution_logs: {
        Row: {
          action_description: string
          action_type: string
          campaign_name: string
          executed_at: string
          id: string
          rule_id: string
          rule_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_description: string
          action_type: string
          campaign_name: string
          executed_at?: string
          id?: string
          rule_id: string
          rule_name: string
          user_id: string
        }
        Update: {
          action_description?: string
          action_type?: string
          campaign_name?: string
          executed_at?: string
          id?: string
          rule_id?: string
          rule_name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rule_execution_logs_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "automation_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          amount: number
          campaign_id: string | null
          commission: number | null
          created_at: string
          currency: string | null
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          id: string
          payment_method: string | null
          platform: string
          product_id: string | null
          product_name: string | null
          raw_data: Json | null
          status: string
          transaction_id: string | null
          updated_at: string
          user_id: string
          webhook_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number
          campaign_id?: string | null
          commission?: number | null
          created_at?: string
          currency?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          payment_method?: string | null
          platform: string
          product_id?: string | null
          product_name?: string | null
          raw_data?: Json | null
          status: string
          transaction_id?: string | null
          updated_at?: string
          user_id: string
          webhook_id?: string | null
        }
        Update: {
          amount?: number
          campaign_id?: string | null
          commission?: number | null
          created_at?: string
          currency?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          payment_method?: string | null
          platform?: string
          product_id?: string | null
          product_name?: string | null
          raw_data?: Json | null
          status?: string
          transaction_id?: string | null
          updated_at?: string
          user_id?: string
          webhook_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sales_webhook_id_fkey"
            columns: ["webhook_id"]
            isOneToOne: false
            referencedRelation: "webhooks"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_attribution_settings: {
        Row: {
          created_at: string
          fallback_campaign_id: string
          fallback_campaign_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fallback_campaign_id: string
          fallback_campaign_name: string
          user_id: string
        }
        Update: {
          created_at?: string
          fallback_campaign_id?: string
          fallback_campaign_name?: string
          user_id?: string
        }
        Relationships: []
      }
      subscription_billing: {
        Row: {
          created_at: string
          custom_checkout_url: string | null
          custom_price: number | null
          last_paid_at: string | null
          next_due_at: string | null
          notes: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custom_checkout_url?: string | null
          custom_price?: number | null
          last_paid_at?: string | null
          next_due_at?: string | null
          notes?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          custom_checkout_url?: string | null
          custom_price?: number | null
          last_paid_at?: string | null
          next_due_at?: string | null
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      webhook_logs: {
        Row: {
          created_at: string
          headers: Json | null
          http_status: number | null
          id: string
          message: string | null
          payload: Json | null
          platform: string | null
          sale_id: string | null
          status: string
          token_hint: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          headers?: Json | null
          http_status?: number | null
          id?: string
          message?: string | null
          payload?: Json | null
          platform?: string | null
          sale_id?: string | null
          status?: string
          token_hint?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          headers?: Json | null
          http_status?: number | null
          id?: string
          message?: string | null
          payload?: Json | null
          platform?: string | null
          sale_id?: string | null
          status?: string
          token_hint?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      webhooks: {
        Row: {
          client_id: string | null
          client_secret: string | null
          created_at: string
          id: string
          name: string
          pixel_id: string | null
          platform: string
          status: string
          token: string | null
          updated_at: string
          user_id: string
          webhook_url: string | null
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          client_secret?: string | null
          created_at?: string
          id?: string
          name: string
          pixel_id?: string | null
          platform: string
          status?: string
          token?: string | null
          updated_at?: string
          user_id: string
          webhook_url?: string | null
        }
        Update: {
          client_id?: string | null
          client_secret?: string | null
          created_at?: string
          id?: string
          name?: string
          pixel_id?: string | null
          platform?: string
          status?: string
          token?: string | null
          updated_at?: string
          user_id?: string
          webhook_url?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_push_subscription: {
        Args: { _auth: string; _endpoint: string; _p256dh: string }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user"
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
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
