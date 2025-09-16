// src/server.js
import express from "express";
import http from "http";
import { Server as SocketIO } from "socket.io";
import chatRouter from "./routes/chat.js";
import sessionRouter from "./routes/session.js";
import { initRedis } from "./services/redisClient.js";
import dotenv from "dotenv";
dotenv.config();

const app = express();
app.use(express.json());

app.use("/api/chat", chatRouter);
app.use("/api/session", sessionRouter);

const server = http.createServer(app);
const io = new SocketIO(server, { cors: { origin: "*" } });

io.on("connection", (socket) => {
  console.log("Socket connected", socket.id);

  socket.on("create_session", async (cb) => {
    // session creation handled by REST but allow socket creation flow
    const res = await fetch(`${process.env.BACKEND_BASE}/api/session/create`, { method: "POST" });
    const data = await res.json();
    cb(data);
  });

  socket.on("send_message", async ({ sessionId, message }) => {
    // Call local HTTP endpoint to reuse logic
    const res = await fetch(`${process.env.BACKEND_BASE}/api/chat/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, message }),
    });
    // stream support: here we read full reply and emit
    const data = await res.json();
    socket.emit("bot_response", data);
  });

  socket.on("disconnect", () => console.log("Socket disconnected", socket.id));
});

const PORT = process.env.PORT || 4000;
await initRedis();
server.listen(PORT, () => console.log(`Server listening on ${PORT}`));
