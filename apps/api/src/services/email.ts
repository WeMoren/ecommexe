import { Resend } from "resend";

interface CustomerVerificationEmail {
  to: string;
  fullName: string;
  verificationUrl: string;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}

export async function sendCustomerVerificationEmail({
  to,
  fullName,
  verificationUrl,
}: CustomerVerificationEmail): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.error("Resend API key is not configured.");
    return false;
  }

  try {
    const resend = new Resend(apiKey);

    const { error } = await resend.emails.send({
      from:
        process.env.RESEND_FROM_EMAIL ||
        "EcommExe <onboarding@resend.dev>",
      to,
      subject: "Verify your EcommExe account",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #24212e;">
          <h2>Welcome to EcommExe, ${escapeHtml(fullName)}!</h2>
          <p>Thank you for creating an account.</p>
          <p>Please verify your email address using the link below:</p>
          <p>
            <a href="${escapeHtml(verificationUrl)}"
               style="display: inline-block; padding: 12px 24px; background: #7765a8; color: white; text-decoration: none; border-radius: 6px;">
              Verify email address
            </a>
          </p>
          <p>This link expires in 24 hours.</p>
          <p>If you did not create this account, you can ignore this email.</p>
        </div>
      `,
      text: `
Welcome to EcommExe, ${fullName}!

Please verify your email address using this link:

${verificationUrl}

This link expires in 24 hours.
      `,
    });

    if (error) {
      console.error("Customer verification email failed:", error.message);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Customer verification email failed:", error);
    return false;
  }
}