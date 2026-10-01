// app.js - Entry point alias for cPanel Phusion Passenger
// Some cPanel configurations default the "Application startup file" to app.js, while others use server.js.
// This file ensures compatibility regardless of which name is entered in cPanel.
require("./server.js");
