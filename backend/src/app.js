import express from "express";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import mongoose from "mongoose";
import cors from "cors";
import { createIceProvider } from "./controllers/iceProvider.js";
import { connectToSocket } from "./controllers/socketManager.js";
import { createUserRouter, mongoStore } from "./controllers/user.controler.js";
export function createApp({ store = mongoStore, iceFor, origins = ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:5182', 'http://127.0.0.1:5182'] } = {}) {
    const app = express(), server = createServer(app);
    const allowed = (origin, callback) => callback(null, !origin || origins.includes(origin));
    app.disable('x-powered-by');
    app.use(cors({ origin: allowed, methods: ['GET', 'POST'], allowedHeaders: ['Content-Type', 'Authorization'] }));
    app.use((req, res, next) => { res.set('X-Content-Type-Options', 'nosniff'); res.set('Referrer-Policy', 'no-referrer'); res.set('Cache-Control', 'no-store'); if (req.headers.origin && !origins.includes(req.headers.origin)) return res.status(403).json({ message: 'Origin not allowed' }); next() });
    app.use(express.json({ limit: '40kb' }));
    app.get('/', (_, res) => res.json({ service: 'ManthanMeet' }));
    app.get('/health', (_, res) => res.json({ status: 'ok' }));
    app.use('/api/v1/users', createUserRouter(store, { iceFor }));
    app.use((err, req, res, next) => { if (res.headersSent) return next(err); res.status(err.status === 413 ? 413 : err.status === 400 ? 400 : 500).json({ message: 'Unable to process request' }) });
    const io = connectToSocket(server, origins);
    return { app, server, io };
}
export async function start() {
    const envFile = fileURLToPath(new URL("../.env", import.meta.url));
    if (existsSync(envFile)) loadEnvFile(envFile);
    const uri = process.env.MONGODB_URI;
    if (!uri) throw Error('MONGODB_URI must be configured (never commit it to source)');
    if (process.env.NODE_ENV === 'production' && !process.env.APP_ORIGINS) throw Error('APP_ORIGINS must be configured for production');
    const origins = (process.env.APP_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:5182,http://127.0.0.1:5182').split(',').map(x => x.trim()).filter(Boolean);
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    const iceFor = createIceProvider({ keyId: process.env.TURN_KEY_ID, secret: process.env.TURN_KEY_API_TOKEN, maxPerDay: process.env.TURN_MAX_ALLOCATIONS_PER_DAY });
    const { server, io } = createApp({ origins, iceFor }); server.listen(Number(process.env.PORT) || 8080, () => console.log('ManthanMeet server ready'));
    const close = () => { io.close(); server.close(); mongoose.disconnect().catch(() => { }) }; process.once('SIGINT', close); process.once('SIGTERM', close);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) start().catch(() => { console.error('Unable to start ManthanMeet. Check environment and database connection.'); process.exitCode = 1 });
