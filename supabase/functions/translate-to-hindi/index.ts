import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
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

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Supabase configuration is missing");
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch all consignors
    const { data: consignors, error: consignorsError } = await supabase
      .from('consignors')
      .select('id, consignor_name');
    
    if (consignorsError) throw consignorsError;

    // Fetch all consignees
    const { data: consignees, error: consigneesError } = await supabase
      .from('consignees')
      .select('id, consignee_name');
    
    if (consigneesError) throw consigneesError;

    const allNames = [
      ...(consignors || []).map(c => ({ type: 'consignor', id: c.id, name: c.consignor_name })),
      ...(consignees || []).map(c => ({ type: 'consignee', id: c.id, name: c.consignee_name })),
    ];

    console.log(`Translating ${allNames.length} names to Hindi...`);

    // Batch translate using AI
    const namesText = allNames.map((n, i) => `${i + 1}. ${n.name}`).join('\n');
    
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: `You are a transliteration expert. Convert the given English/Roman text names to Hindi (Devanagari script). 
These are Indian business names like "Krishi Sewa Kendra" = "कृषि सेवा केंद्र", "Patidar" = "पाटीदार", "Enterprises" = "एंटरप्राइजेज".
For proper nouns and names, use phonetic transliteration.
Return ONLY a JSON array with the translated names in the same order, no explanations.
Example input:
1. Pankaj Krishi Sewa Kendra
2. Shubham Enterprises

Example output:
["पंकज कृषि सेवा केंद्र", "शुभम एंटरप्राइजेज"]`
          },
          {
            role: "user",
            content: `Translate these names to Hindi (Devanagari script):\n${namesText}`
          }
        ],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI API error:", response.status, errorText);
      throw new Error(`AI API error: ${response.status}`);
    }

    const aiResult = await response.json();
    const translatedText = aiResult.choices?.[0]?.message?.content || "";
    
    console.log("AI response:", translatedText);

    // Parse the JSON array from the response
    let translatedNames: string[];
    try {
      // Extract JSON array from the response (it might be wrapped in markdown code blocks)
      const jsonMatch = translatedText.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        throw new Error("No JSON array found in AI response");
      }
      translatedNames = JSON.parse(jsonMatch[0]);
    } catch (parseError) {
      console.error("Failed to parse AI response:", parseError);
      throw new Error("Failed to parse AI translation response");
    }

    if (translatedNames.length !== allNames.length) {
      console.warn(`Warning: Got ${translatedNames.length} translations for ${allNames.length} names`);
    }

    // Update the database
    const updates = { consignors: 0, consignees: 0, errors: [] as string[] };

    for (let i = 0; i < Math.min(allNames.length, translatedNames.length); i++) {
      const item = allNames[i];
      const hindiName = translatedNames[i];
      
      if (!hindiName || hindiName.trim() === '') {
        updates.errors.push(`Empty translation for: ${item.name}`);
        continue;
      }

      if (item.type === 'consignor') {
        const { error } = await supabase
          .from('consignors')
          .update({ consignor_name: hindiName })
          .eq('id', item.id);
        
        if (error) {
          updates.errors.push(`Consignor update failed for ${item.name}: ${error.message}`);
        } else {
          updates.consignors++;
          console.log(`Updated consignor: ${item.name} -> ${hindiName}`);
        }
      } else {
        const { error } = await supabase
          .from('consignees')
          .update({ consignee_name: hindiName })
          .eq('id', item.id);
        
        if (error) {
          updates.errors.push(`Consignee update failed for ${item.name}: ${error.message}`);
        } else {
          updates.consignees++;
          console.log(`Updated consignee: ${item.name} -> ${hindiName}`);
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Translated ${updates.consignors} consignors and ${updates.consignees} consignees to Hindi`,
        updates,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
