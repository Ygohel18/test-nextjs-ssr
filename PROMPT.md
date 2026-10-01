Build a **minimal production-ready Next.js application specifically for shared cPanel hosting**.

The purpose of this project is to verify two capabilities of the hosting provider:

1. Whether a Next.js server application can make a **real Google Gemini API request**
2. Whether the hosting environment allows a **server-side HTTP request to remain active for a full 60 seconds**

This is a real hosting compatibility test. **Do not use mock data, fake responses, simulated APIs, or development-only implementations.**

## Hosting Environment

The target environment is:

* Shared cPanel hosting
* cPanel Node.js Application / Passenger
* Node.js version should use the **latest Node.js version actually available in the hosting provider's cPanel Node.js selector**
* Do not assume or hardcode Node.js 20, 22, or any specific version
* Do not require VPS/root access
* Do not require PM2
* Do not require Docker
* Do not require Supervisor
* Do not require Redis
* Do not require a database
* Do not require cron
* Do not require a custom Node.js process manager
* Do not require SSH-only configuration

The application must be deployable using the normal **cPanel Node.js Application Manager / Passenger workflow**.

---

# 1. Real Gemini API Test

Create:

`/api/gemini`

This must make a **real server-side HTTPS request to the Google Gemini API**.

Use:

```env
GEMINI_API_KEY=
```

The API key must only exist on the server.

Never expose the key to browser JavaScript.

Send a minimal real request to Gemini using an available current Gemini API model.

The test prompt should be simple, for example:

```text
Reply with exactly: GEMINI_CONNECTION_OK
```

Return the actual Gemini response.

Example successful response:

```json
{
  "success": true,
  "provider": "Google Gemini",
  "response": "GEMINI_CONNECTION_OK",
  "elapsedMs": 1234
}
```

Measure the actual Gemini request duration on the server.

If the Gemini request fails, return the actual failure status and a safe error message.

Do not fake success.

Handle:

* Missing API key
* Invalid API key
* Gemini API HTTP errors
* Network errors
* Timeout errors
* Unexpected API responses

Never expose the API key.

---

# 2. Real 60-Second Request Test

Create:

`/api/long-test`

This endpoint must keep the HTTP request alive for approximately **60 seconds** using a normal asynchronous server-side timer.

Do not use a CPU-blocking loop.

Do not fake the elapsed time.

The server must:

1. Record the start time.
2. Wait approximately 60 seconds asynchronously.
3. Record the completion time.
4. Return the real elapsed duration.

Example successful response:

```json
{
  "success": true,
  "message": "60 second request completed",
  "requestedSeconds": 60,
  "elapsedMs": 60018,
  "startedAt": "2026-10-01T10:00:00.000Z",
  "completedAt": "2026-10-01T10:01:00.018Z"
}
```

The purpose of this test is to discover the **actual Passenger/shared-hosting request timeout**.

If the hosting environment terminates the request before 60 seconds, the application must not hide this.

The test should allow the hosting environment to demonstrate its real limitation.

---

# 3. Test Page

Create:

`/test`

Keep this page extremely simple.

Include two test sections.

### Gemini API

Button:

**Test Gemini API**

It calls:

```text
/api/gemini
```

Display:

* HTTP status
* Success/failure
* Actual Gemini response
* Server request duration
* Error message if applicable

### 60-Second Request

Button:

**Start 60 Second Test**

It calls:

```text
/api/long-test
```

Display a browser-side elapsed timer while waiting:

```text
Running...

00:01
00:02
00:03
...
00:59
01:00
```

When the request finishes, display:

* HTTP status
* Success/failure
* Server-reported duration
* Start time
* Completion time

The browser timer is only for visual feedback.

The actual 60-second wait must happen on the **server**.

---

# 4. Next.js Requirements

Use the current stable Next.js version available when the project is created.

Do not intentionally pin the application to an old Node.js version.

Use:

* Next.js
* TypeScript
* App Router
* Route Handlers
* Server-side execution
* Production build

The application must be able to run through cPanel Passenger.

The project should work with the Node.js version selected by the hosting provider in cPanel, provided that version satisfies the current Next.js requirements.

Do not add unnecessary dependencies.

---

# 5. Production Build

The application must be tested using the production workflow:

```bash
npm install
npm run build
npm start
```

Do not use:

```text
next dev
```

for the actual hosting test.

The `package.json` should provide normal scripts such as:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start"
  }
}
```

---

# 6. Environment Configuration

Include:

`.env.example`

```env
GEMINI_API_KEY=
```

Do not include a real API key.

The README must explain that the actual API key should be added through the **cPanel Node.js application's environment-variable configuration**, not committed into the project.

---

# 7. Shared Hosting Compatibility

Do not assume access to:

* Root
* sudo
* systemd
* PM2
* Docker
* Nginx configuration
* Apache configuration
* Passenger configuration files outside the application's permitted directory
* Global Node.js packages
* Custom firewall rules
* Custom server processes

The application must remain completely self-contained.

Use only functionality normally available to a Node.js application running through cPanel Passenger.

---

# 8. No Fake Results

This is extremely important.

The project is a **hosting capability test**, not a demonstration.

Never create:

* Fake Gemini responses
* Mock API responses
* Artificial successful results
* Hardcoded server timings
* Simulated timeout results
* Placeholder Gemini data

Every result must come from the actual production server.

If Gemini fails, report the failure.

If Passenger terminates the 60-second request, let the request fail naturally.

If the request completes after approximately 60 seconds, report the real measured duration.

---

# 9. README

Include simple instructions for shared cPanel hosting:

### cPanel setup

1. Open cPanel.
2. Open the Node.js application manager.
3. Select the **latest Node.js version available** that is compatible with the current Next.js release.
4. Create the Node.js application.
5. Configure the application root.
6. Configure the application URL.
7. Upload the project.
8. Install dependencies using the normal cPanel/terminal method available on the hosting account.
9. Run the production build.
10. Add `GEMINI_API_KEY` to the application's environment variables.
11. Restart/reload the application through cPanel.
12. Open `/test`.

Then run both tests.

The README should explain that the results answer:

**Test 1:** Can this shared cPanel Node.js environment make outbound HTTPS requests to Google Gemini?

**Test 2:** Can this shared cPanel Passenger environment keep a Next.js HTTP request alive for a full 60 seconds?

Do not include instructions for PM2, Docker, VPS configuration, systemd, or root-level server configuration.
