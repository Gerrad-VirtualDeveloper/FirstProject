const express = require('express');
const store = require('../db/store');

const router = express.Router();

// ─── POST /v1/:useruuid/agentactivitylog ──────────────────
// Public webhook endpoint for external systems to push agent activity data.
// Auth is via user UUID in the URL path (no JWT required).
//
// Expected JSON body:
// {
//   agentId: string (required),
//   agentName: string (optional, defaults to "External System"),
//   type: string (required, e.g. "incoming_message", "task_complete", "log"),
//   content: string (required),
//   recipient: string (optional),
//   sender: string (optional),
//   status: string (optional, defaults to "received")
// }

router.post('/v1/:useruuid/agentactivitylog', async (req, res) => {
  try {
    const { useruuid } = req.params;
    const { agentId, agentName, type, content, recipient, sender, status } = req.body;

    // Validate user UUID exists
    const user = store.getUserById(useruuid);
    if (!user) {
      return res.status(404).json({
        error: 'Workspace not found',
        code: 'WORKSPACE_NOT_FOUND',
        message: `No workspace found for UUID: ${useruuid}`,
      });
    }

    // Validate required fields
    if (!agentId) {
      return res.status(400).json({
        error: 'Missing required field: agentId',
        code: 'VALIDATION_ERROR',
      });
    }
    if (!type) {
      return res.status(400).json({
        error: 'Missing required field: type',
        code: 'VALIDATION_ERROR',
      });
    }
    if (!content) {
      return res.status(400).json({
        error: 'Missing required field: content',
        code: 'VALIDATION_ERROR',
      });
    }

    // Store the activity
    const record = await store.storeAgentActivity({
      agentId,
      agentName: agentName || 'External System',
      type,
      content,
      recipient: recipient || '',
      sender: sender || '',
      status: status || 'received',
    });

    console.log(`[webhook] Activity stored for workspace ${useruuid}: ${record.id} (${type})`);

    res.status(201).json({
      success: true,
      message: 'Activity logged successfully',
      activity: {
        id: record.id,
        agentId: record.agentId,
        type: record.type,
        status: record.status,
        createdAt: record.createdAt,
      },
    });
  } catch (err) {
    console.error('[webhook] Error processing webhook:', err);
    res.status(500).json({
      error: 'Internal server error',
      code: 'SERVER_ERROR',
    });
  }
});

// ─── GET /v1/:useruuid/agentactivitylog ───────────────────
// Optional: retrieve activities for a workspace via webhook endpoint
router.get('/v1/:useruuid/agentactivitylog', (req, res) => {
  try {
    const { useruuid } = req.params;
    const { agentId, type, limit } = req.query;

    const user = store.getUserById(useruuid);
    if (!user) {
      return res.status(404).json({
        error: 'Workspace not found',
        code: 'WORKSPACE_NOT_FOUND',
      });
    }

    const activities = store.getAgentActivities({
      agentId: agentId || undefined,
      type: type || undefined,
      limit: limit ? parseInt(limit, 10) : 100,
    });

    res.json({ activities });
  } catch (err) {
    console.error('[webhook] Error fetching activities:', err);
    res.status(500).json({
      error: 'Internal server error',
      code: 'SERVER_ERROR',
    });
  }
});

module.exports = router;
