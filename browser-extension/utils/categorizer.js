import { Storage } from './storage.js';

// Domain categorizer with smart learning
export const Categorizer = {
  // Category types
  CATEGORIES: {
    PRODUCTIVE: 'productive',
    DISTRACTING: 'distracting',
    NEUTRAL: 'neutral',
    UNKNOWN: 'unknown',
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

  // Categorize a URL
  async categorizeUrl(url) {
    const domain = this.getDomain(url);
    if (!domain) return this.CATEGORIES.UNKNOWN;

    // Check user-defined categories first
    const [productiveDomains, distractingDomains] = await Promise.all([
      Storage.get(Storage.KEYS.PRODUCTIVE_DOMAINS),
      Storage.get(Storage.KEYS.DISTRACTING_DOMAINS),
    ]);

    if (productiveDomains?.includes(domain)) {
      return this.CATEGORIES.PRODUCTIVE;
    }
    
    if (distractingDomains?.includes(domain)) {
      return this.CATEGORIES.DISTRACTING;
    }

    // Check patterns
    if (this.isProductivePattern(url, domain)) {
      return this.CATEGORIES.PRODUCTIVE;
    }

    if (this.isDistractingPattern(url, domain)) {
      return this.CATEGORIES.DISTRACTING;
    }

    // Check learned patterns
    const learnedCategory = await this.checkLearnedPatterns(domain);
    if (learnedCategory) {
      return learnedCategory;
    }

    return this.CATEGORIES.NEUTRAL;
  },

  // Check if URL matches productive patterns
  isProductivePattern(url, domain) {
    const productivePatterns = [
      // Development
      /github\.com/,
      /gitlab\.com/,
      /bitbucket\.org/,
      /stackoverflow\.com/,
      /developer\./,
      /docs\./,
      /documentation\./,
      /api\./,
      
      // Productivity tools
      /notion\.so/,
      /trello\.com/,
      /asana\.com/,
      /monday\.com/,
      /clickup\.com/,
      /todoist\.com/,
      /evernote\.com/,
      
      // Work communication
      /slack\.com/,
      /teams\.microsoft\.com/,
      /zoom\.us/,
      /meet\.google\.com/,
      
      // Learning
      /coursera\.org/,
      /udemy\.com/,
      /edx\.org/,
      /khanacademy\.org/,
      /leetcode\.com/,
      /hackerrank\.com/,
      
      // Work tools
      /figma\.com/,
      /miro\.com/,
      /canva\.com/,
      /\/dashboard/,
      /\/admin/,
      /\/workspace/,
    ];

    return productivePatterns.some(pattern => pattern.test(url));
  },

  // Check if URL matches distracting patterns
  isDistractingPattern(url, domain) {
    const distractingPatterns = [
      // Social media
      /facebook\.com/,
      /twitter\.com/,
      /x\.com/,
      /instagram\.com/,
      /tiktok\.com/,
      /snapchat\.com/,
      /pinterest\.com/,
      
      // Video/Streaming
      /youtube\.com(?!.*(@|channel\/UC))/,  // YouTube but not specific channels
      /netflix\.com/,
      /hulu\.com/,
      /twitch\.tv/,
      /disney/,
      /hbomax\.com/,
      
      // Entertainment
      /reddit\.com/,
      /9gag\.com/,
      /imgur\.com/,
      /buzzfeed\.com/,
      
      // Gaming
      /store\.steampowered\.com/,
      /epicgames\.com/,
      /twitch\.tv/,
      /\/games\//,
      /gaming/,
      
      // Shopping (when not work-related)
      /amazon\.com(?!.*aws)/,  // Amazon but not AWS
      /ebay\.com/,
      /aliexpress\.com/,
      /shopping/,
      /deals/,
    ];

    return distractingPatterns.some(pattern => pattern.test(url));
  },

  // Learn from user behavior
  async learnFromBehavior(domain, timeSpent, timeOfDay) {
    const patterns = await Storage.get(Storage.KEYS.USER_PATTERNS) || {};
    
    if (!patterns[domain]) {
      patterns[domain] = {
        totalTime: 0,
        visits: 0,
        timeSlots: {},
        category: null,
      };
    }

    patterns[domain].totalTime += timeSpent;
    patterns[domain].visits += 1;
    
    // Track time of day patterns
    const hour = new Date().getHours();
    const timeSlot = this.getTimeSlot(hour);
    patterns[domain].timeSlots[timeSlot] = (patterns[domain].timeSlots[timeSlot] || 0) + 1;

    // Auto-categorize based on patterns
    if (patterns[domain].visits > 10) {
      const avgTimePerVisit = patterns[domain].totalTime / patterns[domain].visits;
      
      // Long visits to unknown sites might be productive
      if (avgTimePerVisit > 300000) { // 5+ minutes average
        patterns[domain].suggestedCategory = this.CATEGORIES.PRODUCTIVE;
      } else if (avgTimePerVisit < 60000) { // Less than 1 minute average
        patterns[domain].suggestedCategory = this.CATEGORIES.DISTRACTING;
      }
    }

    await Storage.set(Storage.KEYS.USER_PATTERNS, patterns);
  },

  // Check learned patterns
  async checkLearnedPatterns(domain) {
    const patterns = await Storage.get(Storage.KEYS.USER_PATTERNS) || {};
    const pattern = patterns[domain];
    
    if (!pattern || !pattern.suggestedCategory) {
      return null;
    }

    // Use suggested category if user hasn't manually categorized
    return pattern.category || pattern.suggestedCategory;
  },

  // Get time slot for pattern analysis
  getTimeSlot(hour) {
    if (hour >= 6 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 22) return 'evening';
    return 'night';
  },

  // Add domain to category
  async addToCategory(domain, category) {
    const key = category === this.CATEGORIES.PRODUCTIVE 
      ? Storage.KEYS.PRODUCTIVE_DOMAINS 
      : Storage.KEYS.DISTRACTING_DOMAINS;
    
    const domains = await Storage.get(key) || [];
    if (!domains.includes(domain)) {
      domains.push(domain);
      await Storage.set(key, domains);
    }

    // Update learned patterns
    const patterns = await Storage.get(Storage.KEYS.USER_PATTERNS) || {};
    if (patterns[domain]) {
      patterns[domain].category = category;
      await Storage.set(Storage.KEYS.USER_PATTERNS, patterns);
    }
  },

  // Remove domain from category
  async removeFromCategory(domain, category) {
    const key = category === this.CATEGORIES.PRODUCTIVE 
      ? Storage.KEYS.PRODUCTIVE_DOMAINS 
      : Storage.KEYS.DISTRACTING_DOMAINS;
    
    const domains = await Storage.get(key) || [];
    const filtered = domains.filter(d => d !== domain);
    await Storage.set(key, filtered);
  },

  // Get category stats
  async getCategoryStats() {
    const todayStats = await Storage.getTodayStats();
    const domains = todayStats.domains || {};
    
    const stats = {
      productive: { time: 0, domains: [] },
      distracting: { time: 0, domains: [] },
      neutral: { time: 0, domains: [] },
    };

    for (const [domain, time] of Object.entries(domains)) {
      const category = await this.categorizeUrl(`https://${domain}`);
      
      switch (category) {
        case this.CATEGORIES.PRODUCTIVE:
          stats.productive.time += time;
          stats.productive.domains.push({ domain, time });
          break;
        case this.CATEGORIES.DISTRACTING:
          stats.distracting.time += time;
          stats.distracting.domains.push({ domain, time });
          break;
        default:
          stats.neutral.time += time;
          stats.neutral.domains.push({ domain, time });
      }
    }

    // Sort domains by time spent
    Object.values(stats).forEach(category => {
      category.domains.sort((a, b) => b.time - a.time);
    });

    return stats;
  },
};
