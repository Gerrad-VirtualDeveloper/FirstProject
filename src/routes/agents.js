/**
 * Agent Registration & Status Routes
 * Public webhook endpoints — no JWT required, user UUID in URL path.
 *
 * POST   /webhook/v1/:useruuid/agents              — register/upsert agents
 * GET    /webhook/v1/:useruuid/agents              — list all agents
 * GET    /webhook/v1/:useruuid/agents/status       — get all agent statuses
 * POST   /webhook/v1/:useruuid/agents/:agentId/status — update agent status
 */
const express = require('express');
const router = express.Router();
const store = require('../db/store');

// UUID validation regex
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Valid status values
const VALID_STATUSES = ['online', 'offline', 'busy', 'idle', 'error'];

// ─── Middleware: validate useruuid param ──────────────────

function validateUserUuid(req, res, next) {
  const { useruuid } = req.params;
  if (!useruuid || !UUID_RE.test(useruuid)) {
    return res.status(400).json({ error: 'Invalid user UUID' });
  }
  next();
}

// ─── POST /webhook/v1/:useruuid/agents ────────────────────

router.post('/v1/:useruuid/agents', validateUserUuid, async (req, res) => {
  try {
    const { agents } = req.body;

    if (!agents || !Array.isArray(agents) || agents.length === 0) {
      return res.status(400).json({ error: 'Body must include "agents" array with at least one agent' });
    }

    for (const agent of agents) {
      if (!agent.agentId || typeof agent.agentId !== 'string') {
        return res.status(400).json({ error: 'Each agent must have a string "agentId"' });
      }
    }

    const results = await store.upsertAgents(agents);
    res.status(201).json({ success: true, agents: results });
  } catch (err) {
    console.error('POST /agents error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── GET /webhook/v1/:useruuid/agents ─────────────────────

router.get('/v1/:useruuid/agents', validateUserUuid, (req, res) => {
  try {
    const agents = store.getAgents();
    res.json({ agents });
  } catch (err) {
    console.error('GET /agents error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── GET /webhook/v1/:useruuid/agents/status ──────────────
// MUST be before :agentId/status to avoid "status" being captured as agentId

router.get('/v1/:useruuid/agents/status', validateUserUuid, (req, res) => {
  try {
    const statuses = store.getAgentStatuses();
    res.json({ statuses });
  } catch (err) {
    console.error('GET /agents/status error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── POST /webhook/v1/:useruuid/agents/:agentId/status ────

router.post('/v1/:useruuid/agents/:agentId/status', validateUserUuid, async (req, res) => {
  try {
    const { agentId } = req.params;
    const { status, currentTask } = req.body;

    if (!status || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`,
      });
    }

    const agent = await store.updateAgentStatus(agentId, { status, currentTask: currentTask || null });

    if (!agent) {
      return res.status(404).json({ error: `Agent "${agentId}" not found. Register it first via POST /agents.` });
    }

    res.json({ success: true, agent });
  } catch (err) {
    console.error('POST /agents/status error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
