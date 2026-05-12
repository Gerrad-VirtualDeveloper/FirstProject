/**
 * Private Agent API — JWT-protected endpoints for the frontend dashboard.
 *
 * GET    /auth/agents              — list all agents (with status)
 * GET    /auth/agents/status       — get all agent statuses (compact)
 * GET    /auth/agents/:agentId     — get single agent details
 */
const express = require('express');
const router = express.Router();
const store = require('../db/store');
const { authenticateJWT } = require('../middleware/auth');

// All routes require JWT
router.use(authenticateJWT);

// ─── GET /auth/agents ─────────────────────────────────────
// Explicit path to avoid collision with :agentId

router.get('/agents', (req, res) => {
  try {
    const agents = store.getAgents();
    res.json({ agents });
  } catch (err) {
    console.error('GET /auth/agents error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── GET /auth/agents/status ──────────────────────────────
// MUST be before /agents/:agentId

router.get('/agents/status', (req, res) => {
  try {
    const statuses = store.getAgentStatuses();
    res.json({ statuses });
  } catch (err) {
    console.error('GET /auth/agents/status error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── GET /auth/agents/:agentId ────────────────────────────

router.get('/agents/:agentId', (req, res) => {
  try {
    const agent = store.getAgent(req.params.agentId);
    if (!agent) {
      return res.status(404).json({ error: `Agent "${req.params.agentId}" not found` });
    }
    res.json({ agent });
  } catch (err) {
    console.error('GET /auth/agents/:agentId error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
