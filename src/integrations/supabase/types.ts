export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.4";
  };
  public: {
    Tables: {
      brand_details: {
        Row: {
          id: string;
          user_id: string;
          brand_name: string | null;
          what_they_sell: string | null;
          country_founded: string | null;
          brand_status: string | null;
          current_sales: string | null;
          us_entry_timeline: string | null;
          street_address: string | null;
          city: string | null;
          state_province: string | null;
          postal_code: string | null;
          address_country: string | null;
          legal_entity_name: string | null;
          entity_type: string | null;
          primary_owner_name: string | null;
          owner_title: string | null;
          ownership_percentage: number | null;
          disclosures: string | null;
          product_categories: string[] | null;
          specific_products: string | null;
          manufacturing_countries: string[] | null;
          has_us_manufacturing: boolean | null;
          manufacturing_details: string | null;
          target_sales_channels: string[] | null;
          target_geographies: string[] | null;
          target_customers: string | null;
          target_volume: string | null;
          additional_info: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          brand_name?: string | null;
          what_they_sell?: string | null;
          country_founded?: string | null;
          brand_status?: string | null;
          current_sales?: string | null;
          us_entry_timeline?: string | null;
          street_address?: string | null;
          city?: string | null;
          state_province?: string | null;
          postal_code?: string | null;
          address_country?: string | null;
          legal_entity_name?: string | null;
          entity_type?: string | null;
          primary_owner_name?: string | null;
          owner_title?: string | null;
          ownership_percentage?: number | null;
          disclosures?: string | null;
          product_categories?: string[] | null;
          specific_products?: string | null;
          manufacturing_countries?: string[] | null;
          has_us_manufacturing?: boolean | null;
          manufacturing_details?: string | null;
          target_sales_channels?: string[] | null;
          target_geographies?: string[] | null;
          target_customers?: string | null;
          target_volume?: string | null;
          additional_info?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          brand_name?: string | null;
          what_they_sell?: string | null;
          country_founded?: string | null;
          brand_status?: string | null;
          current_sales?: string | null;
          us_entry_timeline?: string | null;
          street_address?: string | null;
          city?: string | null;
          state_province?: string | null;
          postal_code?: string | null;
          address_country?: string | null;
          legal_entity_name?: string | null;
          entity_type?: string | null;
          primary_owner_name?: string | null;
          owner_title?: string | null;
          ownership_percentage?: number | null;
          disclosures?: string | null;
          product_categories?: string[] | null;
          specific_products?: string | null;
          manufacturing_countries?: string[] | null;
          has_us_manufacturing?: boolean | null;
          manufacturing_details?: string | null;
          target_sales_channels?: string[] | null;
          target_geographies?: string[] | null;
          target_customers?: string | null;
          target_volume?: string | null;
          additional_info?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      agreements_pricing: {
        Row: {
          created_at: string;
          delivery_terms: string | null;
          framework_docs: string[] | null;
          id: string;
          nda_docs: string[] | null;
          pricing_docs: string[] | null;
          sla_docs: string[] | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          delivery_terms?: string | null;
          framework_docs?: string[] | null;
          id?: string;
          nda_docs?: string[] | null;
          pricing_docs?: string[] | null;
          sla_docs?: string[] | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          delivery_terms?: string | null;
          framework_docs?: string[] | null;
          id?: string;
          nda_docs?: string[] | null;
          pricing_docs?: string[] | null;
          sla_docs?: string[] | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      company_profile_legal: {
        Row: {
          articles_docs: string[] | null;
          business_address: string | null;
          city: string | null;
          company_name: string | null;
          country: string | null;
          created_at: string;
          email: string | null;
          id: string;
          incorporation_docs: string[] | null;
          industry: string | null;
          licenses_docs: string[] | null;
          phone_number: string | null;
          registration_number: string | null;
          updated_at: string;
          user_id: string;
          website: string | null;
        };
        Insert: {
          articles_docs?: string[] | null;
          business_address?: string | null;
          city?: string | null;
          company_name?: string | null;
          country?: string | null;
          created_at?: string;
          email?: string | null;
          id?: string;
          incorporation_docs?: string[] | null;
          industry?: string | null;
          licenses_docs?: string[] | null;
          phone_number?: string | null;
          registration_number?: string | null;
          updated_at?: string;
          user_id: string;
          website?: string | null;
        };
        Update: {
          articles_docs?: string[] | null;
          business_address?: string | null;
          city?: string | null;
          company_name?: string | null;
          country?: string | null;
          created_at?: string;
          email?: string | null;
          id?: string;
          incorporation_docs?: string[] | null;
          industry?: string | null;
          licenses_docs?: string[] | null;
          phone_number?: string | null;
          registration_number?: string | null;
          updated_at?: string;
          user_id?: string;
          website?: string | null;
        };
        Relationships: [];
      };
      compliance_esg: {
        Row: {
          anti_bribery_docs: string[] | null;
          carbon_footprint_docs: string[] | null;
          conflict_minerals_docs: string[] | null;
          created_at: string;
          csr_policies_docs: string[] | null;
          data_protection_docs: string[] | null;
          environmental_permits_docs: string[] | null;
          human_rights_docs: string[] | null;
          id: string;
          safety_data_docs: string[] | null;
          updated_at: string;
          user_id: string;
          worker_safety_docs: string[] | null;
        };
        Insert: {
          anti_bribery_docs?: string[] | null;
          carbon_footprint_docs?: string[] | null;
          conflict_minerals_docs?: string[] | null;
          created_at?: string;
          csr_policies_docs?: string[] | null;
          data_protection_docs?: string[] | null;
          environmental_permits_docs?: string[] | null;
          human_rights_docs?: string[] | null;
          id?: string;
          safety_data_docs?: string[] | null;
          updated_at?: string;
          user_id: string;
          worker_safety_docs?: string[] | null;
        };
        Update: {
          anti_bribery_docs?: string[] | null;
          carbon_footprint_docs?: string[] | null;
          conflict_minerals_docs?: string[] | null;
          created_at?: string;
          csr_policies_docs?: string[] | null;
          data_protection_docs?: string[] | null;
          environmental_permits_docs?: string[] | null;
          human_rights_docs?: string[] | null;
          id?: string;
          safety_data_docs?: string[] | null;
          updated_at?: string;
          user_id?: string;
          worker_safety_docs?: string[] | null;
        };
        Relationships: [];
      };
      financial_tax_details: {
        Row: {
          bank_info: string | null;
          created_at: string;
          creditworthiness_docs: string[] | null;
          financial_statements_docs: string[] | null;
          id: string;
          tax_id: string | null;
          tax_residency_docs: string[] | null;
          updated_at: string;
          user_id: string;
          withholding_tax_docs: string[] | null;
        };
        Insert: {
          bank_info?: string | null;
          created_at?: string;
          creditworthiness_docs?: string[] | null;
          financial_statements_docs?: string[] | null;
          id?: string;
          tax_id?: string | null;
          tax_residency_docs?: string[] | null;
          updated_at?: string;
          user_id: string;
          withholding_tax_docs?: string[] | null;
        };
        Update: {
          bank_info?: string | null;
          created_at?: string;
          creditworthiness_docs?: string[] | null;
          financial_statements_docs?: string[] | null;
          id?: string;
          tax_id?: string | null;
          tax_residency_docs?: string[] | null;
          updated_at?: string;
          user_id?: string;
          withholding_tax_docs?: string[] | null;
        };
        Relationships: [];
      };
      insurance: {
        Row: {
          created_at: string;
          cyber_liability_docs: string[] | null;
          general_liability_docs: string[] | null;
          id: string;
          professional_indemnity_docs: string[] | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          cyber_liability_docs?: string[] | null;
          general_liability_docs?: string[] | null;
          id?: string;
          professional_indemnity_docs?: string[] | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          cyber_liability_docs?: string[] | null;
          general_liability_docs?: string[] | null;
          id?: string;
          professional_indemnity_docs?: string[] | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      inventory: {
        Row: {
          created_at: string;
          id: string;
          product_description: string | null;
          product_name: string;
          quantity: number;
          updated_at: string;
          user_id: string;
          warehouse_id: string | null;
        };
        Insert: {
          created_at?: string;
          id?: string;
          product_description?: string | null;
          product_name: string;
          quantity?: number;
          updated_at?: string;
          user_id: string;
          warehouse_id?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          product_description?: string | null;
          product_name?: string;
          quantity?: number;
          updated_at?: string;
          user_id?: string;
          warehouse_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "inventory_warehouse_id_fkey";
            columns: ["warehouse_id"];
            isOneToOne: false;
            referencedRelation: "warehouses";
            referencedColumns: ["id"];
          },
        ];
      };
      onboarding_sections: {
        Row: {
          approved_by: string | null;
          created_at: string;
          error_message: string | null;
          id: string;
          section_id: string;
          status: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          approved_by?: string | null;
          created_at?: string;
          error_message?: string | null;
          id?: string;
          section_id: string;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          approved_by?: string | null;
          created_at?: string;
          error_message?: string | null;
          id?: string;
          section_id?: string;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          created_at: string;
          customer_address: string;
          customer_name: string;
          id: string;
          products: Json;
          shipped_date: string | null;
          shipped_through: string | null;
          shopify_order_id: string | null;
          source: string | null;
          source_store_name: string | null;
          status: string;
          tracking_id: string | null;
          updated_at: string;
          user_id: string;
          warehouse_id: string | null;
        };
        Insert: {
          created_at?: string;
          customer_address: string;
          customer_name: string;
          id?: string;
          products?: Json;
          shipped_date?: string | null;
          shipped_through?: string | null;
          shopify_order_id?: string | null;
          source?: string | null;
          source_store_name?: string | null;
          status?: string;
          tracking_id?: string | null;
          updated_at?: string;
          user_id: string;
          warehouse_id?: string | null;
        };
        Update: {
          created_at?: string;
          customer_address?: string;
          customer_name?: string;
          id?: string;
          products?: Json;
          shipped_date?: string | null;
          shipped_through?: string | null;
          shopify_order_id?: string | null;
          source?: string | null;
          source_store_name?: string | null;
          status?: string;
          tracking_id?: string | null;
          updated_at?: string;
          user_id?: string;
          warehouse_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "orders_warehouse_id_fkey";
            columns: ["warehouse_id"];
            isOneToOne: false;
            referencedRelation: "warehouses";
            referencedColumns: ["id"];
          },
        ];
      };
      ownership_disclosures: {
        Row: {
          created_at: string;
          id: string;
          litigation_docs: string[] | null;
          ubo_docs: string[] | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          litigation_docs?: string[] | null;
          ubo_docs?: string[] | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          litigation_docs?: string[] | null;
          ubo_docs?: string[] | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          assigned_warehouse_id: string | null;
          company_name: string | null;
          contact_person: string | null;
          country: string | null;
          created_at: string;
          id: string;
          onboarding_complete: boolean | null;
          orbit_brand_id: string | null;
          shopify_domain: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          assigned_warehouse_id?: string | null;
          company_name?: string | null;
          contact_person?: string | null;
          country?: string | null;
          created_at?: string;
          id?: string;
          onboarding_complete?: boolean | null;
          orbit_brand_id?: string | null;
          shopify_domain?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          assigned_warehouse_id?: string | null;
          company_name?: string | null;
          contact_person?: string | null;
          country?: string | null;
          created_at?: string;
          id?: string;
          onboarding_complete?: boolean | null;
          orbit_brand_id?: string | null;
          shopify_domain?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_assigned_vendor_id_fkey";
            columns: ["assigned_warehouse_id"];
            isOneToOne: false;
            referencedRelation: "warehouses";
            referencedColumns: ["id"];
          },
        ];
      };
      quality_operations: {
        Row: {
          calibration_docs: string[] | null;
          certificates_origin_docs: string[] | null;
          created_at: string;
          export_license_docs: string[] | null;
          id: string;
          industry_certs_docs: string[] | null;
          ppap_docs: string[] | null;
          quality_certs_docs: string[] | null;
          quality_manual_docs: string[] | null;
          test_reports_docs: string[] | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          calibration_docs?: string[] | null;
          certificates_origin_docs?: string[] | null;
          created_at?: string;
          export_license_docs?: string[] | null;
          id?: string;
          industry_certs_docs?: string[] | null;
          ppap_docs?: string[] | null;
          quality_certs_docs?: string[] | null;
          quality_manual_docs?: string[] | null;
          test_reports_docs?: string[] | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          calibration_docs?: string[] | null;
          certificates_origin_docs?: string[] | null;
          created_at?: string;
          export_license_docs?: string[] | null;
          id?: string;
          industry_certs_docs?: string[] | null;
          ppap_docs?: string[] | null;
          quality_certs_docs?: string[] | null;
          quality_manual_docs?: string[] | null;
          test_reports_docs?: string[] | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      shipments: {
        Row: {
          carrier_name: string | null;
          condition_on_arrival: string | null;
          created_at: string;
          departure_date: string | null;
          discrepancy_notes: string | null;
          id: string;
          po_number: string | null;
          products: Json | null;
          received_at: string | null;
          received_by: string | null;
          status: string;
          tracking_id: string;
          updated_at: string;
          user_id: string;
          warehouse_id: string | null;
        };
        Insert: {
          carrier_name?: string | null;
          condition_on_arrival?: string | null;
          created_at?: string;
          departure_date?: string | null;
          discrepancy_notes?: string | null;
          id?: string;
          po_number?: string | null;
          products?: Json | null;
          received_at?: string | null;
          received_by?: string | null;
          status?: string;
          tracking_id: string;
          updated_at?: string;
          user_id: string;
          warehouse_id?: string | null;
        };
        Update: {
          carrier_name?: string | null;
          condition_on_arrival?: string | null;
          created_at?: string;
          departure_date?: string | null;
          discrepancy_notes?: string | null;
          id?: string;
          po_number?: string | null;
          products?: Json | null;
          received_at?: string | null;
          received_by?: string | null;
          status?: string;
          tracking_id?: string;
          updated_at?: string;
          user_id?: string;
          warehouse_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "shipments_warehouse_id_fkey";
            columns: ["warehouse_id"];
            isOneToOne: false;
            referencedRelation: "warehouses";
            referencedColumns: ["id"];
          },
        ];
      };
      shopify_fulfillments: {
        Row: {
          created_at: string;
          created_at_shopify: string | null;
          delivered_at: string | null;
          estimated_delivery_at: string | null;
          fetched_at: string;
          id: string;
          line_items: Json | null;
          order_number: string | null;
          raw_data: Json | null;
          shop_domain: string;
          shopify_fulfillment_id: string;
          shopify_order_id: string;
          status: string | null;
          tracking_company: string | null;
          tracking_number: string | null;
          tracking_url: string | null;
          updated_at: string;
          updated_at_shopify: string | null;
        };
        Insert: {
          created_at?: string;
          created_at_shopify?: string | null;
          delivered_at?: string | null;
          estimated_delivery_at?: string | null;
          fetched_at?: string;
          id?: string;
          line_items?: Json | null;
          order_number?: string | null;
          raw_data?: Json | null;
          shop_domain: string;
          shopify_fulfillment_id: string;
          shopify_order_id: string;
          status?: string | null;
          tracking_company?: string | null;
          tracking_number?: string | null;
          tracking_url?: string | null;
          updated_at?: string;
          updated_at_shopify?: string | null;
        };
        Update: {
          created_at?: string;
          created_at_shopify?: string | null;
          delivered_at?: string | null;
          estimated_delivery_at?: string | null;
          fetched_at?: string;
          id?: string;
          line_items?: Json | null;
          order_number?: string | null;
          raw_data?: Json | null;
          shop_domain?: string;
          shopify_fulfillment_id?: string;
          shopify_order_id?: string;
          status?: string | null;
          tracking_company?: string | null;
          tracking_number?: string | null;
          tracking_url?: string | null;
          updated_at?: string;
          updated_at_shopify?: string | null;
        };
        Relationships: [];
      };
      shopify_orders: {
        Row: {
          billing_address: Json | null;
          created_at: string;
          currency: string | null;
          customer_data: Json | null;
          customer_name: string | null;
          customer_phone: string | null;
          email: string | null;
          financial_status: string | null;
          fulfillment_status: string | null;
          id: string;
          line_items: Json | null;
          order_number: string | null;
          raw_data: Json | null;
          shipping_address: Json | null;
          shop_domain: string;
          shopify_created_at: string | null;
          shopify_order_id: string;
          shopify_updated_at: string | null;
          subtotal_price: number | null;
          total_price: number | null;
          total_tax: number | null;
          updated_at: string;
        };
        Insert: {
          billing_address?: Json | null;
          created_at?: string;
          currency?: string | null;
          customer_data?: Json | null;
          customer_name?: string | null;
          customer_phone?: string | null;
          email?: string | null;
          financial_status?: string | null;
          fulfillment_status?: string | null;
          id?: string;
          line_items?: Json | null;
          order_number?: string | null;
          raw_data?: Json | null;
          shipping_address?: Json | null;
          shop_domain: string;
          shopify_created_at?: string | null;
          shopify_order_id: string;
          shopify_updated_at?: string | null;
          subtotal_price?: number | null;
          total_price?: number | null;
          total_tax?: number | null;
          updated_at?: string;
        };
        Update: {
          billing_address?: Json | null;
          created_at?: string;
          currency?: string | null;
          customer_data?: Json | null;
          customer_name?: string | null;
          customer_phone?: string | null;
          email?: string | null;
          financial_status?: string | null;
          fulfillment_status?: string | null;
          id?: string;
          line_items?: Json | null;
          order_number?: string | null;
          raw_data?: Json | null;
          shipping_address?: Json | null;
          shop_domain?: string;
          shopify_created_at?: string | null;
          shopify_order_id?: string;
          shopify_updated_at?: string | null;
          subtotal_price?: number | null;
          total_price?: number | null;
          total_tax?: number | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      shopify_webhooks: {
        Row: {
          created_at: string;
          id: string;
          payload: Json;
          processed: boolean;
          received_at: string;
          shop_domain: string;
          topic: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          payload: Json;
          processed?: boolean;
          received_at?: string;
          shop_domain: string;
          topic: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          payload?: Json;
          processed?: boolean;
          received_at?: string;
          shop_domain?: string;
          topic?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      staff_members: {
        Row: {
          created_at: string | null;
          email: string;
          first_name: string;
          id: string;
          invited_at: string | null;
          invited_by: string | null;
          is_active: boolean | null;
          last_name: string;
          role: Database["public"]["Enums"]["staff_role"];
          updated_at: string | null;
          user_id: string | null;
        };
        Insert: {
          created_at?: string | null;
          email: string;
          first_name: string;
          id?: string;
          invited_at?: string | null;
          invited_by?: string | null;
          is_active?: boolean | null;
          last_name: string;
          role?: Database["public"]["Enums"]["staff_role"];
          updated_at?: string | null;
          user_id?: string | null;
        };
        Update: {
          created_at?: string | null;
          email?: string;
          first_name?: string;
          id?: string;
          invited_at?: string | null;
          invited_by?: string | null;
          is_active?: boolean | null;
          last_name?: string;
          role?: Database["public"]["Enums"]["staff_role"];
          updated_at?: string | null;
          user_id?: string | null;
        };
        Relationships: [];
      };
      supplier_shopify_tokens: {
        Row: {
          access_token: string;
          created_at: string | null;
          id: string;
          scope: string | null;
          shop_domain: string;
          updated_at: string | null;
          user_id: string;
        };
        Insert: {
          access_token: string;
          created_at?: string | null;
          id?: string;
          scope?: string | null;
          shop_domain: string;
          updated_at?: string | null;
          user_id: string;
        };
        Update: {
          access_token?: string;
          created_at?: string | null;
          id?: string;
          scope?: string | null;
          shop_domain?: string;
          updated_at?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      supplier_warehouses: {
        Row: {
          allocated_storage_sqft: number | null;
          created_at: string;
          id: string;
          updated_at: string;
          user_id: string;
          warehouse_id: string;
        };
        Insert: {
          allocated_storage_sqft?: number | null;
          created_at?: string;
          id?: string;
          updated_at?: string;
          user_id: string;
          warehouse_id: string;
        };
        Update: {
          allocated_storage_sqft?: number | null;
          created_at?: string;
          id?: string;
          updated_at?: string;
          user_id?: string;
          warehouse_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "supplier_warehouses_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "supplier_warehouses_warehouse_id_fkey";
            columns: ["warehouse_id"];
            isOneToOne: false;
            referencedRelation: "warehouses";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      warehouse_owners: {
        Row: {
          created_at: string | null;
          id: string;
          role: Database["public"]["Enums"]["warehouse_role"];
          updated_at: string | null;
          user_id: string;
          warehouse_id: string;
        };
        Insert: {
          created_at?: string | null;
          id?: string;
          role?: Database["public"]["Enums"]["warehouse_role"];
          updated_at?: string | null;
          user_id: string;
          warehouse_id: string;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          role?: Database["public"]["Enums"]["warehouse_role"];
          updated_at?: string | null;
          user_id?: string;
          warehouse_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "warehouse_owners_warehouse_id_fkey";
            columns: ["warehouse_id"];
            isOneToOne: false;
            referencedRelation: "warehouses";
            referencedColumns: ["id"];
          },
        ];
      };
      warehouses: {
        Row: {
          address: string;
          contact_number: string;
          created_at: string;
          email: string;
          facility_lead: string | null;
          id: string;
          is_active: boolean | null;
          name: string;
          owner_email: string | null;
          owner_user_id: string | null;
          storage_size_sqft: number | null;
          updated_at: string;
        };
        Insert: {
          address: string;
          contact_number: string;
          created_at?: string;
          email: string;
          facility_lead?: string | null;
          id?: string;
          is_active?: boolean | null;
          name: string;
          owner_email?: string | null;
          owner_user_id?: string | null;
          storage_size_sqft?: number | null;
          updated_at?: string;
        };
        Update: {
          address?: string;
          contact_number?: string;
          created_at?: string;
          email?: string;
          facility_lead?: string | null;
          id?: string;
          is_active?: boolean | null;
          name?: string;
          owner_email?: string | null;
          owner_user_id?: string | null;
          storage_size_sqft?: number | null;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      generate_po_number: { Args: never; Returns: string };
      get_staff_role: {
        Args: { _user_id: string };
        Returns: Database["public"]["Enums"]["staff_role"];
      };
      get_user_role: {
        Args: { _user_id: string };
        Returns: Database["public"]["Enums"]["app_role"];
      };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      has_staff_permission: {
        Args: { _permission: string; _user_id: string };
        Returns: boolean;
      };
      is_warehouse_owner: {
        Args: { _user_id: string; _warehouse_id: string };
        Returns: boolean;
      };
      update_onboarding_status: {
        Args: {
          p_error_message?: string;
          p_section_id: string;
          p_status: string;
          p_user_id: string;
        };
        Returns: undefined;
      };
    };
    Enums: {
      app_role: "admin" | "supplier";
      staff_role: "full_access" | "maintainer";
      warehouse_role: "owner";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "supplier"],
      staff_role: ["full_access", "maintainer"],
      warehouse_role: ["owner"],
    },
  },
} as const;
