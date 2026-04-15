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
      companies: {
        Row: {
          address_line_1: string
          address_line_2: string | null
          address_line_3: string | null
          bank_account_no: string | null
          bank_branch: string | null
          bank_ifsc: string | null
          bank_name: string | null
          cin_no: string | null
          city: string | null
          company_code: string
          company_name: string
          contact_person: string
          contact_person_2: string | null
          contact_person_3: string | null
          created_at: string | null
          email: string | null
          email_2: string | null
          email_3: string | null
          gst_no: string | null
          id: string
          is_active: boolean | null
          lr_prefix: string | null
          mobile: string
          mobile_2: string | null
          mobile_3: string | null
          pincode: string
          product_type: string | null
          state: string | null
          updated_at: string | null
          upi_id: string | null
          upi_qr_path: string | null
        }
        Insert: {
          address_line_1: string
          address_line_2?: string | null
          address_line_3?: string | null
          bank_account_no?: string | null
          bank_branch?: string | null
          bank_ifsc?: string | null
          bank_name?: string | null
          cin_no?: string | null
          city?: string | null
          company_code: string
          company_name: string
          contact_person: string
          contact_person_2?: string | null
          contact_person_3?: string | null
          created_at?: string | null
          email?: string | null
          email_2?: string | null
          email_3?: string | null
          gst_no?: string | null
          id?: string
          is_active?: boolean | null
          lr_prefix?: string | null
          mobile: string
          mobile_2?: string | null
          mobile_3?: string | null
          pincode: string
          product_type?: string | null
          state?: string | null
          updated_at?: string | null
          upi_id?: string | null
          upi_qr_path?: string | null
        }
        Update: {
          address_line_1?: string
          address_line_2?: string | null
          address_line_3?: string | null
          bank_account_no?: string | null
          bank_branch?: string | null
          bank_ifsc?: string | null
          bank_name?: string | null
          cin_no?: string | null
          city?: string | null
          company_code?: string
          company_name?: string
          contact_person?: string
          contact_person_2?: string | null
          contact_person_3?: string | null
          created_at?: string | null
          email?: string | null
          email_2?: string | null
          email_3?: string | null
          gst_no?: string | null
          id?: string
          is_active?: boolean | null
          lr_prefix?: string | null
          mobile?: string
          mobile_2?: string | null
          mobile_3?: string | null
          pincode?: string
          product_type?: string | null
          state?: string | null
          updated_at?: string | null
          upi_id?: string | null
          upi_qr_path?: string | null
        }
        Relationships: []
      }
      consignees: {
        Row: {
          address: string | null
          city: string | null
          company_id: string
          consignee_code: string
          consignee_name: string
          contact_name: string | null
          contact_name_2: string | null
          contact_name_3: string | null
          created_at: string | null
          email: string | null
          email_2: string | null
          email_3: string | null
          gst_no: string | null
          id: string
          is_active: boolean | null
          mobile: string | null
          mobile_2: string | null
          mobile_3: string | null
          name_hi: string | null
          pincode: string | null
          state: string | null
        }
        Insert: {
          address?: string | null
          city?: string | null
          company_id: string
          consignee_code: string
          consignee_name: string
          contact_name?: string | null
          contact_name_2?: string | null
          contact_name_3?: string | null
          created_at?: string | null
          email?: string | null
          email_2?: string | null
          email_3?: string | null
          gst_no?: string | null
          id?: string
          is_active?: boolean | null
          mobile?: string | null
          mobile_2?: string | null
          mobile_3?: string | null
          name_hi?: string | null
          pincode?: string | null
          state?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          company_id?: string
          consignee_code?: string
          consignee_name?: string
          contact_name?: string | null
          contact_name_2?: string | null
          contact_name_3?: string | null
          created_at?: string | null
          email?: string | null
          email_2?: string | null
          email_3?: string | null
          gst_no?: string | null
          id?: string
          is_active?: boolean | null
          mobile?: string | null
          mobile_2?: string | null
          mobile_3?: string | null
          name_hi?: string | null
          pincode?: string | null
          state?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consignees_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      consignor_share_tokens: {
        Row: {
          company_id: string
          consignor_id: string
          created_at: string | null
          created_by: string | null
          expires_at: string | null
          id: string
          is_active: boolean | null
          label: string | null
          token: string
        }
        Insert: {
          company_id: string
          consignor_id: string
          created_at?: string | null
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          label?: string | null
          token?: string
        }
        Update: {
          company_id?: string
          consignor_id?: string
          created_at?: string | null
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          label?: string | null
          token?: string
        }
        Relationships: []
      }
      consignors: {
        Row: {
          address: string | null
          city: string | null
          company_id: string
          consignor_code: string
          consignor_name: string
          contact_name: string | null
          contact_name_2: string | null
          contact_name_3: string | null
          created_at: string | null
          email: string | null
          email_2: string | null
          email_3: string | null
          gst_no: string | null
          id: string
          is_active: boolean | null
          mobile: string | null
          mobile_2: string | null
          mobile_3: string | null
          name_hi: string | null
          pincode: string | null
          state: string | null
        }
        Insert: {
          address?: string | null
          city?: string | null
          company_id: string
          consignor_code: string
          consignor_name: string
          contact_name?: string | null
          contact_name_2?: string | null
          contact_name_3?: string | null
          created_at?: string | null
          email?: string | null
          email_2?: string | null
          email_3?: string | null
          gst_no?: string | null
          id?: string
          is_active?: boolean | null
          mobile?: string | null
          mobile_2?: string | null
          mobile_3?: string | null
          name_hi?: string | null
          pincode?: string | null
          state?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          company_id?: string
          consignor_code?: string
          consignor_name?: string
          contact_name?: string | null
          contact_name_2?: string | null
          contact_name_3?: string | null
          created_at?: string | null
          email?: string | null
          email_2?: string | null
          email_3?: string | null
          gst_no?: string | null
          id?: string
          is_active?: boolean | null
          mobile?: string | null
          mobile_2?: string | null
          mobile_3?: string | null
          name_hi?: string | null
          pincode?: string | null
          state?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consignors_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      csv_column_mappings: {
        Row: {
          company_id: string
          created_at: string | null
          id: string
          is_active: boolean | null
          mapping_name: string
          source_column: string
          target_field: string
          updated_at: string | null
        }
        Insert: {
          company_id: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          mapping_name: string
          source_column: string
          target_field: string
          updated_at?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          mapping_name?: string
          source_column?: string
          target_field?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "csv_column_mappings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      deliveries: {
        Row: {
          created_at: string | null
          delivered_qty: number | null
          delivery_date: string | null
          id: string
          lr_id: string
          receiver_name: string | null
          status: Database["public"]["Enums"]["delivery_status"] | null
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          created_at?: string | null
          delivered_qty?: number | null
          delivery_date?: string | null
          id?: string
          lr_id: string
          receiver_name?: string | null
          status?: Database["public"]["Enums"]["delivery_status"] | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          created_at?: string | null
          delivered_qty?: number | null
          delivery_date?: string | null
          id?: string
          lr_id?: string
          receiver_name?: string | null
          status?: Database["public"]["Enums"]["delivery_status"] | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deliveries_lr_id_fkey"
            columns: ["lr_id"]
            isOneToOne: false
            referencedRelation: "lrs"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_items: {
        Row: {
          amount: number | null
          created_at: string | null
          id: string
          invoice_id: string
          lr_id: string
        }
        Insert: {
          amount?: number | null
          created_at?: string | null
          id?: string
          invoice_id: string
          lr_id: string
        }
        Update: {
          amount?: number | null
          created_at?: string | null
          id?: string
          invoice_id?: string
          lr_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_items_lr_id_fkey"
            columns: ["lr_id"]
            isOneToOne: false
            referencedRelation: "lrs"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          company_id: string
          consignor_id: string | null
          created_at: string | null
          created_by: string | null
          from_date: string
          id: string
          invoice_date: string
          invoice_number: string
          remarks: string | null
          to_date: string
          total_amount: number | null
          total_lrs: number | null
          updated_at: string | null
        }
        Insert: {
          company_id: string
          consignor_id?: string | null
          created_at?: string | null
          created_by?: string | null
          from_date: string
          id?: string
          invoice_date?: string
          invoice_number: string
          remarks?: string | null
          to_date: string
          total_amount?: number | null
          total_lrs?: number | null
          updated_at?: string | null
        }
        Update: {
          company_id?: string
          consignor_id?: string | null
          created_at?: string | null
          created_by?: string | null
          from_date?: string
          id?: string
          invoice_date?: string
          invoice_number?: string
          remarks?: string | null
          to_date?: string
          total_amount?: number | null
          total_lrs?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_consignor_id_fkey"
            columns: ["consignor_id"]
            isOneToOne: false
            referencedRelation: "consignors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_consignor_id_fkey"
            columns: ["consignor_id"]
            isOneToOne: false
            referencedRelation: "consignors_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_items: {
        Row: {
          amount: number | null
          created_at: string | null
          id: string
          lr_id: string
          material_description: string | null
          product_id: string | null
          quantity: number | null
          rate: number | null
          sr_no: number
          weight: number | null
        }
        Insert: {
          amount?: number | null
          created_at?: string | null
          id?: string
          lr_id: string
          material_description?: string | null
          product_id?: string | null
          quantity?: number | null
          rate?: number | null
          sr_no: number
          weight?: number | null
        }
        Update: {
          amount?: number | null
          created_at?: string | null
          id?: string
          lr_id?: string
          material_description?: string | null
          product_id?: string | null
          quantity?: number | null
          rate?: number | null
          sr_no?: number
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "lr_items_lr_id_fkey"
            columns: ["lr_id"]
            isOneToOne: false
            referencedRelation: "lrs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      lrs: {
        Row: {
          cancelled_at: string | null
          cancelled_by: string | null
          cancelled_reason: string | null
          claim_amount: number | null
          company_id: string
          consignee_id: string | null
          consignor_id: string | null
          created_at: string | null
          created_by: string | null
          delivery_status: Database["public"]["Enums"]["delivery_status"] | null
          destination: string | null
          eway_bill_no: string | null
          from_town_id: string | null
          id: string
          invoice_amount: number | null
          invoice_date: string | null
          invoice_no: string | null
          is_cancelled: boolean | null
          load_type: string | null
          local_carting_agent_id: string | null
          lr_date: string
          lr_number: string
          lr_type: Database["public"]["Enums"]["lr_type"]
          mode: string | null
          other_charges: number | null
          other_charges_type: string | null
          package_type: string | null
          print_amount: boolean | null
          private_marka: string | null
          remarks: string | null
          to_town_id: string | null
          total_amount: number | null
          total_packages: number | null
          total_weight: number | null
          updated_at: string | null
          vehicle_number: string | null
        }
        Insert: {
          cancelled_at?: string | null
          cancelled_by?: string | null
          cancelled_reason?: string | null
          claim_amount?: number | null
          company_id: string
          consignee_id?: string | null
          consignor_id?: string | null
          created_at?: string | null
          created_by?: string | null
          delivery_status?:
            | Database["public"]["Enums"]["delivery_status"]
            | null
          destination?: string | null
          eway_bill_no?: string | null
          from_town_id?: string | null
          id?: string
          invoice_amount?: number | null
          invoice_date?: string | null
          invoice_no?: string | null
          is_cancelled?: boolean | null
          load_type?: string | null
          local_carting_agent_id?: string | null
          lr_date?: string
          lr_number: string
          lr_type?: Database["public"]["Enums"]["lr_type"]
          mode?: string | null
          other_charges?: number | null
          other_charges_type?: string | null
          package_type?: string | null
          print_amount?: boolean | null
          private_marka?: string | null
          remarks?: string | null
          to_town_id?: string | null
          total_amount?: number | null
          total_packages?: number | null
          total_weight?: number | null
          updated_at?: string | null
          vehicle_number?: string | null
        }
        Update: {
          cancelled_at?: string | null
          cancelled_by?: string | null
          cancelled_reason?: string | null
          claim_amount?: number | null
          company_id?: string
          consignee_id?: string | null
          consignor_id?: string | null
          created_at?: string | null
          created_by?: string | null
          delivery_status?:
            | Database["public"]["Enums"]["delivery_status"]
            | null
          destination?: string | null
          eway_bill_no?: string | null
          from_town_id?: string | null
          id?: string
          invoice_amount?: number | null
          invoice_date?: string | null
          invoice_no?: string | null
          is_cancelled?: boolean | null
          load_type?: string | null
          local_carting_agent_id?: string | null
          lr_date?: string
          lr_number?: string
          lr_type?: Database["public"]["Enums"]["lr_type"]
          mode?: string | null
          other_charges?: number | null
          other_charges_type?: string | null
          package_type?: string | null
          print_amount?: boolean | null
          private_marka?: string | null
          remarks?: string | null
          to_town_id?: string | null
          total_amount?: number | null
          total_packages?: number | null
          total_weight?: number | null
          updated_at?: string | null
          vehicle_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lrs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lrs_consignee_id_fkey"
            columns: ["consignee_id"]
            isOneToOne: false
            referencedRelation: "consignees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lrs_consignee_id_fkey"
            columns: ["consignee_id"]
            isOneToOne: false
            referencedRelation: "consignees_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lrs_consignor_id_fkey"
            columns: ["consignor_id"]
            isOneToOne: false
            referencedRelation: "consignors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lrs_consignor_id_fkey"
            columns: ["consignor_id"]
            isOneToOne: false
            referencedRelation: "consignors_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lrs_from_town_id_fkey"
            columns: ["from_town_id"]
            isOneToOne: false
            referencedRelation: "towns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lrs_to_town_id_fkey"
            columns: ["to_town_id"]
            isOneToOne: false
            referencedRelation: "towns"
            referencedColumns: ["id"]
          },
        ]
      }
      manifest_items: {
        Row: {
          created_at: string | null
          id: string
          lr_id: string
          manifest_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          lr_id: string
          manifest_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          lr_id?: string
          manifest_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "manifest_items_lr_id_fkey"
            columns: ["lr_id"]
            isOneToOne: false
            referencedRelation: "lrs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manifest_items_manifest_id_fkey"
            columns: ["manifest_id"]
            isOneToOne: false
            referencedRelation: "manifests"
            referencedColumns: ["id"]
          },
        ]
      }
      manifests: {
        Row: {
          company_id: string
          created_at: string | null
          created_by: string | null
          destination: string | null
          driver_allowance: number | null
          driver_name: string | null
          fuel_cost: number | null
          id: string
          manifest_date: string
          manifest_number: string
          other_charges: number | null
          toll_charges: number | null
          total_distance: number | null
          trip_cost: number | null
          vehicle_number: string | null
          vendor_id: string | null
        }
        Insert: {
          company_id: string
          created_at?: string | null
          created_by?: string | null
          destination?: string | null
          driver_allowance?: number | null
          driver_name?: string | null
          fuel_cost?: number | null
          id?: string
          manifest_date?: string
          manifest_number: string
          other_charges?: number | null
          toll_charges?: number | null
          total_distance?: number | null
          trip_cost?: number | null
          vehicle_number?: string | null
          vendor_id?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          created_by?: string | null
          destination?: string | null
          driver_allowance?: number | null
          driver_name?: string | null
          fuel_cost?: number | null
          id?: string
          manifest_date?: string
          manifest_number?: string
          other_charges?: number | null
          toll_charges?: number | null
          total_distance?: number | null
          trip_cost?: number | null
          vehicle_number?: string | null
          vendor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "manifests_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manifests_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      pod_tokens: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          lr_id: string
          token: string
          used: boolean
          used_at: string | null
        }
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          lr_id: string
          token?: string
          used?: boolean
          used_at?: string | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          lr_id?: string
          token?: string
          used?: boolean
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pod_tokens_lr_id_fkey"
            columns: ["lr_id"]
            isOneToOne: false
            referencedRelation: "lrs"
            referencedColumns: ["id"]
          },
        ]
      }
      pod_uploads: {
        Row: {
          file_name: string | null
          file_path: string
          file_type: string | null
          id: string
          lr_id: string
          uploaded_at: string | null
          uploaded_by: string | null
        }
        Insert: {
          file_name?: string | null
          file_path: string
          file_type?: string | null
          id?: string
          lr_id: string
          uploaded_at?: string | null
          uploaded_by?: string | null
        }
        Update: {
          file_name?: string | null
          file_path?: string
          file_type?: string | null
          id?: string
          lr_id?: string
          uploaded_at?: string | null
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pod_uploads_lr_id_fkey"
            columns: ["lr_id"]
            isOneToOne: false
            referencedRelation: "lrs"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          company_id: string
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          product_name: string
        }
        Insert: {
          company_id: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          product_name: string
        }
        Update: {
          company_id?: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          product_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          dob: string
          first_name: string
          id: string
          is_active: boolean | null
          is_first_login: boolean | null
          last_name: string
          must_reset_password: boolean | null
          updated_at: string | null
          username: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          dob: string
          first_name: string
          id: string
          is_active?: boolean | null
          is_first_login?: boolean | null
          last_name: string
          must_reset_password?: boolean | null
          updated_at?: string | null
          username: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          dob?: string
          first_name?: string
          id?: string
          is_active?: boolean | null
          is_first_login?: boolean | null
          last_name?: string
          must_reset_password?: boolean | null
          updated_at?: string | null
          username?: string
        }
        Relationships: []
      }
      rates: {
        Row: {
          company_id: string
          consignor_id: string | null
          created_at: string | null
          effective_date: string
          end_date: string | null
          from_location: string | null
          from_town_id: string | null
          id: string
          is_active: boolean | null
          od_charges: number | null
          product_id: string | null
          rate_per_box: number | null
          rate_per_kg: number | null
          rate_per_package: number | null
          rate_type: string | null
          region: string | null
          to_location: string | null
          to_town_id: string | null
        }
        Insert: {
          company_id: string
          consignor_id?: string | null
          created_at?: string | null
          effective_date: string
          end_date?: string | null
          from_location?: string | null
          from_town_id?: string | null
          id?: string
          is_active?: boolean | null
          od_charges?: number | null
          product_id?: string | null
          rate_per_box?: number | null
          rate_per_kg?: number | null
          rate_per_package?: number | null
          rate_type?: string | null
          region?: string | null
          to_location?: string | null
          to_town_id?: string | null
        }
        Update: {
          company_id?: string
          consignor_id?: string | null
          created_at?: string | null
          effective_date?: string
          end_date?: string | null
          from_location?: string | null
          from_town_id?: string | null
          id?: string
          is_active?: boolean | null
          od_charges?: number | null
          product_id?: string | null
          rate_per_box?: number | null
          rate_per_kg?: number | null
          rate_per_package?: number | null
          rate_type?: string | null
          region?: string | null
          to_location?: string | null
          to_town_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rates_consignor_id_fkey"
            columns: ["consignor_id"]
            isOneToOne: false
            referencedRelation: "consignors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rates_consignor_id_fkey"
            columns: ["consignor_id"]
            isOneToOne: false
            referencedRelation: "consignors_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rates_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      tat_master: {
        Row: {
          company_id: string
          consignor_id: string | null
          created_at: string | null
          distance_km: number | null
          from_city: string | null
          from_district: string | null
          from_pincode: string | null
          from_state: string | null
          id: string
          is_active: boolean | null
          kms_slab: string | null
          load_type: string | null
          qty_slab: string | null
          qty_slab_pcs: number | null
          target_days: number
          to_district: string | null
          to_pincode: string | null
          to_state: string | null
          to_town_id: string | null
          updated_at: string | null
          weight_slab_kg: number | null
        }
        Insert: {
          company_id: string
          consignor_id?: string | null
          created_at?: string | null
          distance_km?: number | null
          from_city?: string | null
          from_district?: string | null
          from_pincode?: string | null
          from_state?: string | null
          id?: string
          is_active?: boolean | null
          kms_slab?: string | null
          load_type?: string | null
          qty_slab?: string | null
          qty_slab_pcs?: number | null
          target_days?: number
          to_district?: string | null
          to_pincode?: string | null
          to_state?: string | null
          to_town_id?: string | null
          updated_at?: string | null
          weight_slab_kg?: number | null
        }
        Update: {
          company_id?: string
          consignor_id?: string | null
          created_at?: string | null
          distance_km?: number | null
          from_city?: string | null
          from_district?: string | null
          from_pincode?: string | null
          from_state?: string | null
          id?: string
          is_active?: boolean | null
          kms_slab?: string | null
          load_type?: string | null
          qty_slab?: string | null
          qty_slab_pcs?: number | null
          target_days?: number
          to_district?: string | null
          to_pincode?: string | null
          to_state?: string | null
          to_town_id?: string | null
          updated_at?: string | null
          weight_slab_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tat_master_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tat_master_consignor_id_fkey"
            columns: ["consignor_id"]
            isOneToOne: false
            referencedRelation: "consignors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tat_master_consignor_id_fkey"
            columns: ["consignor_id"]
            isOneToOne: false
            referencedRelation: "consignors_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tat_master_to_town_id_fkey"
            columns: ["to_town_id"]
            isOneToOne: false
            referencedRelation: "towns"
            referencedColumns: ["id"]
          },
        ]
      }
      towns: {
        Row: {
          company_id: string
          created_at: string | null
          district: string | null
          id: string
          is_active: boolean | null
          name_hi: string | null
          pincode: string | null
          region: string | null
          state: string | null
          town_name: string
        }
        Insert: {
          company_id: string
          created_at?: string | null
          district?: string | null
          id?: string
          is_active?: boolean | null
          name_hi?: string | null
          pincode?: string | null
          region?: string | null
          state?: string | null
          town_name: string
        }
        Update: {
          company_id?: string
          created_at?: string | null
          district?: string | null
          id?: string
          is_active?: boolean | null
          name_hi?: string | null
          pincode?: string | null
          region?: string | null
          state?: string | null
          town_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "towns_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      user_companies: {
        Row: {
          company_id: string
          id: string
          user_id: string
        }
        Insert: {
          company_id: string
          id?: string
          user_id: string
        }
        Update: {
          company_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_companies_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vendors: {
        Row: {
          address_line_1: string | null
          address_line_2: string | null
          address_line_3: string | null
          bank_account_no: string | null
          bank_branch: string | null
          bank_ifsc: string | null
          bank_name: string | null
          city: string | null
          company_id: string
          contact_name: string | null
          contact_name_2: string | null
          created_at: string | null
          declaration_path: string | null
          gst_no: string | null
          id: string
          is_active: boolean | null
          mobile: string | null
          mobile_2: string | null
          pan_no: string | null
          pincode: string | null
          state: string | null
          updated_at: string | null
          vehicle_number: string | null
          vehicle_type: string | null
          vendor_code: string
          vendor_name: string
          vendor_type: string | null
        }
        Insert: {
          address_line_1?: string | null
          address_line_2?: string | null
          address_line_3?: string | null
          bank_account_no?: string | null
          bank_branch?: string | null
          bank_ifsc?: string | null
          bank_name?: string | null
          city?: string | null
          company_id: string
          contact_name?: string | null
          contact_name_2?: string | null
          created_at?: string | null
          declaration_path?: string | null
          gst_no?: string | null
          id?: string
          is_active?: boolean | null
          mobile?: string | null
          mobile_2?: string | null
          pan_no?: string | null
          pincode?: string | null
          state?: string | null
          updated_at?: string | null
          vehicle_number?: string | null
          vehicle_type?: string | null
          vendor_code: string
          vendor_name: string
          vendor_type?: string | null
        }
        Update: {
          address_line_1?: string | null
          address_line_2?: string | null
          address_line_3?: string | null
          bank_account_no?: string | null
          bank_branch?: string | null
          bank_ifsc?: string | null
          bank_name?: string | null
          city?: string | null
          company_id?: string
          contact_name?: string | null
          contact_name_2?: string | null
          created_at?: string | null
          declaration_path?: string | null
          gst_no?: string | null
          id?: string
          is_active?: boolean | null
          mobile?: string | null
          mobile_2?: string | null
          pan_no?: string | null
          pincode?: string | null
          state?: string | null
          updated_at?: string | null
          vehicle_number?: string | null
          vehicle_type?: string | null
          vendor_code?: string
          vendor_name?: string
          vendor_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vendors_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      consignees_safe: {
        Row: {
          address: string | null
          city: string | null
          company_id: string | null
          consignee_code: string | null
          consignee_name: string | null
          contact_name: string | null
          contact_name_2: string | null
          contact_name_3: string | null
          created_at: string | null
          email: string | null
          email_2: string | null
          email_3: string | null
          gst_no: string | null
          id: string | null
          is_active: boolean | null
          mobile: string | null
          mobile_2: string | null
          mobile_3: string | null
          pincode: string | null
          state: string | null
        }
        Insert: {
          address?: never
          city?: string | null
          company_id?: string | null
          consignee_code?: string | null
          consignee_name?: string | null
          contact_name?: never
          contact_name_2?: never
          contact_name_3?: never
          created_at?: string | null
          email?: never
          email_2?: never
          email_3?: never
          gst_no?: never
          id?: string | null
          is_active?: boolean | null
          mobile?: never
          mobile_2?: never
          mobile_3?: never
          pincode?: never
          state?: string | null
        }
        Update: {
          address?: never
          city?: string | null
          company_id?: string | null
          consignee_code?: string | null
          consignee_name?: string | null
          contact_name?: never
          contact_name_2?: never
          contact_name_3?: never
          created_at?: string | null
          email?: never
          email_2?: never
          email_3?: never
          gst_no?: never
          id?: string | null
          is_active?: boolean | null
          mobile?: never
          mobile_2?: never
          mobile_3?: never
          pincode?: never
          state?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consignees_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      consignors_safe: {
        Row: {
          address: string | null
          city: string | null
          company_id: string | null
          consignor_code: string | null
          consignor_name: string | null
          contact_name: string | null
          contact_name_2: string | null
          contact_name_3: string | null
          created_at: string | null
          email: string | null
          email_2: string | null
          email_3: string | null
          gst_no: string | null
          id: string | null
          is_active: boolean | null
          mobile: string | null
          mobile_2: string | null
          mobile_3: string | null
          pincode: string | null
          state: string | null
        }
        Insert: {
          address?: never
          city?: string | null
          company_id?: string | null
          consignor_code?: string | null
          consignor_name?: string | null
          contact_name?: never
          contact_name_2?: never
          contact_name_3?: never
          created_at?: string | null
          email?: never
          email_2?: never
          email_3?: never
          gst_no?: never
          id?: string | null
          is_active?: boolean | null
          mobile?: never
          mobile_2?: never
          mobile_3?: never
          pincode?: never
          state?: string | null
        }
        Update: {
          address?: never
          city?: string | null
          company_id?: string | null
          consignor_code?: string | null
          consignor_name?: string | null
          contact_name?: never
          contact_name_2?: never
          contact_name_3?: never
          created_at?: string | null
          email?: never
          email_2?: never
          email_3?: never
          gst_no?: never
          id?: string | null
          is_active?: boolean | null
          mobile?: never
          mobile_2?: never
          mobile_3?: never
          pincode?: never
          state?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consignors_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      generate_company_code: { Args: { company_name: string }; Returns: string }
      generate_invoice_number: {
        Args: { p_company_id: string }
        Returns: string
      }
      generate_lr_number: { Args: { p_company_id: string }; Returns: string }
      generate_manifest_number: {
        Args: { p_company_id: string }
        Returns: string
      }
      generate_pod_token: { Args: { p_lr_id: string }; Returns: string }
      get_user_email_by_username: {
        Args: { p_username: string }
        Returns: string
      }
      has_company_access: {
        Args: { _company_id: string; _user_id: string }
        Returns: boolean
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
      delivery_status: "pending" | "delivered" | "partial" | "not_delivered"
      lr_type: "to_pay" | "paid" | "tbb"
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
      app_role: ["admin", "user"],
      delivery_status: ["pending", "delivered", "partial", "not_delivered"],
      lr_type: ["to_pay", "paid", "tbb"],
    },
  },
} as const
