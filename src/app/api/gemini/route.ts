import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Helper to strip the API key from any error messages or text
 * to guarantee it is never leaked to the client or logs.
 */
function sanitizeErrorMessage(message: string, apiKey?: string): string {
  if (!apiKey || !message) return message || "Unknown error";
  return message.split(apiKey).join("[REDACTED_API_KEY]");
}

export async function GET() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const startTime = Date.now();

  // 1. Missing API Key check
  if (!apiKey) {
    return NextResponse.json(
      {
        success: false,
        provider: "Google Gemini",
        error:
          "GEMINI_API_KEY is missing. Please configure GEMINI_API_KEY in your cPanel Node.js Application Manager environment variables.",
        elapsedMs: 0,
      },
      { status: 500 }
    );
  }

  // Determine model: support environment variable with safe defaults (gemini-3.8-flash)
  const preferredModel = process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";
  const fallbackModel = "gemini-2.5-flash";

  async function executeGeminiRequest(modelName: string) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`;

    // 30-second outbound timeout to handle shared hosting firewall/network hangs
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey!,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: "Reply with exactly: GEMINI_CONNECTION_OK",
                },
              ],
            },
          ],
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      return response;
    } catch (err) {
      clearTimeout(timeoutId);
      throw err;
    }
  }

  try {
    let activeModel = preferredModel;
    let geminiRes = await executeGeminiRequest(activeModel);

    // If preferred model returns 404 (e.g. model not available on this API version or region),
    // attempt fallback once to gemini-1.5-flash if preferred was different
    if (geminiRes.status === 404 && preferredModel !== fallbackModel) {
      try {
        const fallbackRes = await executeGeminiRequest(fallbackModel);
        if (fallbackRes.ok) {
          geminiRes = fallbackRes;
          activeModel = fallbackModel;
        }
      } catch {
        // If fallback fails, retain original response
      }
    }

    const elapsedMs = Date.now() - startTime;

    // Handle Gemini HTTP Errors (400 Invalid Key, 403 Forbidden, 429 Quota, 500 etc.)
    if (!geminiRes.ok) {
      let errorMessage = `Gemini API returned HTTP ${geminiRes.status} (${geminiRes.statusText})`;
      try {
        const errJson = await geminiRes.json();
        if (errJson?.error?.message) {
          errorMessage = sanitizeErrorMessage(errJson.error.message, apiKey);
        }
      } catch {
        try {
          const errText = await geminiRes.text();
          if (errText) {
            errorMessage = sanitizeErrorMessage(errText.slice(0, 300), apiKey);
          }
        } catch {
          // ignore parsing error
        }
      }

      return NextResponse.json(
        {
          success: false,
          provider: "Google Gemini",
          statusCode: geminiRes.status,
          error: errorMessage,
          model: activeModel,
          elapsedMs,
        },
        { status: geminiRes.status >= 400 && geminiRes.status < 600 ? geminiRes.status : 502 }
      );
    }

    // Parse Successful Response
    let data;
    try {
      data = await geminiRes.json();
    } catch (parseErr) {
      return NextResponse.json(
        {
          success: false,
          provider: "Google Gemini",
          error: "Failed to parse JSON response from Gemini API: " + String(parseErr),
          elapsedMs,
        },
        { status: 502 }
      );
    }

    const candidateText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (typeof candidateText !== "string") {
      return NextResponse.json(
        {
          success: false,
          provider: "Google Gemini",
          error: "Unexpected response format from Gemini API: missing text in candidate response",
          elapsedMs,
        },
        { status: 502 }
      );
    }

    // Return the actual response text as specified
    return NextResponse.json({
      success: true,
      provider: "Google Gemini",
      response: candidateText.trim(),
      elapsedMs,
      model: activeModel,
    });
  } catch (error: unknown) {
    const elapsedMs = Date.now() - startTime;
    const err = error as { name?: string; message?: string; code?: string };

    if (err?.name === "AbortError") {
      return NextResponse.json(
        {
          success: false,
          provider: "Google Gemini",
          error: "Outbound request to Gemini API timed out after 30 seconds. Hosting provider may be throttling or hanging outbound HTTPS.",
          elapsedMs,
        },
        { status: 504 }
      );
    }

    const safeMessage = sanitizeErrorMessage(err?.message || "Unknown network error", apiKey);
    return NextResponse.json(
      {
        success: false,
        provider: "Google Gemini",
        error: `Network error connecting to Gemini API: ${safeMessage}. Shared hosting firewall may block outbound port 443 connections.`,
        elapsedMs,
      },
      { status: 502 }
    );
  }
}
