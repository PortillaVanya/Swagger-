const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

// Swagger config
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Crisis Management API',
      version: '1.0.0',
      description: 'API for Asymmetric Crisis Management System (Data Center Theme)',
    },
    servers: [
      {
        url: 'http://localhost:3000',
      },
    ],
  },
  apis: ['./index.js'], 
};

const swaggerDocs = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// Rooms state
const rooms = {};

// Helpers
const generateCode = () => Math.floor(1000 + Math.random() * 9000).toString();
const generateRoomId = () => Math.random().toString(36).substring(2, 8).toUpperCase();

/**
 * @swagger
 * /api/rooms:
 *   post:
 *     summary: Creates a new crisis room
 *     responses:
 *       200:
 *         description: Room created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 roomId:
 *                   type: string
 *                 code:
 *                   type: string
 *                 metrics:
 *                   type: object
 */
app.post('/api/rooms', (req, res) => {
  const roomId = generateRoomId();
  const code = generateCode();
  
  rooms[roomId] = {
    roomId,
    code,
    metrics: {
      temperature: 20, // Starting temperature
      bandwidthUsage: 10,
      ddosAttempts: 0
    },
    interval: setInterval(() => {
      if (rooms[roomId]) {
        // Degradation cycle: increase temperature and bandwidth usage
        rooms[roomId].metrics.temperature += 1; // Increase by 1 degree per second
        if (Math.random() > 0.8) {
             rooms[roomId].metrics.ddosAttempts += 1;
        }
        rooms[roomId].metrics.bandwidthUsage = Math.min(100, rooms[roomId].metrics.bandwidthUsage + Math.floor(Math.random() * 5));
        
        io.to(roomId).emit('update-state', rooms[roomId].metrics);
      }
    }, 1000)
  };

  res.json({
    roomId,
    code,
    metrics: rooms[roomId].metrics
  });
});

/**
 * @swagger
 * /api/rooms/{id}:
 *   get:
 *     summary: Gets room state
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Room state
 *       404:
 *         description: Room not found
 */
app.get('/api/rooms/:id', (req, res) => {
  const room = rooms[req.params.id];
  if (!room) return res.status(404).json({ error: 'Room not found' });
  
  res.json({
    roomId: room.roomId,
    metrics: room.metrics,
    code: room.code
  });
});

// Socket events
io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  // join-room
  socket.on('join-room', (roomId, callback) => {
    if (rooms[roomId]) {
      socket.join(roomId);
      console.log(`Socket ${socket.id} joined room ${roomId}`);
      if (typeof callback === 'function') callback({ success: true, metrics: rooms[roomId].metrics });
    } else {
      if (typeof callback === 'function') callback({ success: false, error: 'Room not found' });
    }
  });

  // action
  socket.on('action', (data, callback) => {
    const { roomId, code, actionType } = data;
    const room = rooms[roomId];

    if (!room) {
      if (typeof callback === 'function') callback({ success: false, error: 'Room not found' });
      return;
    }

    if (room.code !== code) {
      if (typeof callback === 'function') callback({ success: false, error: 'Invalid code' });
      return;
    }

    // Process action based on Data Center Theme
    let successMsg = '';
    if (actionType === 'cool_down') { // Baja la temperatura
      room.metrics.temperature = Math.max(20, room.metrics.temperature - 10);
      successMsg = 'Temperature decreased';
    } else if (actionType === 'reboot_server') { // Normaliza ancho de banda
      room.metrics.bandwidthUsage = 10;
      successMsg = 'Server rebooted, bandwidth normalized';
    } else if (actionType === 'activate_firewall') { // Bloquea DDoS
      room.metrics.ddosAttempts = 0;
      successMsg = 'Firewall activated, DDoS mitigated';
    } else {
       if (typeof callback === 'function') callback({ success: false, error: 'Unknown actionType' });
       return;
    }

    // Generate new code after a successful action
    room.code = generateCode();
    
    // Notify room of the new code and state immediately
    io.to(roomId).emit('update-state', room.metrics);
    io.to(roomId).emit('new-code', { code: room.code });

    if (typeof callback === 'function') callback({ success: true, message: successMsg, newCode: room.code });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Swagger docs available at http://localhost:${PORT}/api-docs`);
});
