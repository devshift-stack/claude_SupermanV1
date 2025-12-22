const express = require('express');
const router = express.Router();

// GET /api/health - System Health Check
router.get('/', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    version: '1.0.0'
  });
});

// GET /api/health/ready - Readiness Check
router.get('/ready', (req, res) => {
  // Hier später: DB, Redis, Provider-Checks
  res.json({
    ready: true,
    checks: {
      database: 'ok',
      queue: 'ok',
      providers: 'ok'
    }
  });
});

module.exports = router;
