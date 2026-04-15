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
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Parse multipart form data
    const formData = await req.formData();
    const token = formData.get("token") as string;
    const qtyReceived = parseInt(formData.get("qtyReceived") as string, 10);
    const remarks = (formData.get("remarks") as string || "").substring(0, 500);
    const file = formData.get("file") as File | null;

    if (!token) {
      return new Response(
        JSON.stringify({ error: "Token is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate token
    const { data: tokenData, error: tokenError } = await supabase
      .from("pod_tokens")
      .select("id, lr_id, used, expires_at")
      .eq("token", token)
      .single();

    if (tokenError || !tokenData) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired token" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (tokenData.used) {
      return new Response(
        JSON.stringify({ error: "This token has already been used" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (new Date(tokenData.expires_at) < new Date()) {
      return new Response(
        JSON.stringify({ error: "This token has expired" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const lrId = tokenData.lr_id;

    // Fetch LR details
    const { data: lr, error: lrError } = await supabase
      .from("lrs")
      .select("id, lr_number, total_packages")
      .eq("id", lrId)
      .single();

    if (lrError || !lr) {
      return new Response(
        JSON.stringify({ error: "LR not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate quantity
    if (isNaN(qtyReceived) || qtyReceived < 0) {
      return new Response(
        JSON.stringify({ error: "Quantity must be a positive number" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (lr.total_packages && qtyReceived > lr.total_packages * 2) {
      return new Response(
        JSON.stringify({ error: "Quantity exceeds expected packages" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Upload file if provided
    let filePath: string | null = null;
    if (file) {
      // Validate file type
      const allowedTypes = ["image/jpeg", "image/jpg", "image/png"];
      if (!allowedTypes.includes(file.type)) {
        return new Response(
          JSON.stringify({ error: "Only JPEG and PNG images are allowed" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        return new Response(
          JSON.stringify({ error: "File size must be under 10MB" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const fileExt = file.type === "image/png" ? "png" : "jpg";
      filePath = `${lrId}/${Date.now()}_${crypto.randomUUID().substring(0, 8)}.${fileExt}`;

      const arrayBuffer = await file.arrayBuffer();
      const { error: uploadError } = await supabase.storage
        .from("pod-uploads")
        .upload(filePath, arrayBuffer, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        console.error("Storage upload error:", uploadError);
        return new Response(
          JSON.stringify({ error: "Failed to upload file" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Create pod_uploads record
      const { error: podDbError } = await supabase.from("pod_uploads").insert({
        lr_id: lrId,
        file_path: filePath,
        file_name: `POD_${lr.lr_number}_${Date.now()}.${fileExt}`,
        file_type: file.type,
      });

      if (podDbError) {
        console.error("POD DB insert error:", podDbError);
        // Clean up uploaded file
        await supabase.storage.from("pod-uploads").remove([filePath]);
        return new Response(
          JSON.stringify({ error: "Failed to save upload record" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Determine delivery status
    const deliveryDate = new Date().toISOString().split("T")[0];
    const newStatus = qtyReceived >= (lr.total_packages || 0) ? "delivered" : "partial";

    // Upsert delivery record
    const { data: existingDelivery } = await supabase
      .from("deliveries")
      .select("id")
      .eq("lr_id", lrId)
      .maybeSingle();

    if (existingDelivery) {
      await supabase
        .from("deliveries")
        .update({
          delivery_date: deliveryDate,
          delivered_qty: qtyReceived,
          receiver_name: remarks || null,
          status: newStatus,
        })
        .eq("id", existingDelivery.id);
    } else {
      await supabase.from("deliveries").insert({
        lr_id: lrId,
        delivery_date: deliveryDate,
        delivered_qty: qtyReceived,
        receiver_name: remarks || null,
        status: newStatus,
      });
    }

    // Update LR delivery status
    await supabase
      .from("lrs")
      .update({ delivery_status: newStatus })
      .eq("id", lrId);

    // Mark token as used
    await supabase
      .from("pod_tokens")
      .update({ used: true, used_at: new Date().toISOString() })
      .eq("id", tokenData.id);

    return new Response(
      JSON.stringify({
        success: true,
        message: "POD submitted successfully",
        lr_number: lr.lr_number,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("submit-pod error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
