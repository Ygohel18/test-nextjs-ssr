"use client";

import { useState, useRef, useEffect } from "react";

interface GeminiResult {
  httpStatus: number;
  success: boolean;
  response?: string;
  elapsedMs?: number;
  error?: string;
  model?: string;
}

interface LongTestResult {
  httpStatus: number;
  success: boolean;
  message?: string;
  requestedSeconds?: number;
  elapsedMs?: number;
  startedAt?: string;
  completedAt?: string;
  error?: string;
  browserElapsedMs?: number;
}

export default function TestPage() {
  // Gemini Test State
  const [isGeminiLoading, setIsGeminiLoading] = useState(false);
  const [geminiResult, setGeminiResult] = useState<GeminiResult | null>(null);

  // Long Test State
  const [isLongLoading, setIsLongLoading] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [longResult, setLongResult] = useState<LongTestResult | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const clientStartTimeRef = useRef<number>(0);

  // Clean up interval on unmount
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, []);

  // Format seconds into MM:SS format (e.g., 00:01, 01:00)
  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  // Run Real Gemini API Test
  const handleTestGemini = async () => {
    setIsGeminiLoading(true);
    setGeminiResult(null);

    try {
      const res = await fetch("/api/gemini", {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      });

      let data: Record<string, unknown> = {};
      try {
        data = await res.json();
      } catch (jsonErr) {
        setGeminiResult({
          httpStatus: res.status,
          success: false,
          error: `Non-JSON response received from server (${res.status} ${res.statusText}): ${String(jsonErr)}`,
        });
        setIsGeminiLoading(false);
        return;
      }

      setGeminiResult({
        httpStatus: res.status,
        success: Boolean(data.success),
        response: typeof data.response === "string" ? data.response : undefined,
        elapsedMs: typeof data.elapsedMs === "number" ? data.elapsedMs : undefined,
        error: typeof data.error === "string" ? data.error : undefined,
        model: typeof data.model === "string" ? data.model : undefined,
      });
    } catch (err: unknown) {
      const errorObj = err as Error;
      setGeminiResult({
        httpStatus: 0,
        success: false,
        error: `Network error reaching Next.js server: ${errorObj?.message || "Request failed"}`,
      });
    } finally {
      setIsGeminiLoading(false);
    }
  };

  // Run Real 60-Second Request Test
  const handleStartLongTest = async () => {
    setIsLongLoading(true);
    setLongResult(null);
    setElapsedSeconds(0);

    clientStartTimeRef.current = Date.now();

    // Start browser visual timer ticking every second
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }
    timerIntervalRef.current = setInterval(() => {
      const secondsPassed = Math.floor((Date.now() - clientStartTimeRef.current) / 1000);
      setElapsedSeconds(secondsPassed);
    }, 1000);

    try {
      const res = await fetch("/api/long-test", {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      });

      const browserElapsed = Date.now() - clientStartTimeRef.current;
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }

      let data: Record<string, unknown> = {};
      try {
        data = await res.json();
      } catch (parseErr) {
        // If Passenger or Apache cut the connection with a 504 / 502 / HTML error page
        setLongResult({
          httpStatus: res.status,
          success: false,
          error: `Hosting environment returned non-JSON HTTP ${res.status} (${res.statusText}) after ${Math.round(browserElapsed / 1000)}s: ${String(parseErr)}`,
          browserElapsedMs: browserElapsed,
        });
        setIsLongLoading(false);
        return;
      }

      setLongResult({
        httpStatus: res.status,
        success: Boolean(data.success) && res.ok,
        message: typeof data.message === "string" ? data.message : undefined,
        requestedSeconds: typeof data.requestedSeconds === "number" ? data.requestedSeconds : 60,
        elapsedMs: typeof data.elapsedMs === "number" ? data.elapsedMs : undefined,
        startedAt: typeof data.startedAt === "string" ? data.startedAt : undefined,
        completedAt: typeof data.completedAt === "string" ? data.completedAt : undefined,
        error: typeof data.error === "string" ? data.error : undefined,
        browserElapsedMs: browserElapsed,
      });
    } catch (err: unknown) {
      const browserElapsed = Date.now() - clientStartTimeRef.current;
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      const errorObj = err as Error;
      setLongResult({
        httpStatus: 0,
        success: false,
        error: `Request terminated prematurely after ${Math.round(browserElapsed / 1000)} seconds. Passenger or hosting gateway likely closed the connection: ${errorObj?.message || "Connection dropped"}`,
        browserElapsedMs: browserElapsed,
      });
    } finally {
      setIsLongLoading(false);
    }
  };

  return (
    <div className="container">
      {/* Header */}
      <header className="header-section">
        <span className="badge-tag">cPanel Shared Hosting Compatibility Suite</span>
        <h1 className="main-title">Hosting Environment Verifier</h1>
        <p className="subtitle">
          Execute real server-side requests through cPanel Passenger to verify outbound Gemini API connectivity and 60-second request persistence.
        </p>
      </header>

      {/* Test Panels */}
      <main className="grid-tests">
        {/* Test 1: Gemini API */}
        <section className="card" id="test-gemini-card">
          <div className="card-header">
            <span className="test-number">TEST 01</span>
            <span style={{ fontSize: "0.8rem", color: "var(--text-subtle)", fontFamily: "var(--mono-font)" }}>
              /api/gemini
            </span>
          </div>

          <h2 className="card-title">Google Gemini API Test</h2>
          <p className="card-desc">
            Sends a real server-side HTTPS request to the Google Gemini API with the test prompt:
            <code style={{ display: "block", marginTop: "0.4rem", color: "#93c5fd", background: "rgba(0,0,0,0.3)", padding: "0.25rem 0.5rem", borderRadius: "4px" }}>
              Reply with exactly: GEMINI_CONNECTION_OK
            </code>
          </p>

          <button
            id="btn-test-gemini"
            type="button"
            className="btn-primary"
            onClick={handleTestGemini}
            disabled={isGeminiLoading}
          >
            {isGeminiLoading ? (
              <>
                <span className="spinner" />
                <span>Contacting Gemini API...</span>
              </>
            ) : (
              <span>Test Gemini API</span>
            )}
          </button>

          {/* Gemini Result Display */}
          {geminiResult && (
            <div
              id="gemini-result-section"
              className={`result-box ${geminiResult.success ? "success" : "failure"}`}
            >
              <div className="result-header">
                <span className="metric-label" style={{ fontWeight: 600 }}>Gemini API Result</span>
                <span
                  id="gemini-status-badge"
                  className={`status-badge ${geminiResult.success ? "success" : "failure"}`}
                >
                  {geminiResult.success ? "SUCCESS (PASSED)" : "FAILURE"}
                </span>
              </div>

              <div className="metric-row">
                <span className="metric-label">HTTP Status:</span>
                <span className="metric-val" id="gemini-http-status">
                  {geminiResult.httpStatus || "Network Failure"}
                </span>
              </div>

              {geminiResult.elapsedMs !== undefined && (
                <div className="metric-row">
                  <span className="metric-label">Server Request Duration:</span>
                  <span className="metric-val" id="gemini-server-duration">
                    {geminiResult.elapsedMs} ms ({ (geminiResult.elapsedMs / 1000).toFixed(2) }s)
                  </span>
                </div>
              )}

              {geminiResult.model && (
                <div className="metric-row">
                  <span className="metric-label">Model Used:</span>
                  <span className="metric-val" id="gemini-model-used">
                    {geminiResult.model}
                  </span>
                </div>
              )}

              {geminiResult.response && (
                <div style={{ marginTop: "0.5rem" }}>
                  <span className="metric-label">Actual Gemini Response:</span>
                  <div className="response-display" id="gemini-actual-response">
                    {geminiResult.response}
                  </div>
                </div>
              )}

              {geminiResult.error && (
                <div style={{ marginTop: "0.5rem" }}>
                  <span className="metric-label" style={{ color: "#fca5a5" }}>Error Details:</span>
                  <div className="error-text" id="gemini-error-message">
                    {geminiResult.error}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Test 2: 60-Second Request */}
        <section className="card" id="test-long-card">
          <div className="card-header">
            <span className="test-number">TEST 02</span>
            <span style={{ fontSize: "0.8rem", color: "var(--text-subtle)", fontFamily: "var(--mono-font)" }}>
              /api/long-test
            </span>
          </div>

          <h2 className="card-title">60-Second Request Test</h2>
          <p className="card-desc">
            Initiates an asynchronous server-side hold for 60 seconds to verify whether cPanel Passenger or proxy layers allow long-running HTTP connections.
          </p>

          <button
            id="btn-start-long-test"
            type="button"
            className="btn-primary"
            onClick={handleStartLongTest}
            disabled={isLongLoading}
          >
            {isLongLoading ? (
              <>
                <span className="spinner" />
                <span>Test in Progress...</span>
              </>
            ) : (
              <span>Start 60 Second Test</span>
            )}
          </button>

          {/* Browser Live Timer */}
          {isLongLoading && (
            <div className="timer-box" id="long-test-timer">
              <div className="timer-label">Running...</div>
              <div className="timer-value">{formatTime(elapsedSeconds)}</div>
              <div className="timer-subtext">Waiting for server response (target: 60s)</div>
            </div>
          )}

          {/* 60-Second Result Display */}
          {longResult && (
            <div
              id="long-test-result-section"
              className={`result-box ${longResult.success ? "success" : "failure"}`}
            >
              <div className="result-header">
                <span className="metric-label" style={{ fontWeight: 600 }}>Connection Result</span>
                <span
                  id="long-status-badge"
                  className={`status-badge ${longResult.success ? "success" : "failure"}`}
                >
                  {longResult.success ? "SUCCESS (60s PASSED)" : "TERMINATED / FAILED"}
                </span>
              </div>

              <div className="metric-row">
                <span className="metric-label">HTTP Status:</span>
                <span className="metric-val" id="long-http-status">
                  {longResult.httpStatus || "Connection Dropped"}
                </span>
              </div>

              {longResult.elapsedMs !== undefined && (
                <div className="metric-row">
                  <span className="metric-label">Server-Reported Duration:</span>
                  <span className="metric-val" id="long-server-duration">
                    {longResult.elapsedMs} ms ({ (longResult.elapsedMs / 1000).toFixed(2) }s)
                  </span>
                </div>
              )}

              {longResult.browserElapsedMs !== undefined && (
                <div className="metric-row">
                  <span className="metric-label">Browser-Measured Duration:</span>
                  <span className="metric-val" id="long-browser-duration">
                    {longResult.browserElapsedMs} ms ({ (longResult.browserElapsedMs / 1000).toFixed(2) }s)
                  </span>
                </div>
              )}

              {longResult.startedAt && (
                <div className="metric-row">
                  <span className="metric-label">Start Time:</span>
                  <span className="metric-val" id="long-start-time" style={{ fontSize: "0.78rem" }}>
                    {longResult.startedAt}
                  </span>
                </div>
              )}

              {longResult.completedAt && (
                <div className="metric-row">
                  <span className="metric-label">Completion Time:</span>
                  <span className="metric-val" id="long-completion-time" style={{ fontSize: "0.78rem" }}>
                    {longResult.completedAt}
                  </span>
                </div>
              )}

              {longResult.message && (
                <div className="metric-row">
                  <span className="metric-label">Message:</span>
                  <span className="metric-val">{longResult.message}</span>
                </div>
              )}

              {longResult.error && (
                <div style={{ marginTop: "0.5rem" }}>
                  <span className="metric-label" style={{ color: "#fca5a5" }}>Observation / Error:</span>
                  <div className="error-text" id="long-error-message">
                    {longResult.error}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Shared Hosting Notes */}
      <footer className="footer-info">
        <p>Production Next.js running under Phusion Passenger on shared cPanel hosting. No simulated or mock data.</p>
      </footer>
    </div>
  );
}
