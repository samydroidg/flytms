import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface ResetPasswordRequest {
  email?: string;
  phone?: string;
  redirectTo: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, phone, redirectTo }: ResetPasswordRequest = await req.json();

    // Create Supabase admin client
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    if (email) {
      // Check if user exists with this email
      const { data: users, error: listError } = await supabaseAdmin.auth.admin.listUsers();
      
      if (listError) {
        console.error("Error listing users:", listError);
        return new Response(
          JSON.stringify({ error: "Failed to verify email" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const userExists = users.users.some(
        (user) => user.email?.toLowerCase() === email.toLowerCase()
      );

      if (!userExists) {
        // Return 200 with error flag so frontend can handle it properly
        return new Response(
          JSON.stringify({ 
            success: false,
            error: "not_registered",
            message: "No account found with this email address. Please check your email or sign up." 
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // User exists, send password reset email
      const { error: resetError } = await supabaseAdmin.auth.admin.generateLink({
        type: "recovery",
        email: email,
        options: {
          redirectTo: redirectTo,
        },
      });

      if (resetError) {
        console.error("Error generating reset link:", resetError);
        // Fall back to standard reset method
        const { error: fallbackError } = await supabaseAdmin.auth.resetPasswordForEmail(email, {
          redirectTo: redirectTo,
        });
        
        if (fallbackError) {
          return new Response(
            JSON.stringify({ error: fallbackError.message }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
      }

      return new Response(
        JSON.stringify({ success: true, message: "Password reset link sent to your email" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (phone) {
      // Format phone number
      const formattedPhone = phone.startsWith("+") ? phone : `+91${phone}`;
      
      // Check if user exists with this phone
      const { data: users, error: listError } = await supabaseAdmin.auth.admin.listUsers();
      
      if (listError) {
        console.error("Error listing users:", listError);
        return new Response(
          JSON.stringify({ error: "Failed to verify phone" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const userExists = users.users.some(
        (user) => user.phone === formattedPhone
      );

      if (!userExists) {
        // Return 200 with error flag so frontend can handle it properly
        return new Response(
          JSON.stringify({ 
            success: false,
            error: "not_registered",
            message: "No account found with this mobile number. Please check your number or sign up." 
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Note: OTP sending would require additional SMS provider setup
      // For now, return that phone OTP is not configured
      return new Response(
        JSON.stringify({ 
          success: false,
          error: "phone_not_configured",
          message: "Phone OTP is not configured. Please use email for password reset." 
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Email or phone is required" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Something went wrong";
    console.error("Error in reset-password function:", errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});