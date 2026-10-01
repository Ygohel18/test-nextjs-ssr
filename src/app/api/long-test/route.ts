import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // Allow long-running response up to 5 minutes if runtime enforces route limits

export async function GET(request: NextRequest) {
  // Support optional ?seconds= query parameter, defaulting strictly to 60
  const searchParams = request.nextUrl.searchParams;
  const rawSeconds = searchParams.get("seconds");
  const parsedSeconds = rawSeconds ? parseInt(rawSeconds, 10) : 60;
  const requestedSeconds =
    Number.isFinite(parsedSeconds) && parsedSeconds > 0 && parsedSeconds <= 300
      ? parsedSeconds
      : 60;

  const startedAtDate = new Date();
  const startedAt = startedAtDate.toISOString();
  const startMs = Date.now();

  // Asynchronous non-blocking server timer
  await new Promise((resolve) => setTimeout(resolve, requestedSeconds * 1000));

  const completedAtDate = new Date();
  const completedAt = completedAtDate.toISOString();
  const elapsedMs = Date.now() - startMs;

  return NextResponse.json({
    success: true,
    message: `${requestedSeconds} second request completed`,
    requestedSeconds,
    elapsedMs,
    startedAt,
    completedAt,
  });
}
