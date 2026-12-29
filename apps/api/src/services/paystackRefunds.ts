type CreatePaystackRefundInput = {
  transaction: string;
  amount: number;
  reference: string;
  reason: string;
};

type PaystackRefundResult = {
  id?: number;
  reference?: string;
  status?: string;
};

type PaystackRefundResponse = {
  success: boolean;
  httpStatus: number;
  message: string;
  data?: PaystackRefundResult;
};

type PaystackRefundLookupResponse = {
  success: boolean;
  httpStatus: number;
  message: string;
  data?: PaystackRefundResult[];
};

export async function createPaystackRefund(
  input: CreatePaystackRefundInput,
  request: typeof fetch = fetch
): Promise<PaystackRefundResponse> {

  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (!secretKey) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured.");
  }

  if (!secretKey.startsWith("sk_test_")) {
    throw new Error("LIVE_REFUNDS_DISABLED");
}

  if (
    !input.transaction.trim() ||
    !Number.isSafeInteger(input.amount) ||
    input.amount <= 0 ||
    !/^[A-Za-z0-9_-]{8,64}$/.test(input.reference)
  ) {
    throw new Error("INVALID_PAYSTACK_REFUND_INPUT");
  }

  const response = await request("https://api.paystack.co/refund", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      transaction: input.transaction,
      amount: input.amount,
      currency: "NGN",
      merchant_note: input.reason,
      reference: input.reference,
    }),
    signal: AbortSignal.timeout(10000),
  });

  const result = (await response.json().catch(() => null)) as {
    status?: boolean;
    message?: string;
    data?: PaystackRefundResult;
  } | null;

  return {
    success: response.ok && result?.status === true,
    httpStatus: response.status,
    message: result?.message ?? "Invalid response from Paystack.",
    data: result?.data,
  };
}

export async function getPaystackRefund(
  reference: string,
  request: typeof fetch = fetch
): Promise<PaystackRefundLookupResponse> {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (!secretKey) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured.");
  }

  if (!secretKey.startsWith("sk_test_")) {
    throw new Error("LIVE_REFUNDS_DISABLED");
  }

  if (!/^[A-Za-z0-9_-]{8,64}$/.test(reference)) {
    throw new Error("INVALID_PAYSTACK_REFUND_REFERENCE");
  }

  const response = await request(
    `https://api.paystack.co/refund?reference=${encodeURIComponent(reference)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${secretKey}`,
      },
      signal: AbortSignal.timeout(10000),
    }
  );

  const result = (await response.json().catch(() => null)) as {
    status?: boolean;
    message?: string;
    data?: PaystackRefundResult[];
  } | null;

  return {
    success: response.ok && result?.status === true,
    httpStatus: response.status,
    message: result?.message ?? "Invalid response from Paystack.",
    data: result?.data,
  };
}