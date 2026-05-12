/**
 * In-memory data store with optional file persistence.
 * Stores: users, sessions (refresh tokens), password reset tokens, rate limit data.
 */
const fs = require('fs');
const path = require('path');
const config = require('../config');

class DataStore {
  constructor() {
    this.users = new Map();
    this.refreshTokens = new Map();
    this.passwordResetTokens = new Map();
    this.loginAttempts = new Map(); // key: email, value: { count, firstAttempt, lockedUntil }
    this.agentActivities = []; // Array of activity records, newest first
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;
    this.initialized = true;
    await this._loadFromDisk();
  }

  // ─── Users ───────────────────────────────────────────────

  async createUser({ email, passwordHash, name }) {
    const id = require('uuid').v4();
    const now = new Date().toISOString();
    const user = {
      uuid: id,
      id,
      email: email.toLowerCase(),
      passwordHash,
      name: name || email.split('@')[0],
      createdAt: now,
      updatedAt: now,
      emailVerified: false,
    };
    this.users.set(user.email, user);
    await this._saveToDisk();
    return { id: user.id, uuid: user.uuid, email: user.email, name: user.name, createdAt: user.createdAt };
  }

  getUserByEmail(email) {
    return this.users.get(email.toLowerCase()) || null;
  }

  getUserById(id) {
    for (const user of this.users.values()) {
      if (user.id === id) return user;
    }
    return null;
  }

  async updateUser(email, updates) {
    const user = this.users.get(email.toLowerCase());
    if (!user) return null;
    Object.assign(user, updates, { updatedAt: new Date().toISOString() });
    await this._saveToDisk();
    return user;
  }

  // ─── Refresh Tokens ──────────────────────────────────────

  async storeRefreshToken(token, userId, expiresAt) {
    this.refreshTokens.set(token, { userId, expiresAt, revoked: false });
    await this._saveToDisk();
  }

  getRefreshToken(token) {
    return this.refreshTokens.get(token) || null;
  }

  async revokeRefreshToken(token) {
    const entry = this.refreshTokens.get(token);
    if (entry) {
      entry.revoked = true;
      await this._saveToDisk();
    }
  }

  async revokeAllUserRefreshTokens(userId) {
    for (const [token, entry] of this.refreshTokens.entries()) {
      if (entry.userId === userId) {
        entry.revoked = true;
      }
    }
    await this._saveToDisk();
  }

  // ─── Password Reset Tokens ───────────────────────────────

  async storePasswordResetToken(token, email, expiresAt) {
    this.passwordResetTokens.set(token, { email: email.toLowerCase(), expiresAt, used: false });
    await this._saveToDisk();
  }

  getPasswordResetToken(token) {
    return this.passwordResetTokens.get(token) || null;
  }

  async usePasswordResetToken(token) {
    const entry = this.passwordResetTokens.get(token);
    if (entry) {
      entry.used = true;
      await this._saveToDisk();
    }
  }

  // ─── Login Attempts (Rate Limiting) ──────────────────────

  recordLoginAttempt(email) {
    const key = email.toLowerCase();
    const now = Date.now();
    const entry = this.loginAttempts.get(key);

    if (!entry) {
      this.loginAttempts.set(key, { count: 1, firstAttempt: now, lockedUntil: null });
      return { count: 1, locked: false };
    }

    // Check if currently locked
    if (entry.lockedUntil && now < entry.lockedUntil) {
      return { count: entry.count, locked: true, lockedUntil: entry.lockedUntil };
    }

    // If lockout expired, reset
    if (entry.lockedUntil && now >= entry.lockedUntil) {
      this.loginAttempts.set(key, { count: 1, firstAttempt: now, lockedUntil: null });
      return { count: 1, locked: false };
    }

    // Check if window expired (reset count)
    if (now - entry.firstAttempt > config.rateLimit.loginWindowMs) {
      this.loginAttempts.set(key, { count: 1, firstAttempt: now, lockedUntil: null });
      return { count: 1, locked: false };
    }

    // Increment
    entry.count += 1;

    // Lock if exceeded
    if (entry.count >= config.rateLimit.loginMaxAttempts) {
      entry.lockedUntil = now + config.rateLimit.accountLockoutDurationMs;
      return { count: entry.count, locked: true, lockedUntil: entry.lockedUntil };
    }

    return { count: entry.count, locked: false };
  }

  getLoginAttempts(email) {
    const key = email.toLowerCase();
    return this.loginAttempts.get(key) || { count: 0, firstAttempt: null, lockedUntil: null };
  }

  async resetLoginAttempts(email) {
    this.loginAttempts.delete(email.toLowerCase());
    await this._saveToDisk();
  }

  // ─── Agent Activities ────────────────────────────────────

  /**
   * Store a new agent activity record.
   */
  async storeAgentActivity(activity) {
    const id = require('uuid').v4();
    const record = {
      id,
      agentId: activity.agentId || 'unknown',
      agentName: activity.agentName || 'Unknown Agent',
      type: activity.type || 'message',
      content: activity.content || '',
      recipient: activity.recipient || '',
      sender: activity.sender || '',
      status: activity.status || 'pending',
      createdAt: new Date().toISOString(),
    };
    this.agentActivities.unshift(record);
    if (this.agentActivities.length > 500) {
      this.agentActivities = this.agentActivities.slice(0, 500);
    }
    await this._saveToDisk();
    return record;
  }

  /**
   * Get all agent activities, newest first.
   */
  getAgentActivities(options = {}) {
    let activities = this.agentActivities;
    if (options.agentId) {
      activities = activities.filter(a => a.agentId === options.agentId);
    }
    if (options.type) {
      activities = activities.filter(a => a.type === options.type);
    }
    const limit = options.limit || 100;
    return activities.slice(0, limit);
  }

  /**
   * Clear all agent activities.
   */
  async clearAgentActivities() {
    this.agentActivities = [];
    await this._saveToDisk();
  }

  // ─── Persistence ─────────────────────────────────────────
// ─── Agent Registry ───────────────────────────────────────

  /**
   * Upsert agents in batch. agentId is the key.
   */
  async upsertAgents(agentList) {
    if (!this.agents) this.agents = new Map();
    const results = [];
    for (const agent of agentList) {
      const existing = this.agents.get(agent.agentId);
      const record = {
        agentId: agent.agentId,
        name: agent.name || agent.agentId,
        role: agent.role || 'unknown',
        status: existing ? existing.status : 'offline',
        currentTask: existing ? existing.currentTask : null,
        lastSeen: existing ? existing.lastSeen : null,
        registeredAt: existing ? existing.registeredAt : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      this.agents.set(agent.agentId, record);
      results.push(record);
    }
    await this._saveToDisk();
    return results;
  }

  /**
   * Get all registered agents with current status.
   */
  getAgents() {
    if (!this.agents) return [];
    return Array.from(this.agents.values());
  }

  /**
   * Get a single agent by agentId.
   */
  getAgent(agentId) {
    if (!this.agents) return null;
    return this.agents.get(agentId) || null;
  }

  /**
   * Update a single agent's status.
   */
  async updateAgentStatus(agentId, { status, currentTask }) {
    if (!this.agents) this.agents = new Map();
    const agent = this.agents.get(agentId);
    if (!agent) return null;

    const oldStatus = agent.status;
    agent.status = status || agent.status;
    agent.currentTask = currentTask !== undefined ? currentTask : agent.currentTask;
    agent.lastSeen = new Date().toISOString();
    agent.updatedAt = new Date().toISOString();

    // Log status change
    if (!this.agentStatusLog) this.agentStatusLog = [];
    this.agentStatusLog.unshift({
      agentId,
      oldStatus,
      newStatus: agent.status,
      currentTask: agent.currentTask,
      timestamp: new Date().toISOString(),
    });
    if (this.agentStatusLog.length > 1000) {
      this.agentStatusLog = this.agentStatusLog.slice(0, 1000);
    }

    await this._saveToDisk();
    return agent;
  }

  /**
   * Get all agent statuses (compact).
   */
  getAgentStatuses() {
    if (!this.agents) return [];
    return Array.from(this.agents.values()).map(a => ({
      agentId: a.agentId,
      name: a.name,
      role: a.role,
      status: a.status,
      currentTask: a.currentTask,
      lastSeen: a.lastSeen,
    }));
  }

  /**
   * Get status change log.
   */
  getAgentStatusLog(options = {}) {
    if (!this.agentStatusLog) return [];
    let log = this.agentStatusLog;
    if (options.agentId) {
      log = log.filter(e => e.agentId === options.agentId);
    }
    const limit = options.limit || 100;
    return log.slice(0, limit);
  }

  async _saveToDisk() {
    if (config.isProduction) {
      // In production, persist to disk
      const dir = config.dataDir;
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

      const data = {
        users: Array.from(this.users.entries()),
        refreshTokens: Array.from(this.refreshTokens.entries()),
        passwordResetTokens: Array.from(this.passwordResetTokens.entries()),
        loginAttempts: Array.from(this.loginAttempts.entries()),
        agentActivities: this.agentActivities,
        agents: this.agents ? Array.from(this.agents.entries()) : [],
        agentStatusLog: this.agentStatusLog || [],
      };

      fs.writeFileSync(path.join(dir, 'store.json'), JSON.stringify(data, null, 2));
    }
  }

  async _loadFromDisk() {
    if (config.isProduction) {
      const filePath = path.join(config.dataDir, 'store.json');
      if (fs.existsSync(filePath)) {
        try {
          const raw = fs.readFileSync(filePath, 'utf-8');
          const data = JSON.parse(raw);
          this.users = new Map(data.users || []);
          this.refreshTokens = new Map(data.refreshTokens || []);
          this.passwordResetTokens = new Map(data.passwordResetTokens || []);
          this.loginAttempts = new Map(data.loginAttempts || []);
          this.agentActivities = data.agentActivities || [];
          this.agents = new Map(data.agents || []);
          this.agentStatusLog = data.agentStatusLog || [];
        } catch (err) {
          console.error('Failed to load data from disk:', err.message);
        }
      }
    }
  }
}

// Singleton
const store = new DataStore();

module.exports = store;
