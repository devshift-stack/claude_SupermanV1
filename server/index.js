require('dotenv').config();

const app = require('./app');

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || 'localhost';

app.listen(PORT, HOST, () => {
  console.log(`
╔═══════════════════════════════════════════╗
║     GPT Superman Supervisor v1.0          ║
║     Multi-Provider LLM Orchestration      ║
╠═══════════════════════════════════════════╣
║  Server:  http://${HOST}:${PORT}              ║
║  API:     http://${HOST}:${PORT}/api          ║
║  Health:  http://${HOST}:${PORT}/api/health   ║
╚═══════════════════════════════════════════╝
  `);
});
