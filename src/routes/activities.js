const express = require('express');
const store = require('../db/store');
const { authenticateJWT } = require('../middleware/auth');

const router = express.Router();

// ─── GET /auth/activities ──────────────────────────────────

router.get('/', authenticateJWT, async (req, res) => {
  try {
    const { agentId, type, limit } = req.query;
    const activities = store.getAgentActivities({
      agentId: agentId || undefined,
      type: type || undefined,
      limit: limit ? parseInt(limit, 10) : 100,
    });

    res.json({ activities });
  } catch (err) {
    console.error('Failed to fetch activities:', err);
    res.status(500).json({ error: 'Internal server error', code: 'SERVER_ERROR' });
  }
});

module.exports = router;
