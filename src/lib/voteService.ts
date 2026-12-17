const API_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/vote-otp`;

type SendCodeResponse = {
  success: boolean;
  error?: string;
  message?: string;
  dev_code?: string;
};

type VerifyCodeResponse = {
  success: boolean;
  error?: string;
  message?: string;
};

async function callEdgeFunction(body: Record<string, unknown>) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    return { success: false, error: data.error || `Request failed (${res.status})` };
  }

  return res.json();
}

export async function sendVoteCode(
  email: string,
  categoryId: string,
  candidateId: string,
  year: number
): Promise<SendCodeResponse> {
  return callEdgeFunction({
    action: 'send_code',
    email,
    category_id: categoryId,
    candidate_id: candidateId,
    year,
  });
}

export async function verifyVoteCode(
  code: string,
  email: string,
  categoryId: string,
  candidateId: string,
  year: number
): Promise<VerifyCodeResponse> {
  return callEdgeFunction({
    action: 'verify_code',
    code,
    email,
    category_id: categoryId,
    candidate_id: candidateId,
    year,
  });
}
