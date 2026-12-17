import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false },
});

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function hashCode(code: string): Promise<string> {
  const data = new TextEncoder().encode(code + "|" + (Deno.env.get("SUPABASE_URL") || ""));
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function generateCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += Math.floor(Math.random() * 10).toString();
  }
  return code;
}

async function sendOtpEmail(email: string, code: string, candidateName: string) {
  const resendApiKey = Deno.env.get("RESEND_API_KEY");
  const fromEmail = Deno.env.get("VOTE_FROM_EMAIL") || "noreply@rewards.app";

  if (!resendApiKey) {
    console.log("[vote-otp] RESEND_API_KEY not set — OTP code for", email, "is:", code);
    return { sent: false, fallback: true };
  }

  const html = `
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; padding: 32px;">
      <h2 style="color: #1a1a2e;">REWARDS — Code de confirmation</h2>
      <p style="color: #444; font-size: 16px;">Voici votre code de confirmation pour voter :</p>
      <div style="text-align: center; margin: 32px 0;">
        <span style="font-size: 40px; font-weight: 700; letter-spacing: 12px; color: #d4af37; background: #fafafa; padding: 16px 32px; border-radius: 12px; display: inline-block;">${code}</span>
      </div>
      <p style="color: #666; font-size: 14px;">Candidat : <strong>${candidateName}</strong></p>
      <p style="color: #999; font-size: 13px;">Ce code expire dans 10 minutes. Ne le partagez avec personne.</p>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `REWARDS <${fromEmail}>`,
        to: email,
        subject: "Votre code de confirmation — REWARDS",
        html,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error("[vote-otp] Resend error:", errText);
      return { sent: false, fallback: true };
    }
    return { sent: true, fallback: false };
  } catch (err) {
    console.error("[vote-otp] Email send error:", err);
    return { sent: false, fallback: true };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { action } = await req.json();

    // ---- SEND CODE ----
    if (action === "send_code") {
      const { email, category_id, candidate_id, year } = await req.json();

      if (!email || !category_id || !candidate_id || !year) {
        return jsonResponse({ success: false, error: "Missing parameters." }, 400);
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return jsonResponse({ success: false, error: "Invalid email address." }, 400);
      }

      // Rate limit: max 5 codes per email in 30 minutes
      const thirtyMinAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();
      const { count } = await supabase
        .from("vote_verifications")
        .select("*", { count: "exact", head: true })
        .eq("email", email)
        .gte("created_at", thirtyMinAgo);

      if (count !== null && count >= 5) {
        return jsonResponse(
          { success: false, error: "Too many code requests. Please try again later." },
          429
        );
      }

      // Check eligibility
      const { data: elig } = await supabase.rpc("check_vote_eligibility", {
        p_email: email,
        p_category_id: category_id,
        p_year: year,
      });

      if (elig && !elig.eligible) {
        return jsonResponse({ success: false, error: elig.error }, 409);
      }

      // Verify candidate exists and belongs to category
      const { data: candidate } = await supabase
        .from("candidates")
        .select("id, first_name, last_name, category_id")
        .eq("id", candidate_id)
        .eq("category_id", category_id)
        .maybeSingle();

      if (!candidate) {
        return jsonResponse({ success: false, error: "Candidate not found." }, 404);
      }

      // Generate code
      const code = generateCode();
      const codeHash = await hashCode(code);

      // Store via SECURITY DEFINER function
      const { error: createErr } = await supabase.rpc("create_verification", {
        p_email: email,
        p_category_id: category_id,
        p_candidate_id: candidate_id,
        p_year: year,
        p_code_hash: codeHash,
        p_expires_minutes: 10,
      });

      if (createErr) {
        return jsonResponse({ success: false, error: createErr.message }, 500);
      }

      // Send email
      const candidateName = `${candidate.first_name} ${candidate.last_name}`;
      const emailResult = await sendOtpEmail(email, code, candidateName);

      return jsonResponse({
        success: true,
        message: "Verification code sent.",
        dev_code: emailResult.fallback ? code : undefined,
      });
    }

    // ---- VERIFY CODE ----
    if (action === "verify_code") {
      const { code, email, category_id, candidate_id, year } = await req.json();

      if (!code || !email || !category_id || !candidate_id || !year) {
        return jsonResponse({ success: false, error: "Missing parameters." }, 400);
      }

      // Hash the submitted code and compare via cast_vote
      const codeHash = await hashCode(code);

      const { data, error } = await supabase.rpc("cast_vote", {
        p_code: codeHash,
        p_email: email,
        p_category_id: category_id,
        p_candidate_id: candidate_id,
        p_year: year,
      });

      if (error) {
        return jsonResponse({ success: false, error: error.message }, 500);
      }

      if (data && data.success) {
        return jsonResponse({ success: true, message: data.message });
      }

      return jsonResponse(
        { success: false, error: data?.error || "Verification failed." },
        400
      );
    }

    return jsonResponse({ success: false, error: "Unknown action." }, 400);
  } catch (err) {
    console.error("[vote-otp] Error:", err);
    return jsonResponse({ success: false, error: "Server error." }, 500);
  }
});
