// Backwards-compatible entry point. The app itself lives in app.js and the
// HTTP listener lives in server.js, which is what lets Supertest run the app
// without opening a port.
import "./server.js";
