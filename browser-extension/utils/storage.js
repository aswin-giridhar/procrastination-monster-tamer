// Storage utility for managing extension data
export const Storage = {
  // Keys for different storage areas
  KEYS: {
    TRACKING_ENABLED: 'trackingEnabled',
    WHITELIST: 'whitelist',
    BLACKLIST: 'blacklist',
    PRIVACY_MODE: 'privacyMode', // 'whitelist' or 'blacklist'
    TAB_ACTIVITY: 'tabActivity',
    DAILY_STATS: 'dailyStats',
    USER_PATTERNS: 'userPatterns',
    PRODUCTIVE_DOMAINS: 'productiveDomains',
    DISTRACTING_DOMAINS: 'distractingDomains',
  },

  // Get data from storage
  async get(key) {
    const result = await chrome.storage.local.get(key);
    return result[key];
  },

  // Set data in storage
  async set(key, value) {
    await chrome.storage.local.set({ [key]: value });
  },

  // Get multiple values
  async getMultiple(keys) {
    return await chrome.storage.local.get(keys);
  },

  // Clear specific keys
  async remove(keys) {
    await chrome.storage.local.remove(keys);
  },

  // Clear all data
  async clearAll() {
    await chrome.storage.local.clear();
  },

  // Initialize default values
  async initializeDefaults() {
    const defaults = {
      [this.KEYS.TRACKING_ENABLED]: true,
      [this.KEYS.WHITELIST]: [],
      [this.KEYS.BLACKLIST]: [
        'localhost',
        '127.0.0.1',
        'chrome://',
        'chrome-extension://',
      ],
      [this.KEYS.PRIVACY_MODE]: 'blacklist',
      [this.KEYS.TAB_ACTIVITY]: {},
      [this.KEYS.DAILY_STATS]: {},
      [this.KEYS.USER_PATTERNS]: {},
      [this.KEYS.PRODUCTIVE_DOMAINS]: [
        'github.com',
        'stackoverflow.com',
        'developer.mozilla.org',
        'docs.google.com',
        'notion.so',
        'trello.com',
        'asana.com',
        'slack.com',
        'figma.com',
        'vercel.com',
        'netlify.com',
      ],
      [this.KEYS.DISTRACTING_DOMAINS]: [
        'youtube.com',
        'facebook.com',
        'twitter.com',
        'x.com',
        'instagram.com',
        'reddit.com',
        'tiktok.com',
        'twitch.tv',
        'netflix.com',
        'hulu.com',
        '9gag.com',
        'imgur.com',
      ],
    };

    // Only set defaults if they don't exist
    const existingData = await this.getMultiple(Object.keys(defaults));
    const toSet = {};
    
    for (const [key, defaultValue] of Object.entries(defaults)) {
      if (existingData[key] === undefined) {
        toSet[key] = defaultValue;
      }
    }

    if (Object.keys(toSet).length > 0) {
      await chrome.storage.local.set(toSet);
    }
  },

  // Get today's stats
  async getTodayStats() {
    const stats = await this.get(this.KEYS.DAILY_STATS) || {};
    const today = new Date().toDateString();
    
    if (!stats[today]) {
      stats[today] = {
        totalTime: 0,
        productiveTime: 0,
        distractingTime: 0,
        tabSwitches: 0,
        domains: {},
      };
    }
    
    return stats[today];
  },

  // Update today's stats
  async updateTodayStats(updates) {
    const stats = await this.get(this.KEYS.DAILY_STATS) || {};
    const today = new Date().toDateString();
    
    stats[today] = {
      ...stats[today],
      ...updates,
    };
    
    await this.set(this.KEYS.DAILY_STATS, stats);
  },

  // Clean old data (keep only last 30 days)
  async cleanOldData() {
    const stats = await this.get(this.KEYS.DAILY_STATS) || {};
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const cleaned = {};
    for (const [date, data] of Object.entries(stats)) {
      if (new Date(date) >= thirtyDaysAgo) {
        cleaned[date] = data;
      }
    }
    
    await this.set(this.KEYS.DAILY_STATS, cleaned);
  },
};

// Initialize storage when extension loads
Storage.initializeDefaults();
