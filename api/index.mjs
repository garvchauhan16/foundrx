// Vercel entry point: runs the Express API as a Vercel Function.
// vercel.json sends every /api/* request here; Express sees the original URL.
import { createApp } from "../server/src/app.js";

export default createApp();
