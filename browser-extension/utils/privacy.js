import { Storage } from './storage.js';

// Privacy manager for controlling what gets tracked
export const Privacy = {
  // Check if tracking is enabled
  async isTrackingEnabled() {
    return await Storage.get(Storage.KEYS.TRACKING_ENABLED) ?? true;
  },

  // Toggle tracking on/off
  async toggleTracking() {
    const current = await this.isTrackingEnabled();
    await Storage.set(Storage.KEYS.TRACKING_ENABLED, !current);
    return !current;
  },

  // Check if URL should be tracked
  async shouldTrackUrl(url) {
    // First check if tracking is enabled at all
    const trackingEnabled = await this.isTrackingEnabled();
    if (!trackingEnabled) return false;

    // Never track certain URLs
    if (this.isSystemUrl(url)) return false;

    // Get privacy mode and lists
    const [privacyMode, whitelist, blacklist] = await Promise.all([
      Storage.get(Storage.KEYS.PRIVACY_MODE),
      Storage.get(Storage.KEYS.WHITELIST),
      Storage.get(Storage.KEYS.BLACKLIST),
    ]);

    const domain = this.getDomain(url);
    if (!domain) return false;

    // Check based on privacy mode
    if (privacyMode === 'whitelist') {
      // Only track if domain is in whitelist
      return whitelist?.includes(domain) || false;
    } else {
      // Track unless domain is in blacklist
      return !blacklist?.includes(domain);
    }
  },

  // Check if it's a system URL
  isSystemUrl(url) {
    const systemPatterns = [
      /^chrome:\/\//,
      /^chrome-extension:\/\//,
      /^about:/,
      /^file:\/\//,
      /^edge:\/\//,
      /^extension:\/\//,
      /^moz-extension:\/\//,
    ];

    return systemPatterns.some(pattern => pattern.test(url));
  },

  // Get domain from URL
  getDomain(url) {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname.replace('www.', '');
    } catch {
      return null;
    }
  },

  // Add domain to whitelist
  async addToWhitelist(domain) {
    const whitelist = await Storage.get(Storage.KEYS.WHITELIST) || [];
    if (!whitelist.includes(domain)) {
      whitelist.push(domain);
      await Storage.set(Storage.KEYS.WHITELIST, whitelist);
    }
  },

  // Remove domain from whitelist
  async removeFromWhitelist(domain) {
    const whitelist = await Storage.get(Storage.KEYS.WHITELIST) || [];
    const filtered = whitelist.filter(d => d !== domain);
    await Storage.set(Storage.KEYS.WHITELIST, filtered);
  },

  // Add domain to blacklist
  async addToBlacklist(domain) {
    const blacklist = await Storage.get(Storage.KEYS.BLACKLIST) || [];
    if (!blacklist.includes(domain)) {
      blacklist.push(domain);
      await Storage.set(Storage.KEYS.BLACKLIST, blacklist);
    }
  },

  // Remove domain from blacklist
  async removeFromBlacklist(domain) {
    const blacklist = await Storage.get(Storage.KEYS.BLACKLIST) || [];
    const filtered = blacklist.filter(d => d !== domain);
    await Storage.set(Storage.KEYS.BLACKLIST, filtered);
  },

  // Switch privacy mode
  async setPrivacyMode(mode) {
    if (mode !== 'whitelist' && mode !== 'blacklist') {
      throw new Error('Invalid privacy mode');
    }
    await Storage.set(Storage.KEYS.PRIVACY_MODE, mode);
  },

  // Get current privacy settings
  async getPrivacySettings() {
    const [trackingEnabled, privacyMode, whitelist, blacklist] = await Promise.all([
      Storage.get(Storage.KEYS.TRACKING_ENABLED),
      Storage.get(Storage.KEYS.PRIVACY_MODE),
      Storage.get(Storage.KEYS.WHITELIST),
      Storage.get(Storage.KEYS.BLACKLIST),
    ]);

    return {
      trackingEnabled: trackingEnabled ?? true,
      privacyMode: privacyMode || 'blacklist',
      whitelist: whitelist || [],
      blacklist: blacklist || [],
    };
  },

  // Clear all tracking data
  async clearAllData() {
    // Keep privacy settings but clear activity data
    const settings = await this.getPrivacySettings();
    
    await Storage.clearAll();
    
    // Restore privacy settings
    await Storage.set(Storage.KEYS.TRACKING_ENABLED, settings.trackingEnabled);
    await Storage.set(Storage.KEYS.PRIVACY_MODE, settings.privacyMode);
    await Storage.set(Storage.KEYS.WHITELIST, settings.whitelist);
    await Storage.set(Storage.KEYS.BLACKLIST, settings.blacklist);
    
    // Re-initialize defaults
    await Storage.initializeDefaults();
  },

  // Export privacy data
  async exportPrivacyData() {
    const allData = await chrome.storage.local.get();
    
    // Remove sensitive data
    delete allData[Storage.KEYS.TAB_ACTIVITY];
    
    return {
      exportDate: new Date().toISOString(),
      version: '1.0.0',
      data: allData,
    };
  },

  // Import privacy settings
  async importPrivacySettings(data) {
    if (!data || !data.data) {
      throw new Error('Invalid import data');
    }

    // Only import privacy-related settings
    const privacyKeys = [
      Storage.KEYS.WHITELIST,
      Storage.KEYS.BLACKLIST,
      Storage.KEYS.PRIVACY_MODE,
      Storage.KEYS.PRODUCTIVE_DOMAINS,
      Storage.KEYS.DISTRACTING_DOMAINS,
    ];

    const toImport = {};
    for (const key of privacyKeys) {
      if (data.data[key] !== undefined) {
        toImport[key] = data.data[key];
      }
    }

    await chrome.storage.local.set(toImport);
  },

  // Get privacy report
  async getPrivacyReport() {
    const stats = await Storage.get(Storage.KEYS.DAILY_STATS) || {};
    const patterns = await Storage.get(Storage.KEYS.USER_PATTERNS) || {};
    
    // Calculate totals
    let totalDomains = new Set();
    let totalTime = 0;
    let totalDays = 0;

    for (const [date, dayStats] of Object.entries(stats)) {
      totalDays++;
      totalTime += dayStats.totalTime || 0;
      
      if (dayStats.domains) {
        Object.keys(dayStats.domains).forEach(domain => totalDomains.add(domain));
      }
    }

    return {
      summary: {
        totalDomains: totalDomains.size,
        totalTime,
        totalDays,
        averageTimePerDay: totalDays > 0 ? totalTime / totalDays : 0,
      },
      topDomains: this.getTopDomains(stats),
      dataRetention: '30 days',
      lastCleared: null, // Would track this separately
    };
  },

  // Get top domains from stats
  getTopDomains(stats) {
    const domainTotals = {};
    
    for (const dayStats of Object.values(stats)) {
      if (dayStats.domains) {
        for (const [domain, time] of Object.entries(dayStats.domains)) {
          domainTotals[domain] = (domainTotals[domain] || 0) + time;
        }
      }
    }

    return Object.entries(domainTotals)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([domain, time]) => ({ domain, time }));
  },
};
