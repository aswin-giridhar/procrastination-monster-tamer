import { Storage } from './utils/storage.js';
import { Categorizer } from './utils/categorizer.js';
import { Privacy } from './utils/privacy.js';

// Tab tracking state
let currentTab = null;
let tabStartTimes = new Map();
let idleState = 'active';
let lastActivityTime = Date.now();

// API endpoint for sending data
const API_ENDPOINT = 'http://localhost:3000/api/activity';
// For production, update this to your deployed URL:
// const API_ENDPOINT = 'https://your-app.vercel.app/api/activity';

// Initialize extension
chrome.runtime.onInstalled.addListener(async () => {
  console.log('🚀 Procrastination Monster Tracker installed!');
  await Storage.initializeDefaults();
  
  // Set up alarms for periodic tasks
  chrome.alarms.create('sendUpdate', { periodInMinutes: 0.5 }); // Every 30 seconds
  chrome.alarms.create('cleanData', { periodInMinutes: 1440 }); // Daily
  
  // Start tracking
  startTracking();
});

// Start tracking
async function startTracking() {
  // Get all tabs on startup
  const tabs = await chrome.tabs.query({});
  const activeTabs = tabs.filter(tab => tab.active);
  
  if (activeTabs.length > 0) {
    await handleTabChange(activeTabs[0]);
  }
}

// Listen for tab activation
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  const tab = await chrome.tabs.get(activeInfo.tabId);
  await handleTabChange(tab);
});

// Listen for tab updates (URL changes)
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.url && tab.active) {
    await handleTabChange(tab);
  }
});

// Listen for window focus changes
chrome.windows.onFocusChanged.addListener(async (windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    // Browser lost focus
    await recordTimeSpent();
    currentTab = null;
  } else {
    // Browser gained focus
    const tabs = await chrome.tabs.query({ active: true, windowId });
    if (tabs.length > 0) {
      await handleTabChange(tabs[0]);
    }
  }
});

// Handle tab changes
async function handleTabChange(tab) {
  if (!tab || !tab.url) return;
  
  // Check if tracking is enabled
  const trackingEnabled = await Privacy.isTrackingEnabled();
  if (!trackingEnabled) {
    currentTab = null;
    return;
  }
  
  // Check if we should track this URL
  const shouldTrack = await Privacy.shouldTrackUrl(tab.url);
  if (!shouldTrack) {
    currentTab = null;
    return;
  }

  // Record time spent on previous tab
  await recordTimeSpent();
  
  // Start tracking new tab
  currentTab = {
    id: tab.id,
    url: tab.url,
    title: tab.title,
    windowId: tab.windowId,
    domain: Categorizer.getDomain(tab.url),
  };
  
  tabStartTimes.set(tab.id, Date.now());
  lastActivityTime = Date.now();
  
  // Update tab switch count
  const todayStats = await Storage.getTodayStats();
  await Storage.updateTodayStats({
    tabSwitches: todayStats.tabSwitches + 1,
  });
}

// Record time spent on current tab
async function recordTimeSpent() {
  // Add comprehensive null checks
  if (!currentTab) return;
  if (!currentTab.domain) return;
  if (!currentTab.id) return;
  if (!currentTab.url) return;
  
  // Check if tracking is enabled
  const trackingEnabled = await Privacy.isTrackingEnabled();
  if (!trackingEnabled) return;
  
  const startTime = tabStartTimes.get(currentTab.id);
  if (!startTime) return;
  
  const timeSpent = Date.now() - startTime;
  if (timeSpent < 1000) return; // Ignore very short visits
  
  try {
    // Update domain time
    const todayStats = await Storage.getTodayStats();
    const domains = todayStats.domains || {};
    domains[currentTab.domain] = (domains[currentTab.domain] || 0) + timeSpent;
    
    // Categorize and update category times
    const category = await Categorizer.categorizeUrl(currentTab.url);
    const categoryTimes = {
      totalTime: todayStats.totalTime + timeSpent,
      productiveTime: todayStats.productiveTime,
      distractingTime: todayStats.distractingTime,
    };
    
    if (category === Categorizer.CATEGORIES.PRODUCTIVE) {
      categoryTimes.productiveTime += timeSpent;
    } else if (category === Categorizer.CATEGORIES.DISTRACTING) {
      categoryTimes.distractingTime += timeSpent;
    }
    
    await Storage.updateTodayStats({
      ...categoryTimes,
      domains,
    });
    
    // Learn from behavior
    await Categorizer.learnFromBehavior(currentTab.domain, timeSpent);
    
    // Reset start time to current time for continuous tracking
    tabStartTimes.set(currentTab.id, Date.now());
  } catch (error) {
    console.error('Error recording time spent:', error);
  }
}

// Listen for idle state changes
chrome.idle.onStateChanged.addListener(async (newState) => {
  idleState = newState;
  
  if (newState === 'idle' || newState === 'locked') {
    // User is idle, pause tracking
    await recordTimeSpent();
    currentTab = null;
  } else if (newState === 'active') {
    // User is back, resume tracking
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs.length > 0) {
      await handleTabChange(tabs[0]);
    }
  }
});

// Send updates to web app
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'sendUpdate') {
    // Update current tab time before sending
    if (currentTab && tabStartTimes.has(currentTab.id)) {
      await recordTimeSpent();
    }
    await sendActivityUpdate();
  } else if (alarm.name === 'cleanData') {
    await Storage.cleanOldData();
  }
});

// Also create a more frequent alarm for updating current tab time
chrome.runtime.onInstalled.addListener(async () => {
  chrome.alarms.create('updateCurrentTab', { periodInMinutes: 0.1 }); // Every 6 seconds
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'updateCurrentTab') {
    // Just update the current tab time if tracking
    if (currentTab && tabStartTimes.has(currentTab.id)) {
      const trackingEnabled = await Privacy.isTrackingEnabled();
      if (trackingEnabled) {
        await recordTimeSpent();
      }
    }
  }
});

// Send activity data to web app
async function sendActivityUpdate() {
  const trackingEnabled = await Privacy.isTrackingEnabled();
  if (!trackingEnabled) return;
  
  // Get all current tabs
  const tabs = await chrome.tabs.query({});
  const browserTabs = await Promise.all(tabs.map(async (tab) => {
    const shouldTrack = await Privacy.shouldTrackUrl(tab.url);
    if (!shouldTrack) return null;
    
    const category = await Categorizer.categorizeUrl(tab.url);
    return {
      id: tab.id,
      url: tab.url,
      title: tab.title,
      active: tab.active,
      audible: tab.audible,
      windowId: tab.windowId,
      domain: Categorizer.getDomain(tab.url),
      category,
    };
  }));
  
  // Filter out null values
  const filteredTabs = browserTabs.filter(tab => tab !== null);
  
  // Get stats
  const todayStats = await Storage.getTodayStats();
  const categoryStats = await Categorizer.getCategoryStats();
  
  // Calculate productivity score
  const totalTime = todayStats.totalTime || 1; // Avoid division by zero
  const productivityScore = Math.round(
    (todayStats.productiveTime / totalTime) * 100
  ) || 0;
  
  // Prepare data
  const activityData = {
    timestamp: Date.now(),
    browserTabs: filteredTabs,
    currentTab: currentTab,
    idleState,
    stats: {
      ...todayStats,
      productivityScore,
      categoryBreakdown: categoryStats,
    },
  };
  
  // Send to web app
  try {
    await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(activityData),
    });
  } catch (error) {
    console.error('Failed to send activity update:', error);
  }
}

// Handle messages from popup or content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  handleMessage(request, sender, sendResponse);
  return true; // Keep message channel open for async response
});

// Listen for events from the web app
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'PROCRASTINATION_MONSTER_EVENT') {
    handleGameEvent(request.event);
  }
});

// Handle game events and show notifications
function handleGameEvent(event) {
  console.log('🎮 Received game event:', event);
  
  switch (event.type) {
    case 'productivity_status':
      showProductivityNotification(event);
      break;
    case 'monster_spawn':
      showMonsterSpawnNotification(event);
      break;
    case 'battle_result':
      showBattleResultNotification(event);
      break;
    case 'pet_action':
      showPetActionNotification(event);
      break;
  }
}

// Show productivity status notifications
function showProductivityNotification(event) {
  const isDistracted = event.status === 'distracted';
  const title = isDistracted ? '⚠️ Getting Distracted!' : '✅ Being Productive!';
  const iconUrl = isDistracted ? 'icons/icon-128.png' : 'icons/icon-128.png';
  
  chrome.notifications.create({
    type: 'basic',
    iconUrl: iconUrl,
    title: title,
    message: event.message
  });
  
  // Update badge
  chrome.action.setBadgeText({
    text: isDistracted ? '⚠️' : '✅'
  });
  chrome.action.setBadgeBackgroundColor({
    color: isDistracted ? '#ff4444' : '#44ff44'
  });
}

// Show monster spawn notifications
function showMonsterSpawnNotification(event) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon-128.png',
    title: '👹 Monster Appeared!',
    message: event.message
  });
  
  // Update badge to show battle
  chrome.action.setBadgeText({ text: '⚔️' });
  chrome.action.setBadgeBackgroundColor({ color: '#ff8800' });
}

// Show battle result notifications
function showBattleResultNotification(event) {
  const isVictory = event.winner === 'pet';
  const title = isVictory ? '🏆 Victory!' : '💀 Defeat!';
  const iconUrl = 'icons/icon-128.png';
  
  chrome.notifications.create({
    type: 'basic',
    iconUrl: iconUrl,
    title: title,
    message: event.message
  });
  
  // Update badge
  chrome.action.setBadgeText({
    text: isVictory ? '🏆' : '💀'
  });
  chrome.action.setBadgeBackgroundColor({
    color: isVictory ? '#44ff44' : '#ff4444'
  });
  
  // Clear badge after 5 seconds
  setTimeout(() => {
    chrome.action.setBadgeText({ text: '' });
  }, 5000);
}

// Show pet action notifications
function showPetActionNotification(event) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon-128.png',
    title: '🐉 Pet Action',
    message: event.message
  });
}

async function handleMessage(request, sender, sendResponse) {
  switch (request.action) {
    case 'getStats':
      const stats = await getDetailedStats();
      sendResponse(stats);
      break;
      
    case 'toggleTracking':
      const enabled = await Privacy.toggleTracking();
      if (!enabled) {
        // Stop tracking current tab
        await recordTimeSpent();
        currentTab = null;
        tabStartTimes.clear();
      } else {
        // Resume tracking
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tabs.length > 0) {
          await handleTabChange(tabs[0]);
        }
      }
      sendResponse({ enabled });
      break;
      
    case 'getPrivacySettings':
      const settings = await Privacy.getPrivacySettings();
      sendResponse(settings);
      break;
      
    case 'updatePrivacySettings':
      await updatePrivacySettings(request.settings);
      sendResponse({ success: true });
      break;
      
    case 'clearData':
      await Privacy.clearAllData();
      sendResponse({ success: true });
      break;
      
    case 'categorizeCurrentDomain':
      if (currentTab && currentTab.domain) {
        await Categorizer.addToCategory(
          currentTab.domain,
          request.category
        );
        sendResponse({ success: true });
      } else {
        sendResponse({ success: false, error: 'No active tab' });
      }
      break;
      
    case 'categorizeDomain':
      if (request.domain && request.category) {
        await Categorizer.addToCategory(
          request.domain,
          request.category
        );
        sendResponse({ success: true });
      } else {
        sendResponse({ success: false, error: 'Domain and category required' });
      }
      break;
      
    case 'getCategoryForUrl':
      if (request.url) {
        const category = await Categorizer.categorizeUrl(request.url);
        sendResponse({ category });
      } else {
        sendResponse({ category: 'neutral' });
      }
      break;
      
    default:
      sendResponse({ error: 'Unknown action' });
  }
}

// Get detailed stats for popup
async function getDetailedStats() {
  const todayStats = await Storage.getTodayStats();
  const categoryStats = await Categorizer.getCategoryStats();
  const privacySettings = await Privacy.getPrivacySettings();
  
  // Calculate productivity score
  const totalTime = todayStats.totalTime || 1;
  const productivityScore = Math.round(
    (todayStats.productiveTime / totalTime) * 100
  ) || 0;
  
  // Get current tab info
  let currentTabInfo = null;
  if (currentTab) {
    const category = await Categorizer.categorizeUrl(currentTab.url);
    currentTabInfo = {
      ...currentTab,
      category,
      timeSpent: tabStartTimes.has(currentTab.id) 
        ? Date.now() - tabStartTimes.get(currentTab.id)
        : 0,
    };
  }
  
  return {
    today: {
      ...todayStats,
      productivityScore,
    },
    categories: categoryStats,
    currentTab: currentTabInfo,
    trackingEnabled: privacySettings.trackingEnabled,
    idleState,
  };
}

// Update privacy settings
async function updatePrivacySettings(settings) {
  if (settings.privacyMode) {
    await Privacy.setPrivacyMode(settings.privacyMode);
  }
  
  if (settings.addToWhitelist) {
    await Privacy.addToWhitelist(settings.addToWhitelist);
  }
  
  if (settings.removeFromWhitelist) {
    await Privacy.removeFromWhitelist(settings.removeFromWhitelist);
  }
  
  if (settings.addToBlacklist) {
    await Privacy.addToBlacklist(settings.addToBlacklist);
  }
  
  if (settings.removeFromBlacklist) {
    await Privacy.removeFromBlacklist(settings.removeFromBlacklist);
  }
  
  if (settings.addToProductive) {
    await Categorizer.addToCategory(settings.addToProductive, 'productive');
  }
  
  if (settings.removeFromProductive) {
    await Categorizer.removeFromCategory(settings.removeFromProductive, 'productive');
  }
  
  if (settings.addToDistracting) {
    await Categorizer.addToCategory(settings.addToDistracting, 'distracting');
  }
  
  if (settings.removeFromDistracting) {
    await Categorizer.removeFromCategory(settings.removeFromDistracting, 'distracting');
  }
}

// Clean up on browser close
chrome.runtime.onSuspend.addListener(async () => {
  await recordTimeSpent();
});
