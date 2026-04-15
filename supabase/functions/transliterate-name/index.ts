import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const { names } = await req.json();
    if (!names || !Array.isArray(names) || names.length === 0) {
      return new Response(
        JSON.stringify({ success: false, error: "No names provided" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const namesText = names.map((n: string, i: number) => `${i + 1}. ${n}`).join('\n');

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are a Hindi transliterator for Indian names and business names. Convert each English name to Hindi Devanagari script using phonetic transliteration. CRITICAL RULES:
1. Output MUST be 100% Devanagari script only - no English/Roman letters at all
2. Every single word must be converted to Devanagari
3. "Indore" → "इंदौर", "Bhopal" → "भोपाल", "Mumbai" → "मुंबई", "Delhi" → "दिल्ली", "Agra" → "आगरा"
4. "Traders" → "ट्रेडर्स", "Enterprises" → "एंटरप्राइजेज", "Industries" → "इंडस्ट्रीज", "Agro" → "एग्रो"
5. "Pvt Ltd" → "प्रा. लि.", "Limited" → "लिमिटेड", "Chemical" → "केमिकल"
6. Unknown words: use phonetic Devanagari - NEVER leave any English letters
7. Return ONLY a JSON array like ["हिंदी नाम 1", "हिंदी नाम 2"] - no explanation, no markdown`
          },
          {
            role: "user",
            content: `Transliterate these ${names.length} names to Hindi Devanagari:\n${namesText}\n\nReturn JSON array with exactly ${names.length} elements.`
          }
        ],
        temperature: 0.1,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`AI API error: ${response.status} - ${errText}`);
    }

    const aiResult = await response.json();
    const content = aiResult.choices?.[0]?.message?.content || "[]";

    // Extract JSON array
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error("No JSON array in AI response");
    }
    const transliterated: string[] = JSON.parse(jsonMatch[0]);

    return new Response(
      JSON.stringify({ success: true, results: transliterated }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Transliterate error:", error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
