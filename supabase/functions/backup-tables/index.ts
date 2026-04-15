import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Verify the user is authenticated and is super admin
    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!);
    const { data: { user }, error: authError } = await anonClient.auth.getUser(
      authHeader.replace("Bearer ", "")
    );

    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check super admin
    const { data: isAdmin } = await supabase.rpc("is_super_admin", { _user_id: user.id });
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: "Only super admin can create backups" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { company_id } = await req.json();
    if (!company_id) {
      return new Response(JSON.stringify({ error: "company_id is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const tables = [
      { name: "lrs", select: "lr_number, lr_date, lr_type, total_packages, total_weight, total_amount, delivery_status, destination, invoice_no, eway_bill_no, remarks, private_marka, other_charges, is_cancelled" },
      { name: "consignors", select: "consignor_code, consignor_name, address, city, state, pincode, gst_no, contact_name, mobile, email" },
      { name: "consignees", select: "consignee_code, consignee_name, address, city, state, pincode, gst_no, contact_name, mobile, email" },
      { name: "deliveries", select: "lr_id, delivery_date, delivered_qty, receiver_name, status" },
      { name: "manifests", select: "manifest_number, manifest_date, vehicle_number, driver_name, destination, trip_cost, fuel_cost, toll_charges, total_distance" },
      { name: "vendors", select: "vendor_code, vendor_name, vendor_type, vehicle_number, contact_name, mobile, gst_no, pan_no" },
    ];

    const results: Record<string, { rows: number; file: string }> = {};
    const timestamp = new Date().toISOString().split("T")[0];

    for (const table of tables) {
      // Fetch all records in batches
      const allRows: any[] = [];
      let from = 0;
      const batchSize = 1000;

      while (true) {
        let query = supabase.from(table.name).select(table.select);
        
        // Filter by company_id (deliveries don't have direct company_id)
        if (table.name !== "deliveries") {
          query = query.eq("company_id", company_id);
        }
        
        query = query.range(from, from + batchSize - 1);
        const { data, error } = await query;

        if (error) {
          console.error(`Error fetching ${table.name}:`, error);
          break;
        }
        allRows.push(...(data || []));
        if (!data || data.length < batchSize) break;
        from += batchSize;
      }

      if (allRows.length === 0) {
        results[table.name] = { rows: 0, file: "" };
        continue;
      }

      // Convert to CSV
      const headers = Object.keys(allRows[0]);
      const csvRows = [
        headers.join(","),
        ...allRows.map((row) =>
          headers
            .map((h) => {
              const val = row[h];
              if (val === null || val === undefined) return "";
              const str = String(val);
              return str.includes(",") || str.includes('"') || str.includes("\n")
                ? `"${str.replace(/"/g, '""')}"`
                : str;
            })
            .join(",")
        ),
      ];
      const csvContent = csvRows.join("\n");

      // Upload to storage
      const filePath = `backups/${company_id}/${timestamp}/${table.name}.csv`;
      const { error: uploadError } = await supabase.storage
        .from("pod-uploads")
        .upload(filePath, new TextEncoder().encode(csvContent), {
          contentType: "text/csv",
          upsert: true,
        });

      if (uploadError) {
        console.error(`Error uploading ${table.name} backup:`, uploadError);
        results[table.name] = { rows: allRows.length, file: "upload_failed" };
      } else {
        results[table.name] = { rows: allRows.length, file: filePath };
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Backup completed for ${timestamp}`,
        tables: results,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("backup-tables error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
