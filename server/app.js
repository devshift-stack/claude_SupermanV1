const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');

const healthRoutes = require('./routes/health');
const supervisorRoutes = require('./routes/supervisor');

const app = express();

// Security
app.use(helmet({
  contentSecurityPolicy: false // Für lokales Frontend
}));
app.use(cors());

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 Minuten
  max: 100, // Max 100 Requests pro IP
  message: { error: 'Zu viele Anfragen, bitte später erneut versuchen' }
});
app.use('/api/', limiter);

// Logging
app.use(morgan('dev'));

// Body Parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static Files (Frontend)
app.use(express.static(path.join(__dirname, '..', 'public')));

// API Routes
app.use('/api/health', healthRoutes);
app.use('/api/supervisor', supervisorRoutes);

// Root → Frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route nicht gefunden' });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error('Server Error:', err);
  res.status(500).json({
    error: 'Interner Serverfehler',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

module.exports = app;
