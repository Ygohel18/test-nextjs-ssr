# Next.js Shared cPanel Hosting Compatibility Test

A minimal, production-ready Next.js application designed specifically for **shared cPanel hosting** using the **cPanel Node.js Application Manager (Phusion Passenger)**.

This project is a real hosting capability test to verify two critical hosting characteristics without simulated, fake, or mock responses:

1. **Test 1 (Outbound Connectivity & SSL):** Can this shared cPanel Node.js environment make outbound HTTPS requests to Google Gemini API?
2. **Test 2 (Request Persistence & Timeout):** Can this shared cPanel Passenger environment keep a Next.js HTTP request alive for a full 60 seconds?

---

## Capabilities Tested

### 1. Real Google Gemini API Test (`/api/gemini`)
* Makes a real, server-side HTTPS request to Google's Generative Language API (`generativelanguage.googleapis.com`).
* Uses `GEMINI_API_KEY` defined solely on the server environment. The key is never leaked to browser JavaScript or client responses.
* Sends the test prompt: `Reply with exactly: GEMINI_CONNECTION_OK`
* Measures the actual roundtrip duration on the server.
* Handles invalid keys, rate limits, outbound firewall blocks, and network timeouts with real error statuses.

### 2. Real 60-Second Request Test (`/api/long-test`)
* Holds an asynchronous, non-blocking HTTP connection on the server for 60 seconds using Node's asynchronous event loop.
* Records real server timestamps (`startedAt`, `completedAt`) and real elapsed milliseconds (`elapsedMs`).
* If the hosting provider's Passenger/proxy layer times out prematurely (e.g. at 30 seconds), the test will capture and surface the actual dropped connection or `504 Gateway Timeout` error, revealing the hosting limitation.

---

## Environment Configuration

Copy `.env.example` if developing locally:

```bash
cp .env.example .env.local
```

```env
GEMINI_API_KEY=your_actual_gemini_api_key_here
```

> **Security Note:** Never commit `.env` or `.env.local` to Git. On shared cPanel hosting, define `GEMINI_API_KEY` inside the **cPanel Node.js Application Manager** environment variables panel.

---

## cPanel Deployment Guide

Deploy this application using the standard **cPanel Node.js Application Manager**:

### Step 1: Open cPanel
Log in to your shared hosting cPanel dashboard.

### Step 2: Open Node.js Application Manager
Locate and open **Setup Node.js App** (or **Node.js Selector**).

### Step 3: Select Node.js Version
Choose the **latest Node.js version available** in your cPanel selector that meets Next.js requirements (e.g., Node 20.x, 22.x, or newer).

### Step 4: Create the Node.js Application
Click **Create Application**.

### Step 5: Configure Application Root and Startup File
* **Application mode:** `Production`
* **Application root:** Enter the directory where the project files will reside (e.g. `nextjs-gemini-test` or `public_html`).
* **Application URL:** Select your domain or subdomain.
* **Application startup file:** Enter `server.js` or `app.js` (both [server.js](file:///d:/Code/staging/nextjs-ssr-gemini/server.js) and [app.js](file:///d:/Code/staging/nextjs-ssr-gemini/app.js) are included in the repository; `app.js` aliases `server.js` so either choice works seamlessly).

Click **Create**.

### Step 6: Build Locally and Upload Files
On shared cPanel hosting, accounts are subject to strict CloudLinux memory limits (often 512 MB – 1 GB), which can trigger `Out of Memory` errors if attempting to compile TypeScript/WASM directly on the shared server.

**Recommended Shared Hosting Workflow:**
1. Run the production build locally on your computer:
   ```bash
   npm run build
   ```
2. Upload the project files to your cPanel application root, including the compiled `.next` folder:
   - Include: `.next`, `public`, `src`, `server.js`, `app.js`, `package.json`, `package-lock.json`, `next.config.js`
   - Exclude: `node_modules`, `.env.local`

### Step 7: Install Production Dependencies on cPanel
In the cPanel Node.js Application interface:
* Click **Run NPM Install** (or in cPanel terminal: `npm install --omit=dev`).
* Because the pre-built `.next` folder is already uploaded, cPanel Passenger runs the pre-compiled JavaScript immediately without needing to compile on the server.

### Step 8: (Alternative) Server-Side Build
If your hosting plan provides 2 GB+ of physical and virtual RAM and a modern Linux kernel (`GLIBC 2.27+`), you can run `npm run build` directly inside the cPanel terminal. Otherwise, use Step 6.

### Step 9: Configure Environment Variable
In the cPanel Node.js application management screen:
* Scroll to **Environment variables**.
* Click **Add Variable**.
  * **Name:** `GEMINI_API_KEY`
  * **Value:** *(paste your Google Gemini API key)*
* Click **Save**.

### Step 10: Restart Application
Click **Restart** in the cPanel Node.js Application interface (or touch `tmp/restart.txt`) to reload Phusion Passenger and apply the build and environment variables.

### Step 11: Open the Test Page
Navigate in your browser to:
```text
https://yourdomain.com/test
```

---

## Running the Tests

1. **Test Gemini API:**
   * Click **Test Gemini API**.
   * Observe HTTP status (e.g. `200 OK`), server roundtrip time, and the response text `GEMINI_CONNECTION_OK`.
   * **Result:** Confirms outbound HTTPS connectivity to Google AI endpoints from your shared host.

2. **Start 60 Second Test:**
   * Click **Start 60 Second Test**.
   * A live browser timer will track the elapsed time while the server holds the request.
   * If the request completes after ~60s:
     * Status shows `200 OK`, `elapsedMs: ~60000`, along with ISO timestamps.
   * If your host enforces a 30s or 45s proxy/gateway timeout:
     * The browser will display the exact point the connection terminated along with the HTTP gateway error.
   * **Result:** Demonstrates the actual request timeout enforced by the hosting provider's Passenger/Apache proxy layer.

---

## Local Verification Commands

To verify production readiness locally prior to uploading to cPanel:

```bash
# 1. Install dependencies
npm install

# 2. Build production assets
npm run build

# 3. Start production server
npm start
```
