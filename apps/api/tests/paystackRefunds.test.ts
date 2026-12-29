import { test } from "node:test";
import assert from "node:assert/strict";
import { createPaystackRefund } from "../src/services/paystackRefunds.js";
import {
  createPaystackRefund,
  getPaystackRefund,
} from "../src/services/paystackRefunds.js";


const originalSecretKey = process.env.PAYSTACK_SECRET_KEY;

test("creates a refund using Paystack's expected request format", async () => {
  process.env.PAYSTACK_SECRET_KEY = "sk_test_mock";

  let capturedUrl = "";
  let capturedOptions: RequestInit | undefined;

  const mockFetch: typeof fetch = async (input, init) => {
    capturedUrl = String(input);
    capturedOptions = init;

    return new Response(
      JSON.stringify({
        status: true,
        message: "Refund has been queued for processing",
        data: {
          id: 12345,
          refund_reference: "refund_12345",
          status: "pending",
        },
      }),
      { status: 200 }
    );
  };

  try {
    const result = await createPaystackRefund(
      {
        transaction: "EXE-PAY-test123",
        amount: 250000,
        reference: "EXE-REFUND-test123",
        reason: "Customer returned the item",
      },
      mockFetch
    );

    assert.equal(capturedUrl, "https://api.paystack.co/refund");
    assert.equal(capturedOptions?.method, "POST");

    const headers = new Headers(capturedOptions?.headers);
    assert.equal(headers.get("Authorization"), "Bearer sk_test_mock");

    const body = JSON.parse(String(capturedOptions?.body));

    assert.deepEqual(body, {
      transaction: "EXE-PAY-test123",
      amount: 250000,
      currency: "NGN",
      merchant_note: "Customer returned the item",
      reference: "EXE-REFUND-test123",
    });

    assert.equal(result.success, true);
    assert.equal(result.httpStatus, 200);
    assert.equal(result.data?.status, "pending");
  } finally {
    if (originalSecretKey === undefined) {
      delete process.env.PAYSTACK_SECRET_KEY;
    } else {
      process.env.PAYSTACK_SECRET_KEY = originalSecretKey;
    }
  }
});

test("reports unsuccessful Paystack responses without claiming completion", async () => {
  process.env.PAYSTACK_SECRET_KEY = "sk_test_mock";

  const result = await createPaystackRefund(
    {
      transaction: "EXE-PAY-test123",
      amount: 250000,
      reference: "EXE-REFUND-test123",
      reason: "Customer returned the item",
    },
    async () =>
      new Response(
        JSON.stringify({
          status: false,
          message: "Refund could not be processed",
        }),
        { status: 400 }
      )
  );

  assert.equal(result.success, false);
  assert.equal(result.httpStatus, 400);
  assert.equal(result.message, "Refund could not be processed");

  if (originalSecretKey === undefined) {
    delete process.env.PAYSTACK_SECRET_KEY;
  } else {
    process.env.PAYSTACK_SECRET_KEY = originalSecretKey;
  }
});

test("rejects invalid refund amounts before contacting Paystack", async () => {
  process.env.PAYSTACK_SECRET_KEY = "sk_test_mock";

  let requestCalled = false;

  await assert.rejects(
    createPaystackRefund(
      {
        transaction: "EXE-PAY-test123",
        amount: 0,
        reference: "EXE-REFUND-test123",
        reason: "Invalid amount",
      },
      async () => {
        requestCalled = true;
        return new Response("{}");
      }
    ),
    /INVALID_PAYSTACK_REFUND_INPUT/
  );

  assert.equal(requestCalled, false);

  if (originalSecretKey === undefined) {
    delete process.env.PAYSTACK_SECRET_KEY;
  } else {
    process.env.PAYSTACK_SECRET_KEY = originalSecretKey;
  }
});

  //Verifies two things: A live secret key is rejected
  //No HTTP request reaches Paystack.
test("rejects live Paystack keys before contacting Paystack", async () => {
  process.env.PAYSTACK_SECRET_KEY = "sk_live_mock";

  let requestCalled = false;

  try {
    await assert.rejects(
      createPaystackRefund(
        {
          transaction: "EXE-PAY-test123",
          amount: 250000,
          reference: "EXE-REFUND-test123",
          reason: "Customer returned the item",
        },
        async () => {
          requestCalled = true;
          return new Response("{}");
        }
      ),
      /LIVE_REFUNDS_DISABLED/
    );

    assert.equal(requestCalled, false);
  } finally {
    if (originalSecretKey === undefined) {
      delete process.env.PAYSTACK_SECRET_KEY;
    } else {
      process.env.PAYSTACK_SECRET_KEY = originalSecretKey;
    }
  }
});  


test("retrieves an existing refund by its merchant reference", async () => {
  process.env.PAYSTACK_SECRET_KEY = "sk_test_mock";

  let capturedUrl = "";
  let capturedOptions: RequestInit | undefined;

  try {
    const result = await getPaystackRefund(
      "EXE_REFUND_test123",
      async (input, init) => {
        capturedUrl = String(input);
        capturedOptions = init;

        return new Response(
          JSON.stringify({
            status: true,
            message: "Refund retrieved successfully",
            data: [
                {
              id: 12345,
              reference: "EXE_REFUND_test123",
              status: "processing",
            },
            ],
          }),
          { status: 200 }
        );
      }
    );

    assert.equal(
      capturedUrl,
      "https://api.paystack.co/refund?reference=EXE_REFUND_test123"
    );
    assert.equal(capturedOptions?.method, "GET");

    const headers = new Headers(capturedOptions?.headers);
    assert.equal(headers.get("Authorization"), "Bearer sk_test_mock");

    assert.equal(result.success, true);
    assert.equal(result.data?.[0]?.status, "processing");
    assert.equal(result.data?.[0]?.id, 12345);
  } finally {
    if (originalSecretKey === undefined) {
      delete process.env.PAYSTACK_SECRET_KEY;
    } else {
      process.env.PAYSTACK_SECRET_KEY = originalSecretKey;
    }
  }
});