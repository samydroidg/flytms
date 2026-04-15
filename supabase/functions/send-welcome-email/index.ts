import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "npm:resend@4.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface WelcomeEmailRequest {
  user_id: string;
  email: string;
  full_name: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) {
      console.error("RESEND_API_KEY not configured");
      return new Response(
        JSON.stringify({ error: "Email service not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const resend = new Resend(resendApiKey);

    const { user_id, email, full_name }: WelcomeEmailRequest = await req.json();

    console.log("Processing welcome email for:", { user_id, email, full_name });

    if (!user_id || !email) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create Supabase admin client to check/update profile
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

    // Check if user already received welcome email (not first login)
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('is_first_login, must_reset_password')
      .eq('id', user_id)
      .single();

    if (profileError) {
      console.log("Profile not found, might be creating:", profileError);
    }

    // Only send email if this is first login
    if (profile && !profile.is_first_login) {
      console.log("Not first login, skipping welcome email");
      return new Response(
        JSON.stringify({ success: true, message: "Not first login, email not sent" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Generate username from email (part before @)
    const username = email.split('@')[0];
    const defaultPassword = 'P@ssw0rd';

    // Send welcome email
    const emailResponse = await resend.emails.send({
      from: "SkyTrans Admin <admin@skytrans.co.in>",
      to: [email],
      subject: "Welcome to FlyTMS - Your Account Credentials",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; margin: 0; padding: 20px; background-color: #f5f5f5;">
          <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <div style="background-color: #2563eb; padding: 24px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 24px;">Welcome to FlyTMS!</h1>
            </div>
            <div style="padding: 32px 24px;">
              <p style="font-size: 16px; color: #333; margin: 0 0 16px;">Hello ${full_name || username},</p>
              <p style="font-size: 16px; color: #333; margin: 0 0 24px;">Your account has been created successfully. Here are your login credentials:</p>
              
              <div style="background-color: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 20px; margin: 0 0 24px;">
                <p style="margin: 0 0 12px; font-size: 14px; color: #0369a1;">
                  <strong>Username:</strong> <span style="font-family: monospace; background: #e0f2fe; padding: 2px 6px; border-radius: 4px;">${username}</span>
                </p>
                <p style="margin: 0; font-size: 14px; color: #0369a1;">
                  <strong>Default Password:</strong> <span style="font-family: monospace; background: #e0f2fe; padding: 2px 6px; border-radius: 4px;">${defaultPassword}</span>
                </p>
              </div>
              
              <div style="background-color: #fef3c7; border: 1px solid #fcd34d; border-radius: 8px; padding: 16px; margin: 0 0 24px;">
                <p style="margin: 0; font-size: 14px; color: #92400e;">
                  <strong>⚠️ Important:</strong> For security reasons, you will be required to reset your password upon first login.
                </p>
              </div>
              
              <p style="font-size: 14px; color: #666; margin: 0;">
                If you have any questions, please contact your administrator.
              </p>
            </div>
            <div style="background-color: #f9fafb; padding: 16px 24px; text-align: center; border-top: 1px solid #e5e7eb;">
              <p style="margin: 0; font-size: 12px; color: #9ca3af;">
                This is an automated message from FlyTMS. Please do not reply to this email.
              </p>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    console.log("Welcome email sent successfully:", emailResponse);

    // Update profile to mark first login as complete and require password reset
    const { error: updateError } = await supabaseAdmin
      .from('profiles')
      .update({ 
        is_first_login: false,
        must_reset_password: true 
      })
      .eq('id', user_id);

    if (updateError) {
      console.error("Error updating profile:", updateError);
    }

    return new Response(
      JSON.stringify({ success: true, message: "Welcome email sent" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Something went wrong";
    console.error("Error in send-welcome-email function:", errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
