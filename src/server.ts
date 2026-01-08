import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server } from 'socket.io';
import { registerSocketHandlers } from './sockets/pollSocketHandler';
require('dotenv').config();
import routers from './routes';
import { connectDB } from './db';
const PORT=process.env.PORT || 4000;
const app = express();
app.use(cors());

const server = http.createServer(app);
routers(app);
const io = new Server(server, {
  cors: {
    origin: "*", 
    methods: ["GET", "POST"]
  }
});

// Attach socket handlers
io.on("connection", (socket) => {
  registerSocketHandlers(socket, io);
});

// Connect to DB then start server
connectDB()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to connect to DB, exiting');
    process.exit(1);
  });
