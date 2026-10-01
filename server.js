// server.js - Entry point for cPanel Node.js Application Manager (Phusion Passenger)
const { createServer } = require("http");
const { parse } = require("url");
const next = require("next");

process.env.NODE_ENV = process.env.NODE_ENV || "production";
const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "0.0.0.0";
// Passenger supplies the port or socket path via process.env.PORT
const port = parseInt(process.env.PORT, 10) || 3000;

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    const server = createServer(async (req, res) => {
      try {
        const parsedUrl = parse(req.url, true);
        await handle(req, res, parsedUrl);
      } catch (err) {
        console.error("Error occurred handling request:", req.url, err);
        res.statusCode = 500;
        res.end("Internal Server Error");
      }
    });

    // Ensure Node.js HTTP server timeouts exceed 60 seconds
    // so the test measures the actual Passenger / Apache proxy limits,
    // not Node's default socket inactivity timer.
    server.timeout = 120000;
    server.keepAliveTimeout = 65000;
    server.headersTimeout = 66000;

    server.listen(port, (err) => {
      if (err) throw err;
      console.log(`> Next.js production server ready on port ${port} (Passenger / cPanel entrypoint)`);
    });
  })
  .catch((err) => {
    console.error("Failed to prepare Next.js application:", err);
    process.exit(1);
  });
