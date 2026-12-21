export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      admin_audit_logs: {
        Row: {
          action: string;
          actor: string;
          created_at: string;
          details: string;
          id: string;
          target: string;
        };
        Insert: {
          action: string;
          actor: string;
          created_at?: string;
          details: string;
          id: string;
          target: string;
        };
        Update: {
          action?: string;
          actor?: string;
          created_at?: string;
          details?: string;
          id?: string;
          target?: string;
        };
        Relationships: [];
      };
      block_events: {
        Row: {
          block_id: string | null;
          created_at: string;
          id: string;
          profile_id: string;
          type: string;
        };
        Insert: {
          block_id?: string | null;
          created_at?: string;
          id?: string;
          profile_id: string;
          type: string;
        };
        Update: {
          block_id?: string | null;
          created_at?: string;
          id?: string;
          profile_id?: string;
          type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "block_events_block_id_fkey";
            columns: ["block_id"];
            isOneToOne: false;
            referencedRelation: "blocks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "block_events_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      blocks: {
        Row: {
          active: boolean;
          created_at: string;
          data: Json;
          id: string;
          image_url: string | null;
          position: number;
          price_inr: number | null;
          product_id: string | null;
          profile_id: string;
          title: string | null;
          type: string;
          url: string | null;
        };
        Insert: {
          active?: boolean;
          created_at?: string;
          data?: Json;
          id?: string;
          image_url?: string | null;
          position?: number;
          price_inr?: number | null;
          product_id?: string | null;
          profile_id: string;
          title?: string | null;
          type: string;
          url?: string | null;
        };
        Update: {
          active?: boolean;
          created_at?: string;
          data?: Json;
          id?: string;
          image_url?: string | null;
          position?: number;
          price_inr?: number | null;
          product_id?: string | null;
          profile_id?: string;
          title?: string | null;
          type?: string;
          url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "blocks_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "blocks_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      campaigns: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          is_active: boolean | null;
          name: string;
          profile_id: string;
          slug: string;
          utm_campaign: string | null;
          utm_content: string | null;
          utm_medium: string | null;
          utm_source: string | null;
          utm_term: string | null;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean | null;
          name: string;
          profile_id: string;
          slug: string;
          utm_campaign?: string | null;
          utm_content?: string | null;
          utm_medium?: string | null;
          utm_source?: string | null;
          utm_term?: string | null;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean | null;
          name?: string;
          profile_id?: string;
          slug?: string;
          utm_campaign?: string | null;
          utm_content?: string | null;
          utm_medium?: string | null;
          utm_source?: string | null;
          utm_term?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "campaigns_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      dynamic_qrs: {
        Row: {
          campaign_id: string | null;
          code: string;
          created_at: string;
          destination_url: string;
          id: string;
          is_active: boolean;
          profile_id: string;
          qr_style: Json | null;
          title: string;
          updated_at: string;
        };
        Insert: {
          campaign_id?: string | null;
          code: string;
          created_at?: string;
          destination_url: string;
          id?: string;
          is_active?: boolean;
          profile_id: string;
          qr_style?: Json | null;
          title?: string;
          updated_at?: string;
        };
        Update: {
          campaign_id?: string | null;
          code?: string;
          created_at?: string;
          destination_url?: string;
          id?: string;
          is_active?: boolean;
          profile_id?: string;
          qr_style?: Json | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "dynamic_qrs_campaign_id_fkey";
            columns: ["campaign_id"];
            isOneToOne: false;
            referencedRelation: "campaigns";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "dynamic_qrs_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      dynamic_qr_scans: {
        Row: {
          code: string;
          device_type: string | null;
          id: string;
          ip_hash: string | null;
          profile_id: string | null;
          qr_id: string | null;
          referrer: string | null;
          scanned_at: string;
          user_agent: string | null;
        };
        Insert: {
          code: string;
          device_type?: string | null;
          id?: string;
          ip_hash?: string | null;
          profile_id?: string | null;
          qr_id?: string | null;
          referrer?: string | null;
          scanned_at?: string;
          user_agent?: string | null;
        };
        Update: {
          code?: string;
          device_type?: string | null;
          id?: string;
          ip_hash?: string | null;
          profile_id?: string | null;
          qr_id?: string | null;
          referrer?: string | null;
          scanned_at?: string;
          user_agent?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "dynamic_qr_scans_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "dynamic_qr_scans_qr_id_fkey";
            columns: ["qr_id"];
            isOneToOne: false;
            referencedRelation: "dynamic_qrs";
            referencedColumns: ["id"];
          },
        ];
      };
      leads: {
        Row: {
          created_at: string;
          email: string;
          id: string;
          profile_id: string;
        };
        Insert: {
          created_at?: string;
          email: string;
          id?: string;
          profile_id: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          id?: string;
          profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "leads_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      media_kits: {
        Row: {
          avg_views: number | null;
          contact_email: string | null;
          engagement_rate: number | null;
          instagram_followers: number | null;
          languages: string | null;
          linkedin_followers: number | null;
          location: string | null;
          niche: string | null;
          past_brands: string | null;
          profile_id: string;
          rate_post: number | null;
          rate_reel: number | null;
          rate_story: number | null;
          rate_video: number | null;
          updated_at: string;
          x_followers: number | null;
          youtube_subscribers: number | null;
        };
        Insert: {
          avg_views?: number | null;
          contact_email?: string | null;
          engagement_rate?: number | null;
          instagram_followers?: number | null;
          languages?: string | null;
          linkedin_followers?: number | null;
          location?: string | null;
          niche?: string | null;
          past_brands?: string | null;
          profile_id: string;
          rate_post?: number | null;
          rate_reel?: number | null;
          rate_story?: number | null;
          rate_video?: number | null;
          updated_at?: string;
          x_followers?: number | null;
          youtube_subscribers?: number | null;
        };
        Update: {
          avg_views?: number | null;
          contact_email?: string | null;
          engagement_rate?: number | null;
          instagram_followers?: number | null;
          languages?: string | null;
          linkedin_followers?: number | null;
          location?: string | null;
          niche?: string | null;
          past_brands?: string | null;
          profile_id?: string;
          rate_post?: number | null;
          rate_reel?: number | null;
          rate_story?: number | null;
          rate_video?: number | null;
          updated_at?: string;
          x_followers?: number | null;
          youtube_subscribers?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "media_kits_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          amount_inr: number;
          buyer_email: string | null;
          buyer_name: string | null;
          created_at: string;
          creator_amount_inr: number;
          discount_code_id: string | null;
          gateway_fee_inr: number;
          id: string;
          product_id: string | null;
          profile_id: string;
          razorpay_order_id: string | null;
          razorpay_payment_id: string | null;
          status: string;
        };
        Insert: {
          amount_inr?: number;
          buyer_email?: string | null;
          buyer_name?: string | null;
          created_at?: string;
          creator_amount_inr?: number;
          discount_code_id?: string | null;
          gateway_fee_inr?: number;
          id?: string;
          product_id?: string | null;
          profile_id: string;
          razorpay_order_id?: string | null;
          razorpay_payment_id?: string | null;
          status?: string;
        };
        Update: {
          amount_inr?: number;
          buyer_email?: string | null;
          buyer_name?: string | null;
          created_at?: string;
          creator_amount_inr?: number;
          discount_code_id?: string | null;
          gateway_fee_inr?: number;
          id?: string;
          product_id?: string | null;
          profile_id?: string;
          razorpay_order_id?: string | null;
          razorpay_payment_id?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "orders_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          cover_url: string | null;
          created_at: string;
          creator_id: string | null;
          description: string;
          file_url: string | null;
          id: string;
          image_url: string | null;
          min_price_inr: number | null;
          payment_url: string | null;
          pay_what_you_want: boolean;
          price_inr: number;
          profile_id: string;
          slug: string | null;
          status: string;
          suggested_price_inr: number | null;
          summary: string | null;
          title: string;
          updated_at: string;
        };
        Insert: {
          cover_url?: string | null;
          created_at?: string;
          creator_id?: string | null;
          description?: string;
          file_url?: string | null;
          id?: string;
          image_url?: string | null;
          min_price_inr?: number | null;
          payment_url?: string | null;
          pay_what_you_want?: boolean;
          price_inr: number;
          profile_id: string;
          slug?: string | null;
          status?: string;
          suggested_price_inr?: number | null;
          summary?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          cover_url?: string | null;
          created_at?: string;
          creator_id?: string | null;
          description?: string;
          file_url?: string | null;
          id?: string;
          image_url?: string | null;
          min_price_inr?: number | null;
          payment_url?: string | null;
          pay_what_you_want?: boolean;
          price_inr?: number;
          profile_id?: string;
          slug?: string | null;
          status?: string;
          suggested_price_inr?: number | null;
          summary?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      product_files: {
        Row: {
          created_at: string;
          file_name: string;
          id: string;
          mime_type: string | null;
          position: number;
          product_id: string;
          size_bytes: number | null;
          storage_path: string;
        };
        Insert: {
          created_at?: string;
          file_name: string;
          id?: string;
          mime_type?: string | null;
          position?: number;
          product_id: string;
          size_bytes?: number | null;
          storage_path: string;
        };
        Update: {
          created_at?: string;
          file_name?: string;
          id?: string;
          mime_type?: string | null;
          position?: number;
          product_id?: string;
          size_bytes?: number | null;
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_files_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      download_tokens: {
        Row: {
          created_at: string;
          downloads_used: number;
          expires_at: string;
          id: string;
          max_downloads: number;
          order_id: string;
          token: string;
        };
        Insert: {
          created_at?: string;
          downloads_used?: number;
          expires_at: string;
          id?: string;
          max_downloads?: number;
          order_id: string;
          token: string;
        };
        Update: {
          created_at?: string;
          downloads_used?: number;
          expires_at?: string;
          id?: string;
          max_downloads?: number;
          order_id?: string;
          token?: string;
        };
        Relationships: [
          {
            foreignKeyName: "download_tokens_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      payout_settings: {
        Row: {
          account_holder_name: string;
          account_type: string;
          bank_account_number: string | null;
          created_at: string;
          id: string;
          ifsc: string | null;
          method: "bank" | "upi";
          profile_id: string;
          reviewed_by: string | null;
          status: "pending" | "approved" | "rejected";
          updated_at: string;
          upi_id: string | null;
        };
        Insert: {
          account_holder_name: string;
          account_type?: string;
          bank_account_number?: string | null;
          created_at?: string;
          id?: string;
          ifsc?: string | null;
          method: "bank" | "upi";
          profile_id: string;
          reviewed_by?: string | null;
          status?: "pending" | "approved" | "rejected";
          updated_at?: string;
          upi_id?: string | null;
        };
        Update: {
          account_holder_name?: string;
          account_type?: string;
          bank_account_number?: string | null;
          created_at?: string;
          id?: string;
          ifsc?: string | null;
          method?: "bank" | "upi";
          profile_id?: string;
          reviewed_by?: string | null;
          status?: "pending" | "approved" | "rejected";
          updated_at?: string;
          upi_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "payout_settings_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      payouts: {
        Row: {
          amount_inr: number;
          creator_id: string | null;
          id: string;
          note: string | null;
          paid_at: string | null;
          profile_id: string;
          requested_at: string;
          status: "requested" | "processing" | "paid" | "rejected";
        };
        Insert: {
          amount_inr: number;
          creator_id?: string | null;
          id?: string;
          note?: string | null;
          paid_at?: string | null;
          profile_id: string;
          requested_at?: string;
          status?: "requested" | "processing" | "paid" | "rejected";
        };
        Update: {
          amount_inr?: number;
          creator_id?: string | null;
          id?: string;
          note?: string | null;
          paid_at?: string | null;
          profile_id?: string;
          requested_at?: string;
          status?: "requested" | "processing" | "paid" | "rejected";
        };
        Relationships: [
          {
            foreignKeyName: "payouts_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      platform_settings: {
        Row: {
          admin_sessions: Json;
          announcement_banner: Json;
          announcements: Json;
          coupons: Json;
          draft_plans: Json;
          failed_signins: Json;
          id: string;
          maintenance_mode: boolean;
          plan_config: Json;
          signups_allowed: boolean;
          trial_config: Json;
          updated_at: string;
          user_notes: Json;
        };
        Insert: {
          admin_sessions?: Json;
          announcement_banner?: Json;
          announcements?: Json;
          coupons?: Json;
          draft_plans?: Json;
          failed_signins?: Json;
          id?: string;
          maintenance_mode?: boolean;
          plan_config?: Json;
          signups_allowed?: boolean;
          trial_config?: Json;
          updated_at?: string;
          user_notes?: Json;
        };
        Update: {
          admin_sessions?: Json;
          announcement_banner?: Json;
          announcements?: Json;
          coupons?: Json;
          draft_plans?: Json;
          failed_signins?: Json;
          id?: string;
          maintenance_mode?: boolean;
          plan_config?: Json;
          signups_allowed?: boolean;
          trial_config?: Json;
          updated_at?: string;
          user_notes?: Json;
        };
        Relationships: [];
      };
      poll_votes: {
        Row: {
          block_id: string;
          created_at: string;
          id: string;
          option_id: string;
          profile_id: string;
          voter_hash: string;
        };
        Insert: {
          block_id: string;
          created_at?: string;
          id?: string;
          option_id: string;
          profile_id: string;
          voter_hash: string;
        };
        Update: {
          block_id?: string;
          created_at?: string;
          id?: string;
          option_id?: string;
          profile_id?: string;
          voter_hash?: string;
        };
        Relationships: [
          {
            foreignKeyName: "poll_votes_block_id_fkey";
            columns: ["block_id"];
            isOneToOne: false;
            referencedRelation: "blocks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "poll_votes_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_reports: {
        Row: {
          created_at: string;
          details: string | null;
          id: string;
          profile_id: string;
          reason: string;
          reporter_email: string;
          status: "pending" | "resolved" | "dismissed";
          updated_at: string;
          username: string;
        };
        Insert: {
          created_at?: string;
          details?: string | null;
          id: string;
          profile_id: string;
          reason: string;
          reporter_email: string;
          status?: "pending" | "resolved" | "dismissed";
          updated_at?: string;
          username: string;
        };
        Update: {
          created_at?: string;
          details?: string | null;
          id?: string;
          profile_id?: string;
          reason?: string;
          reporter_email?: string;
          status?: "pending" | "resolved" | "dismissed";
          updated_at?: string;
          username?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profile_reports_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      discount_codes: {
        Row: {
          active: boolean;
          code: string;
          created_at: string;
          expires_at: string | null;
          id: string;
          max_redemptions: number | null;
          percent_off: number;
          profile_id: string;
          redemptions_used: number;
        };
        Insert: {
          active?: boolean;
          code: string;
          created_at?: string;
          expires_at?: string | null;
          id?: string;
          max_redemptions?: number | null;
          percent_off: number;
          profile_id: string;
          redemptions_used?: number;
        };
        Update: {
          active?: boolean;
          code?: string;
          created_at?: string;
          expires_at?: string | null;
          id?: string;
          max_redemptions?: number | null;
          percent_off?: number;
          profile_id?: string;
          redemptions_used?: number;
        };
        Relationships: [
          {
            foreignKeyName: "discount_codes_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          active: boolean;
          avatar_url: string | null;
          background: string | null;
          bio: string;
          created_at: string;
          custom_domain: string | null;
          display_name: string;
          id: string;
          instagram: string | null;
          linkedin: string | null;
          plan: string;
          qr_color: string | null;
          remove_branding: boolean;
          theme: string;
          updated_at: string;
          upi_id: string | null;
          user_id: string;
          username: string;
          verified_badge: string | null;
          verified_at: string | null;
          verified_category: string | null;
          x_url: string | null;
          youtube: string | null;
        };
        Insert: {
          active?: boolean;
          avatar_url?: string | null;
          background?: string | null;
          bio?: string;
          created_at?: string;
          custom_domain?: string | null;
          display_name?: string;
          id?: string;
          instagram?: string | null;
          linkedin?: string | null;
          plan?: string;
          qr_color?: string | null;
          remove_branding?: boolean;
          theme?: string;
          updated_at?: string;
          upi_id?: string | null;
          user_id: string;
          username: string;
          verified_badge?: string | null;
          verified_at?: string | null;
          verified_category?: string | null;
          x_url?: string | null;
          youtube?: string | null;
        };
        Update: {
          active?: boolean;
          avatar_url?: string | null;
          background?: string | null;
          bio?: string;
          created_at?: string;
          custom_domain?: string | null;
          display_name?: string;
          id?: string;
          instagram?: string | null;
          linkedin?: string | null;
          plan?: string;
          qr_color?: string | null;
          remove_branding?: boolean;
          theme?: string;
          updated_at?: string;
          upi_id?: string | null;
          user_id?: string;
          username?: string;
          verified_badge?: string | null;
          verified_at?: string | null;
          verified_category?: string | null;
          x_url?: string | null;
          youtube?: string | null;
        };
        Relationships: [];
      };
      rate_hits: {
        Row: {
          hits: number;
          key: string;
          window_start: string;
        };
        Insert: {
          hits?: number;
          key: string;
          window_start: string;
        };
        Update: {
          hits?: number;
          key?: string;
          window_start?: string;
        };
        Relationships: [];
      };
      subscriptions: {
        Row: {
          amount_inr: number;
          billing_cycle: "monthly" | "annual";
          created_at: string;
          current_period_end: string | null;
          current_period_start: string | null;
          gateway: string;
          gateway_customer_id: string | null;
          gateway_subscription_id: string | null;
          id: string;
          plan: "pro" | "business";
          profile_id: string | null;
          status: "active" | "past_due" | "cancelled" | "expired";
          updated_at: string;
          user_id: string;
        };
        Insert: {
          amount_inr: number;
          billing_cycle: "monthly" | "annual";
          created_at?: string;
          current_period_end?: string | null;
          current_period_start?: string | null;
          gateway?: string;
          gateway_customer_id?: string | null;
          gateway_subscription_id?: string | null;
          id?: string;
          plan: "pro" | "business";
          profile_id?: string | null;
          status?: "active" | "past_due" | "cancelled" | "expired";
          updated_at?: string;
          user_id: string;
        };
        Update: {
          amount_inr?: number;
          billing_cycle?: "monthly" | "annual";
          created_at?: string;
          current_period_end?: string | null;
          current_period_start?: string | null;
          gateway?: string;
          gateway_customer_id?: string | null;
          gateway_subscription_id?: string | null;
          id?: string;
          plan?: "pro" | "business";
          profile_id?: string | null;
          status?: "active" | "past_due" | "cancelled" | "expired";
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "subscriptions_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      support_messages: {
        Row: {
          category: string;
          created_at: string;
          id: string;
          message: string;
          name: string | null;
          replies: Json;
          status: "open" | "answered" | "closed";
          subject: string;
          updated_at: string;
          user_email: string;
          user_id: string | null;
        };
        Insert: {
          category?: string;
          created_at?: string;
          id: string;
          message: string;
          name?: string | null;
          replies?: Json;
          status?: "open" | "answered" | "closed";
          subject: string;
          updated_at?: string;
          user_email: string;
          user_id?: string | null;
        };
        Update: {
          category?: string;
          created_at?: string;
          id?: string;
          message?: string;
          name?: string | null;
          replies?: Json;
          status?: "open" | "answered" | "closed";
          subject?: string;
          updated_at?: string;
          user_email?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          suspended: boolean;
          user_id: string;
        };
        Insert: {
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          suspended?: boolean;
          user_id: string;
        };
        Update: {
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          suspended?: boolean;
          user_id?: string;
        };
        Relationships: [];
      };
      verification_requests: {
        Row: {
          category: string;
          created_at: string;
          evidence_url: string | null;
          id: string;
          notes: string | null;
          profile_id: string;
          requested_badge: "blue" | "gold";
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: "pending" | "approved" | "rejected";
          updated_at: string;
          user_id: string;
        };
        Insert: {
          category: string;
          created_at?: string;
          evidence_url?: string | null;
          id?: string;
          notes?: string | null;
          profile_id: string;
          requested_badge?: "blue" | "gold";
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: "pending" | "approved" | "rejected";
          updated_at?: string;
          user_id: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          evidence_url?: string | null;
          id?: string;
          notes?: string | null;
          profile_id?: string;
          requested_badge?: "blue" | "gold";
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: "pending" | "approved" | "rejected";
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "verification_requests_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      public_profiles: {
        Row: {
          avatar_url: string | null;
          background: string | null;
          bio: string;
          created_at: string;
          custom_domain: string | null;
          display_name: string;
          id: string;
          instagram: string | null;
          linkedin: string | null;
          plan: string;
          qr_color: string | null;
          remove_branding: boolean;
          theme: string;
          updated_at: string;
          username: string;
          verified_badge: string | null;
          verified_at: string | null;
          verified_category: string | null;
          x_url: string | null;
          youtube: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      account_active: { Args: { _user: string }; Returns: boolean };
      admin_overview: { Args: never; Returns: Json };
      admin_profile_rows: {
        Args: never;
        Returns: {
          active: boolean;
          clicks: number;
          display_name: string;
          id: string;
          links: number;
          plan: string;
          user_id: string;
          username: string;
          views: number;
        }[];
      };
      admin_user_rows: {
        Args: never;
        Returns: {
          email: string;
          id: string;
          joined: string;
          name: string;
          role: string;
          suspended: boolean;
        }[];
      };
      creator_event_counts: {
        Args: { _days: number; _profile: string };
        Returns: Json;
      };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      hit_rate: { Args: { _key: string; _limit: number }; Returns: boolean };
      is_reserved_username: { Args: { u: string }; Returns: boolean };
      my_plan: { Args: never; Returns: string };
      owns_profile: { Args: { _profile: string }; Returns: boolean };
      profile_paid: { Args: { _profile: string }; Returns: boolean };
      profile_public: { Args: { _profile: string }; Returns: boolean };
      username_available: { Args: { _username: string }; Returns: boolean };
    };
    Enums: {
      app_role: "admin" | "moderator" | "user";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const;
