
import { Router } from "express";
import { createHash, randomBytes } from "node:crypto";
import pool from "../config/database.js";
import {
  consumeInventory,
  releaseInventory,
  reserveInventory,
} from "../services/inventory.js";
import { resolveGuestCustomer } from "../services/customerIdentity.js";


const router = Router();

router.post("/", async (req, res) => {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (!secretKey || !secretKey.startsWith("sk_test_")) {
    return res.status(503).json({
      success: false,
      message: "Paystack test payment is not configured.",
    });
  }

  // Validate the checkout idempotency key.
  const idempotencyKey = req.header("Idempotency-Key");

  if (
    !idempotencyKey ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      idempotencyKey
    )
  ) {
    return res.status(400).json({
      success: false,
      message: "A valid checkout request key is required.",
    });
  }

  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({
      success: false,
      message: "Invalid request data.",
    });
  }

  const { customer, delivery, items } = body;

  if (!customer || !delivery || !Array.isArray(items)) {
    return res.status(400).json({
      success: false,
      message: "Customer, delivery and cart information are required.",
    });
  }

  const fullName =
    typeof customer.fullName === "string" ? customer.fullName.trim() : "";

  const email =
    typeof customer.email === "string"
      ? customer.email.trim().toLowerCase()
      : "";

  const phone =
    typeof customer.phone === "string" ? customer.phone.trim() : "";

  const street =
    typeof delivery.street === "string" ? delivery.street.trim() : "";

  const city =
    typeof delivery.city === "string" ? delivery.city.trim() : "";

  const state =
    typeof delivery.state === "string" ? delivery.state.trim() : "";

  const instructions =
    typeof delivery.instructions === "string"
      ? delivery.instructions.trim()
      : "";

  if (
    !fullName ||
    fullName.length > 150 ||
    !email ||
    email.length > 255 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !phone ||
    phone.length > 30 ||
    !street ||
    !city ||
    !state ||
    street.length > 500 ||
    city.length > 100 ||
    state.length > 100 ||
    instructions.length > 1000
  ) {
    return res.status(400).json({
      success: false,
      message: "Please provide valid customer and delivery information.",
    });
  }

  if (items.length === 0 || items.length > 50) {
    return res.status(400).json({
      success: false,
      message: "Your cart must contain between 1 and 50 items.",
    });
  }

  const seenProductIds = new Set<number>();

const validatedItems: {
  productId: number;
  quantity: number;
}[] = [];

for (const item of items) {
  if (
    !item ||
    typeof item !== "object" ||
    !Number.isSafeInteger(item.productId) ||
    !Number.isSafeInteger(item.quantity) ||
    item.productId < 1 ||
    item.quantity < 1 ||
    item.quantity > 99
  ) {
    return res.status(400).json({
      success: false,
      message: "One or more cart items are invalid.",
    });
  }

  const productId = item.productId as number;
  const quantity = item.quantity as number;

  if (seenProductIds.has(productId)) {
    return res.status(400).json({
      success: false,
      message: "Duplicate products are not allowed.",
    });
  }

  seenProductIds.add(productId);

  validatedItems.push({
    productId,
    quantity,
  });
}

  // Bind this idempotency key to the exact normalized checkout details.
  const requestHash = createHash("sha256")
    .update(
      JSON.stringify({
        customer: { fullName, email, phone },
        delivery: { street, city, state, instructions },
        items: validatedItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      })
    )
    .digest("hex");

  const orderNumber = `EXE-${Date.now()}-${randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;

  let paymentReference = `EXE-PAY-${Date.now()}-${randomBytes(5)
    .toString("hex")
    .toUpperCase()}`;

  const deliveryAddress = `${street}, ${city}, ${state}`;
  const webOrigin = process.env.WEB_ORIGIN || "http://localhost:3000";
  const client = await pool.connect();

  let transactionStarted = false;
  let orderId: string | undefined;

  let totalAmount = 0;
  let amountInKobo = 0;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const customerId = await resolveGuestCustomer(
      client,
      fullName,
      email,
      phone
    );

    if (!customerId) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(409).json({
        success: false,
        message:
          "An account already exists with this email. Please sign in to place your order.",
      });
    }

    const productResult = await client.query<{
      id: string;
      name: string;
      price: string;
    }>(
      `SELECT id, name, price
       FROM products
       WHERE id = ANY($1::bigint[])
         AND is_active = TRUE
       ORDER BY id
       FOR UPDATE`,
      [validatedItems.map((item) => item.productId)]
    );

    if (productResult.rows.length !== validatedItems.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "One or more products are unavailable.",
      });
    }

    const productMap = new Map(
      productResult.rows.map((product) => [
        Number(product.id),
        product,
      ])
    );

    const pricedItems = validatedItems.map((item) => {
      const product = productMap.get(item.productId)!;
      const unitPrice = Number(product.price);

      return {
        productId: item.productId,
        productName: product.name,
        quantity: item.quantity,
        unitPrice,
        subtotal: unitPrice * item.quantity,
      };
    });

     totalAmount = pricedItems.reduce(
      (total, item) => total + item.subtotal,
      0
    );

     amountInKobo = Math.round(totalAmount * 100);

    if (!Number.isSafeInteger(amountInKobo)) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "Order amount is invalid.",
      });
    }

    // The unique partial index prevents duplicate orders,
    // including simultaneous requests with the same key.
    const orderResult = await client.query(
      `INSERT INTO orders (
        customer_id,
        order_number,
        total_amount,
        currency,
        status,
        delivery_address,
        delivery_instructions,
        idempotency_key,
        request_hash
      )
      VALUES ($1, $2, $3, 'NGN', 'pending', $4, $5, $6, $7)
      ON CONFLICT (idempotency_key)
      WHERE idempotency_key IS NOT NULL
      DO NOTHING
      RETURNING id`,
      [
        customerId,
        orderNumber,
        totalAmount,
        deliveryAddress,
        instructions || null,
        idempotencyKey,
        requestHash,
      ]
    );


    // Another request already created an order using this key.
    if (orderResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      const existingResult = await pool.query(
        `SELECT
          orders.id,
          orders.order_number,
          orders.total_amount,
          orders.currency,
          orders.status AS order_status,
          orders.request_hash,
          payments.reference,
          payments.status AS payment_status,
          payments.authorization_url
         FROM orders
         INNER JOIN LATERAL (
           SELECT reference, status, authorization_url
           FROM payments
           WHERE payments.order_id = orders.id
           ORDER BY payments.created_at DESC, payments.id DESC
           LIMIT 1
         ) AS payments ON TRUE
         WHERE orders.idempotency_key = $1
         LIMIT 1`,
        [idempotencyKey]
      );

      if (existingResult.rows.length === 0) {
        return res.status(409).json({
          success: false,
          message: "Your checkout is being processed. Please try again shortly.",
        });
      }

      const existing = existingResult.rows[0];

      if (existing.request_hash !== requestHash) {
        return res.status(409).json({
          success: false,
          message:
            "This checkout key has already been used with different order details. Refresh checkout and try again.",
        });
      }

      if (
        existing.order_status === "paid" ||
        existing.payment_status === "success"
      ) {
        return res.status(409).json({
          success: false,
          message: "This order has already been paid.",
        });
      }

      // Reuse an existing active payment session.
      if (
        existing.payment_status === "pending" ||
        existing.payment_status === "ongoing"
      ) {
        if (!existing.authorization_url) {
          return res.status(409).json({
            success: false,
            message:
              "Your payment session is still being prepared. Please try again shortly.",
          });
        }

        return res.status(200).json({
          success: true,
          message: "Existing checkout session retrieved.",
          order: {
            id: String(existing.id),
            orderNumber: existing.order_number,
            totalAmount: Number(existing.total_amount),
            currency: existing.currency,
            status: existing.order_status,
          },
          payment: {
            reference: existing.reference,
            authorizationUrl: existing.authorization_url,
          },
        });
      }

      if (
        existing.payment_status !== "failed" &&
        existing.payment_status !== "abandoned"
      ) {
        return res.status(409).json({
          success: false,
          message:
            "Payment status is uncertain. Please contact support before retrying.",
        });
      }

      // Verify the previous reference directly with Paystack.
      let verificationData: {
        status?: boolean;
        message?: string;
        data?: {
          status?: string;
          reference?: string;
          amount?: number;
          currency?: string;
        };
      };

      try {
        const verificationResponse = await fetch(
          `https://api.paystack.co/transaction/verify/${encodeURIComponent(
            existing.reference
          )}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${secretKey}`,
              "Content-Type": "application/json",
            },
            signal: AbortSignal.timeout(10000),
          }
        );

        verificationData = (await verificationResponse.json()) as typeof verificationData;

        if (!verificationResponse.ok || !verificationData.status) {
          return res.status(502).json({
            success: false,
            message: "Unable to verify the previous payment with Paystack.",
          });
        }
      } catch (error) {
        console.error("Previous payment verification failed:", error);

        return res.status(502).json({
          success: false,
          message:
            "We could not confirm the previous payment. Please try again later.",
        });
      }

      const previousTransaction = verificationData.data;

      if (
        !previousTransaction ||
        previousTransaction.reference !== existing.reference ||
        previousTransaction.amount !==
          Math.round(Number(existing.total_amount) * 100) ||
        previousTransaction.currency !== existing.currency
      ) {
        return res.status(502).json({
          success: false,
          message: "Previous payment details could not be verified.",
        });
      }

      if (
        previousTransaction.status !== "success" &&
        previousTransaction.status !== "failed" &&
        previousTransaction.status !== "abandoned"
      ) {
        return res.status(409).json({
          success: false,
          message:
            "The previous payment is not confirmed as failed. Please wait before retrying.",
        });
      }

      // Lock the previous payment and its order together.
      await client.query("BEGIN");
      transactionStarted = true;

      const lockedPayment = await client.query(
        `SELECT
          payments.id,
          payments.order_id,
          payments.status,
          orders.status AS order_status,
          orders.paid_payment_id
        FROM payments
        INNER JOIN orders ON orders.id = payments.order_id
        WHERE payments.reference = $1
        FOR UPDATE OF payments, orders`,
        [existing.reference]
      );

      if (lockedPayment.rows.length === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(409).json({
          success: false,
          message: "Previous payment or order record could not be found.",
        });
      }

      const lockedOrder = await client.query(
        `SELECT id, status
         FROM orders
         WHERE id = $1
         FOR UPDATE`,
        [lockedPayment.rows[0].order_id]
      );

      if (lockedOrder.rows.length === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(404).json({
          success: false,
          message: "Order record could not be found.",
        });
      }

     if (
          lockedPayment.rows[0].order_status === "paid" ||
          lockedPayment.rows[0].status === "success" ||
          previousTransaction.status === "success"
        ) {

          // Another payment attempt has already settled this order.
          if (
            lockedPayment.rows[0].paid_payment_id !== null &&
            Number(lockedPayment.rows[0].paid_payment_id) !==
              Number(lockedPayment.rows[0].id)
          ) {
            await client.query(
              `UPDATE payments
              SET status = 'success',
                  paid_at = COALESCE(paid_at, NOW())
              WHERE id = $1`,
              [lockedPayment.rows[0].id]
            );

            await client.query("COMMIT");
            transactionStarted = false;

            return res.status(200).json({
              success: true,
              message:
                "Payment succeeded, but this order was already settled by another payment attempt. This payment requires reconciliation.",
              paymentStatus: "duplicate_success",
            });
          }
        await consumeInventory(
          client,
          String(lockedPayment.rows[0].order_id),
          existing.reference
        );
        await client.query(
          `UPDATE payments
           SET status = 'success',
               paid_at = COALESCE(paid_at, NOW())
           WHERE reference = $1`,
          [existing.reference]
        );

        await client.query(
           `UPDATE orders
            SET status = CASE
                  WHEN status = 'pending' THEN 'paid'
                  ELSE status
                END,
                paid_payment_id = COALESCE(paid_payment_id, $2),
                updated_at = NOW()
            WHERE id = $1`,
            [
              lockedPayment.rows[0].order_id,
              lockedPayment.rows[0].id,
            ]
          );

        await client.query("COMMIT");
        transactionStarted = false;

        return res.status(200).json({
          success: true,
          message: "Payment verified. Your order is paid.",
          order: {
            id: String(existing.id),
            orderNumber: existing.order_number,
            totalAmount: Number(existing.total_amount),
            currency: existing.currency,
            status: "paid",
          },
        });
      }

      // A webhook or another verification may have changed the old status.
      if (
        lockedPayment.rows[0].status !== "failed" &&
        lockedPayment.rows[0].status !== "abandoned"
      ) {
        await client.query("COMMIT");
        transactionStarted = false;

        return res.status(409).json({
          success: false,
          message:
            "The previous payment status has changed. Please refresh checkout.",
        });
      }

      // Check the latest attempt while holding the order lock.
      const latestPaymentResult = await client.query(
        `SELECT reference, status, authorization_url
         FROM payments
         WHERE order_id = $1
         ORDER BY created_at DESC, id DESC
         LIMIT 1
         FOR UPDATE`,
        [existing.id]
      );

      const latestPayment = latestPaymentResult.rows[0];

      if (!latestPayment) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(409).json({
          success: false,
          message: "No payment attempt was found for this order.",
        });
      }

      // Another request may already have created a newer payment attempt.
      if (latestPayment.reference !== existing.reference) {
        await client.query("COMMIT");
        transactionStarted = false;

        if (latestPayment.status === "success") {
          return res.status(409).json({
            success: false,
            message: "This order has already been paid.",
          });
        }

        if (
          (latestPayment.status === "pending" ||
            latestPayment.status === "ongoing") &&
          latestPayment.authorization_url
        ) {
          return res.status(200).json({
            success: true,
            message: "Existing checkout session retrieved.",
            order: {
              id: String(existing.id),
              orderNumber: existing.order_number,
              totalAmount: Number(existing.total_amount),
              currency: existing.currency,
              status: existing.order_status,
            },
            payment: {
              reference: latestPayment.reference,
              authorizationUrl: latestPayment.authorization_url,
            },
          });
        }

        return res.status(409).json({
          success: false,
          message:
            "A newer payment attempt already exists. Please refresh checkout.",
        });
      }

      // Create a fresh payment attempt for the original order.
      paymentReference = `EXE-PAY-${Date.now()}-${randomBytes(5)
        .toString("hex")
        .toUpperCase()}`;

      orderId = String(existing.id);

      // Release any remaining reservation from the previous attempt.
await releaseInventory(client, orderId);

// Retrieve the original products and quantities.
const retryItemsResult = await client.query<{
  product_id: string;
  quantity: number;
}>(
  `SELECT product_id, quantity
   FROM order_items
   WHERE order_id = $1
   ORDER BY product_id`,
  [orderId]
);

if (retryItemsResult.rows.length === 0) {
        throw new Error("ORDER_ITEMS_NOT_FOUND");
      }

      const retryItems = retryItemsResult.rows.map((item) => {
        const productId = Number(item.product_id);

        if (!Number.isSafeInteger(productId) || productId < 1) {
          throw new Error("INVALID_ORDER_PRODUCT_ID");
        }

        return {
          productId,
          quantity: item.quantity,
        };
      });

      // Reserve the original quantities again.
      await reserveInventory(client, orderId, retryItems);

      await client.query(
          `UPDATE orders
          SET inventory_reserved = TRUE
          WHERE id = $1`,
          [orderId]
        );

      await client.query(
        `INSERT INTO payments (
          order_id,
          provider,
          reference,
          amount,
          currency,
          status
        )
        VALUES ($1, 'paystack', $2, $3, $4, 'pending')`,
        [
          orderId,
          paymentReference,
          existing.total_amount,
          existing.currency,
        ]
      );

      await client.query("COMMIT");
      transactionStarted = false;

      // Initialize the new Paystack payment session.
      let retryData: {
        status?: boolean;
        message?: string;
        data?: {
          authorization_url?: string;
          reference?: string;
        };
      };

      try {
        const retryResponse = await fetch(
          "https://api.paystack.co/transaction/initialize",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${secretKey}`,
              "Content-Type": "application/json",
            },
            signal: AbortSignal.timeout(10000),
            body: JSON.stringify({
              email,
              amount: Math.round(Number(existing.total_amount) * 100),
              currency: existing.currency,
              reference: paymentReference,
              callback_url: `${webOrigin}/checkout/verify`,
              metadata: {
                orderId,
                orderNumber: existing.order_number,
                customerName: fullName,
                phone,
              },
            }),
          }
        );

        retryData = (await retryResponse.json()) as typeof retryData;

        if (
          !retryResponse.ok ||
          !retryData.status ||
          retryData.data?.reference !== paymentReference ||
          !retryData.data?.authorization_url
        ) {
          console.error(
            "Paystack retry initialization failed:",
            retryData.message
          );


        const failureClient = await pool.connect();

          try {
            await failureClient.query("BEGIN");

            const failedPayment = await failureClient.query(
              `SELECT order_id, status
              FROM payments
              WHERE reference = $1
              FOR UPDATE`,
              [paymentReference]
            );

            if (failedPayment.rows.length > 0) {
              const failedOrderId = String(
                failedPayment.rows[0].order_id
              );

              await failureClient.query(
                `SELECT id
                FROM orders
                WHERE id = $1
                FOR UPDATE`,
                [failedOrderId]
              );

              const latestAttempt = await failureClient.query(
                `SELECT reference
                FROM payments
                WHERE order_id = $1
                ORDER BY created_at DESC, id DESC
                LIMIT 1`,
                [failedOrderId]
              );

              if (
                failedPayment.rows[0].status !== "success" &&
                latestAttempt.rows[0]?.reference === paymentReference
              ) {
                await failureClient.query(
                  `UPDATE payments
                  SET status = 'failed'
                  WHERE reference = $1
                    AND status <> 'success'`,
                  [paymentReference]
                );

                await releaseInventory(
                  failureClient,
                  failedOrderId
                );
              }
            }

            await failureClient.query("COMMIT");
          } catch (error) {
            await failureClient.query("ROLLBACK");
            throw error;
          } finally {
            failureClient.release();
          }

          return res.status(502).json({
            success: false,
            message: "Unable to initialize the new payment attempt.",
          });
        }
      } catch (error) {
        // Keep pending if the initialization outcome is uncertain.
        console.error("Paystack retry request failed:", error);

        return res.status(502).json({
          success: false,
          message:
            "We could not confirm the new payment session. Please contact support before retrying.",
        });
      }

      const retryAuthorizationUrl = retryData.data!.authorization_url!;

            const retryClient = await pool.connect();

      try {
        await retryClient.query("BEGIN");

        const paymentResult = await retryClient.query(
          `SELECT status
           FROM payments
           WHERE reference = $1
           FOR UPDATE`,
          [paymentReference]
        );

        if (
          paymentResult.rows.length === 0 ||
          paymentResult.rows[0].status !== "pending"
        ) {
          await retryClient.query("ROLLBACK");

          return res.status(409).json({
            success: false,
            message:
              "Payment status changed while preparing checkout. Please refresh your order.",
          });
        }

        const updateResult = await retryClient.query(
          `UPDATE payments
           SET authorization_url = $1
           WHERE reference = $2
             AND status = 'pending'`,
          [retryAuthorizationUrl, paymentReference]
        );

        if (updateResult.rowCount !== 1) {
          throw new Error("RETRY_AUTHORIZATION_URL_UPDATE_FAILED");
        }

        await retryClient.query("COMMIT");
      } catch (error) {
        await retryClient.query("ROLLBACK");
        throw error;
      } finally {
        retryClient.release();
      }

      return res.status(201).json({
        success: true,
        message: "New payment attempt created. Continue to Paystack.",
        order: {
          id: orderId,
          orderNumber: existing.order_number,
          totalAmount: Number(existing.total_amount),
          currency: existing.currency,
          status: "pending",
        },
        payment: {
          reference: paymentReference,
          authorizationUrl: retryAuthorizationUrl,
        },
      });
    }


    orderId = String(orderResult.rows[0].id);


    for (const item of pricedItems) {
      await client.query(
        `INSERT INTO order_items (
          order_id,
          product_id,
          product_name,
          quantity,
          unit_price,
          subtotal
        )
        VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          orderId,
          String(item.productId),
          item.productName,
          item.quantity,
          item.unitPrice,
          item.subtotal,
        ]
      );
    }

    await reserveInventory(
      client,
      orderId,
      pricedItems.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      }))
    );

    await client.query(
      `UPDATE orders
      SET inventory_reserved = TRUE
      WHERE id = $1`,
      [orderId]
    );

    await client.query(
      `INSERT INTO payments (
        order_id,
        provider,
        reference,
        amount,
        currency,
        status
      )
      VALUES ($1, 'paystack', $2, $3, 'NGN', 'pending')`,
      [orderId, paymentReference, totalAmount]
    );

    await client.query("COMMIT");
    transactionStarted = false;
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
      transactionStarted = false;
    }

        if (error instanceof Error && error.message.startsWith("INSUFFICIENT_STOCK:")) {
      const [, productName, availableStock] = error.message.split(":");

      return res.status(409).json({
        success: false,
        message: `Insufficient stock for ${productName}. Available quantity: ${availableStock}.`,
      });
    }

    if (error instanceof Error && error.message.startsWith("PRODUCT_UNAVAILABLE:")) {
      return res.status(400).json({
        success: false,
        message: "One or more products are unavailable.",
      });
    }

    console.error("Order creation failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create your order. Please try again.",
    });
  } finally {
    client.release();
  }

  let paystackData: {
    status?: boolean;
    message?: string;
    data?: {
      authorization_url?: string;
      reference?: string;
    };
  };

  try {
    const paystackResponse = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          email,
          amount: amountInKobo,
          currency: "NGN",
          reference: paymentReference,
          callback_url: `${webOrigin}/checkout/verify`,
          metadata: {
            orderId,
            orderNumber,
            customerName: fullName,
            phone,
          },
        }),
      }
    );

    paystackData = (await paystackResponse.json()) as typeof paystackData;

    if (
      !paystackResponse.ok ||
      !paystackData.status ||
      paystackData.data?.reference !== paymentReference ||
      !paystackData.data?.authorization_url
    ) {
      console.error(
        "Paystack initialization failed:",
        paystackData.message
      );


     const initialFailureClient = await pool.connect();

      try {
        await initialFailureClient.query("BEGIN");

        const failedPayment = await initialFailureClient.query(
          `SELECT order_id, status
          FROM payments
          WHERE reference = $1
          FOR UPDATE`,
          [paymentReference]
        );

        if (failedPayment.rows.length > 0) {
          const failedOrderId = String(
            failedPayment.rows[0].order_id
          );

          await initialFailureClient.query(
            `SELECT id
            FROM orders
            WHERE id = $1
            FOR UPDATE`,
            [failedOrderId]
          );

          const latestAttempt = await initialFailureClient.query(
            `SELECT reference
            FROM payments
            WHERE order_id = $1
            ORDER BY created_at DESC, id DESC
            LIMIT 1`,
            [failedOrderId]
          );

          if (
            failedPayment.rows[0].status !== "success" &&
            latestAttempt.rows[0]?.reference === paymentReference
          ) {
            await initialFailureClient.query(
              `UPDATE payments
              SET status = 'failed'
              WHERE reference = $1
                AND status <> 'success'`,
              [paymentReference]
            );

            await releaseInventory(
              initialFailureClient,
              failedOrderId
            );
          }
        }

        await initialFailureClient.query("COMMIT");
      } catch (error) {
        await initialFailureClient.query("ROLLBACK");
        throw error;
      } finally {
        initialFailureClient.release();
      }

      return res.status(502).json({
        success: false,
        message: "Unable to initialize payment. Please try again.",
      });
    }
  } catch (error) {
    // Keep the payment pending because a network timeout can leave
    // the provider's initialization result uncertain.
    console.error("Paystack request failed:", error);

    return res.status(502).json({
      success: false,
      message:
        "We could not confirm the payment session. Please contact support before starting another payment attempt.",
    });
  }

  const authorizationUrl = paystackData.data!.authorization_url!;

  try {
    await pool.query(
      `UPDATE payments
       SET authorization_url = $1
       WHERE reference = $2
         AND status = 'pending'`,
      [authorizationUrl, paymentReference]
    );
  } catch (error) {
    console.error("Unable to save Paystack authorization URL:", error);

    return res.status(500).json({
      success: false,
      message:
        "Your payment session was created, but we could not save it. Please contact support before retrying.",
    });
  }

  return res.status(201).json({
    success: true,
    message: "Order created. Continue to Paystack to complete payment.",
    order: {
      id: orderId,
      orderNumber,
      totalAmount,
      currency: "NGN",
      status: "pending",
    },
    payment: {
      reference: paymentReference,
      authorizationUrl,
    },
  });
});

export default router;
