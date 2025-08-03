// Popup script - handles UI interactions

// DOM elements
const elements = {
  // Header
  toggleBtn: document.getElementById('toggle-tracking'),
  toggleIcon: document.querySelector('.toggle-icon'),
  
  // Current status
  currentTitle: document.getElementById('current-title'),
  currentDomain: document.getElementById('current-domain'),
  currentCategory: document.getElementById('current-category'),
  timeSpent: document.getElementById('time-spent'),
  
  // Quick actions
  markProductive: document.getElementById('mark-productive'),
  markDistracting: document.getElementById('mark-distracting'),
  
  // Stats
  productivityScore: document.getElementById('productivity-score'),
  totalTime: document.getElementById('total-time'),
  tabSwitches: document.getElementById('tab-switches'),
  
  // Productivity bar
  productiveBar: document.getElementById('productive-bar'),
  neutralBar: document.getElementById('neutral-bar'),
  distractingBar: document.getElementById('distracting-bar'),
  
  // Top sites
  topSitesList: document.getElementById('top-sites-list'),
  
  // Footer
  openGame: document.getElementById('open-game'),
  privacySettings: document.getElementById('privacy-settings'),
  clearData: document.getElementById('clear-data'),
  
  // Privacy modal
  privacyModal: document.getElementById('privacy-modal'),
  closePrivacy: document.getElementById('close-privacy'),
  blacklistMode: document.getElementById('blacklist-mode'),
  whitelistMode: document.getElementById('whitelist-mode'),
  blacklistDomains: document.getElementById('blacklist-domains'),
  whitelistDomains: document.getElementById('whitelist-domains'),
  blacklistInput: document.getElementById('blacklist-input'),
  whitelistInput: document.getElementById('whitelist-input'),
  addBlacklist: document.getElementById('add-blacklist'),
  addWhitelist: document.getElementById('add-whitelist'),
};

// State
let currentStats = null;
let privacySettings = null;
let updateInterval = null;

// Initialize popup
async function init() {
  // Always show account section
  const accountSection = document.getElementById('account-section');
  if (accountSection) {
    accountSection.style.display = 'block';
  }
  
  // Load user authentication status
  await loadUserStatus();
  
  // Load initial data
  await loadCurrentTab();
  await loadStats();
  await loadPrivacySettings();
  
  // Set up event listeners
  setupEventListeners();
  
  // Start updating stats every second
  updateInterval = setInterval(async () => {
    await loadCurrentTab();
    await loadStats();
    await loadUserStatus(); // Also update user status for battle info
  }, 1000);
}

// Load user authentication status
async function loadUserStatus() {
  // Try multiple ports to find the running server
  const ports = [3000, 3001, 3002];
  let serverFound = false;
  
  for (const port of ports) {
    try {
      // Try to fetch user data from the API
      const response = await fetch(`http://localhost:${port}/api/user/stats`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        // Add timeout to prevent hanging
        signal: AbortSignal.timeout(2000)
      });
      
      if (response.ok) {
        const data = await response.json();
        serverFound = true;
        
        // Update user info
        const userName = document.getElementById('user-name');
        const userEmail = document.getElementById('user-email');
        if (userName) userName.textContent = data.user?.name || 'Guest';
        if (userEmail) userEmail.textContent = data.user?.email || 'Sign in to save progress';
        
        // Update pet info if user has a pet
        if (data.activePet) {
          const petAvatar = document.getElementById('pet-avatar');
          const petName = document.getElementById('pet-name');
          const petLevel = document.getElementById('pet-level');
          const petHealth = document.getElementById('pet-health');
          
          if (petAvatar) petAvatar.textContent = data.activePet.sprite || '🐉';
          if (petName) {
            // Make pet name editable
            setupEditablePetName(petName, data.activePet.name || 'No Pet', data.activePet.isInBattle);
          }
          if (petLevel) petLevel.textContent = data.activePet.level || '1';
          if (petHealth) {
            // Show actual health instead of happiness
            const healthPercent = Math.round((data.activePet.health / data.activePet.maxHealth) * 100);
            petHealth.textContent = `${healthPercent}`;
          }
        }
        
        // Update game stats
        if (data.gameStats) {
          const monstersDefeated = document.getElementById('monsters-defeated');
          const currentStreak = document.getElementById('current-streak');
          if (monstersDefeated) monstersDefeated.textContent = data.gameStats.monstersDefeated || '0';
          if (currentStreak) currentStreak.textContent = `${data.gameStats.streak || 0} days`;
        }
        
      // Update external services
      updateExternalServices(data.services);
      
      // Update battle status
      updateBattleStatus(data.activePet, data.battleDetails);
        break; // Exit loop if successful
      } else if (response.status === 401) {
        // User not authenticated but server is running
        serverFound = true;
        const userName = document.getElementById('user-name');
        const userEmail = document.getElementById('user-email');
        if (userName) userName.textContent = 'Not Signed In';
        if (userEmail) userEmail.textContent = 'Sign in to save progress';
        break;
      }
    } catch (error) {
      // Continue to next port
      continue;
    }
  }
  
  if (!serverFound) {
    // No server found on any port
    const userName = document.getElementById('user-name');
    const userEmail = document.getElementById('user-email');
    if (userName) userName.textContent = 'Server Offline';
    if (userEmail) userEmail.textContent = 'Start the game server';
  }
}

// Update external services status
function updateExternalServices(services) {
  if (!services) return;
  
  // Update ACI status
  const aciStatus = document.getElementById('aci-status');
  if (aciStatus) {
    aciStatus.textContent = services.aci ? 'Connected' : 'Disconnected';
    aciStatus.className = `service-status ${services.aci ? 'connected' : 'disconnected'}`;
  }
  
  // Update Memories.ai status
  const memoriesStatus = document.getElementById('memories-status');
  if (memoriesStatus) {
    memoriesStatus.textContent = services.memories ? 'Connected' : 'Disconnected';
    memoriesStatus.className = `service-status ${services.memories ? 'connected' : 'disconnected'}`;
  }
  
  // Update Runware status
  const runwareStatus = document.getElementById('runware-status');
  if (runwareStatus) {
    runwareStatus.textContent = services.runware ? 'Connected' : 'Disconnected';
    runwareStatus.className = `service-status ${services.runware ? 'connected' : 'disconnected'}`;
  }
}

// Update battle status display
function updateBattleStatus(pet, battleDetails) {
  const battleSection = document.getElementById('battle-status-section');
  
  if (!battleSection) return;
  
  if (pet && pet.isInBattle && battleDetails) {
    // Show battle section
    battleSection.style.display = 'block';
    
    // Update monster info
    const monsterEmoji = document.getElementById('battle-monster-emoji');
    const monsterName = document.getElementById('battle-monster-name');
    const monsterSite = document.getElementById('battle-monster-site');
    const monsterHealthBar = document.getElementById('monster-health-bar');
    const monsterHealthText = document.getElementById('monster-health-text');
    
    if (monsterEmoji) {
      monsterEmoji.textContent = getMonsterEmoji(battleDetails.monsterType);
    }
    if (monsterName) {
      monsterName.textContent = battleDetails.monsterType || 'Unknown Monster';
    }
    if (monsterSite) {
      monsterSite.textContent = battleDetails.currentSite || 'Unknown Site';
    }
    if (monsterHealthBar) {
      monsterHealthBar.style.width = `${battleDetails.monsterHealth || 0}%`;
    }
    if (monsterHealthText) {
      monsterHealthText.textContent = `${Math.round(battleDetails.monsterHealth || 0)}%`;
    }
    
    // Update pet info
    const petEmoji = document.getElementById('battle-pet-emoji');
    const petName = document.getElementById('battle-pet-name');
    const petLevel = document.getElementById('battle-pet-level');
    const petHealthBar = document.getElementById('pet-health-bar');
    const petHealthText = document.getElementById('pet-health-text');
    
    if (petEmoji) {
      petEmoji.textContent = pet.sprite || '🐉';
    }
    if (petName) {
      petName.textContent = pet.name || 'Your Pet';
    }
    if (petLevel) {
      petLevel.textContent = `Level ${pet.level || 1}`;
    }
    if (petHealthBar && pet.health && pet.maxHealth) {
      const healthPercent = (pet.health / pet.maxHealth) * 100;
      petHealthBar.style.width = `${healthPercent}%`;
      if (petHealthText) {
        petHealthText.textContent = `${Math.round(healthPercent)}%`;
      }
    }
    
    // Update battle duration
    const battleDuration = document.getElementById('battle-duration');
    if (battleDuration && battleDetails.battleDuration) {
      battleDuration.textContent = formatBattleDuration(battleDetails.battleDuration);
    }
  } else {
    // Hide battle section
    battleSection.style.display = 'none';
  }
}

// Get monster emoji based on type
function getMonsterEmoji(monsterType) {
  const emojiMap = {
    'Scroll Demon': '👹',
    'Video Vortex': '🌪️',
    'Game Goblin': '👾',
    'Chaos Crawler': '🐛',
    'Thumb Thief': '📱'
  };
  return emojiMap[monsterType] || '👹';
}

// Format battle duration
function formatBattleDuration(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  
  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
}

// Load current tab info
async function loadCurrentTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      const domain = new URL(tab.url).hostname.replace('www.', '');
      elements.currentTitle.textContent = tab.title || 'Unknown';
      elements.currentDomain.textContent = domain;
      
      // Update category based on URL
      const category = await getCategoryForUrl(tab.url);
      const categoryBadge = elements.currentCategory.querySelector('.category-badge');
      if (categoryBadge) {
        categoryBadge.textContent = formatCategory(category);
        categoryBadge.className = `category-badge ${category}`;
      }
    }
  } catch (error) {
    console.error('Failed to load current tab:', error);
    elements.currentTitle.textContent = 'Unable to load';
    elements.currentDomain.textContent = 'Check permissions';
  }
}

// Get category for URL
async function getCategoryForUrl(url) {
  try {
    const response = await chrome.runtime.sendMessage({ 
      action: 'getCategoryForUrl',
      url: url 
    });
    return response?.category || 'neutral';
  } catch (error) {
    return 'neutral';
  }
}

// Load stats from background
async function loadStats() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'getStats' });
    if (response) {
      currentStats = response;
      updateUI();
    }
  } catch (error) {
    console.error('Failed to load stats:', error);
  }
}

// Load privacy settings
async function loadPrivacySettings() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'getPrivacySettings' });
    if (response) {
      privacySettings = response;
      updatePrivacyUI();
    }
  } catch (error) {
    console.error('Failed to load privacy settings:', error);
  }
}

// Update UI with current stats
function updateUI() {
  if (!currentStats) {
    // Set default values if no stats
    elements.productivityScore.textContent = '0%';
    elements.totalTime.textContent = '0h 0m';
    elements.tabSwitches.textContent = '0';
    elements.timeSpent.textContent = '0:00';
    
    // Update game stats
    const monstersDefeated = document.getElementById('monsters-defeated');
    const currentStreak = document.getElementById('current-streak');
    if (monstersDefeated) monstersDefeated.textContent = '0';
    if (currentStreak) currentStreak.textContent = '0 days';
    
    return;
  }
  
  // Update tracking toggle
  const isTracking = currentStats.trackingEnabled !== false;
  elements.toggleBtn.classList.toggle('paused', !isTracking);
  elements.toggleIcon.textContent = isTracking ? '⏸️' : '▶️';
  
  // Update current site info
  if (currentStats.currentTab) {
    // Update time spent
    elements.timeSpent.textContent = formatTime(currentStats.currentTab.timeSpent || 0);
  } else {
    elements.timeSpent.textContent = '0:00';
  }
  
  // Update stats
  elements.productivityScore.textContent = `${currentStats.today?.productivityScore || 0}%`;
  elements.totalTime.textContent = formatDuration(currentStats.today?.totalTime || 0);
  elements.tabSwitches.textContent = currentStats.today?.tabSwitches || 0;
  
  // Game stats are now updated in loadUserStatus()
  
  // Update productivity bar
  updateProductivityBar();
  
  // Update top sites
  updateTopSites();
  
  // Update extension status
  updateExtensionStatus();
}

// Update extension status
function updateExtensionStatus() {
  const version = document.getElementById('extension-version');
  const trackingMode = document.getElementById('tracking-mode');
  const sitesTracked = document.getElementById('sites-tracked');
  
  if (version) version.textContent = chrome.runtime.getManifest().version;
  if (trackingMode) trackingMode.textContent = privacySettings?.privacyMode || 'Blacklist';
  if (sitesTracked) {
    const totalSites = Object.keys(currentStats?.today?.domains || {}).length;
    sitesTracked.textContent = totalSites;
  }
}

// Update productivity bar
function updateProductivityBar() {
  if (!currentStats || !currentStats.today) {
    elements.productiveBar.style.width = '0%';
    elements.neutralBar.style.width = '100%';
    elements.distractingBar.style.width = '0%';
    return;
  }
  
  const total = currentStats.today.totalTime || 1;
  const productive = ((currentStats.today.productiveTime || 0) / total) * 100;
  const distracting = ((currentStats.today.distractingTime || 0) / total) * 100;
  const neutral = 100 - productive - distracting;
  
  elements.productiveBar.style.width = `${Math.max(0, productive)}%`;
  elements.neutralBar.style.width = `${Math.max(0, neutral)}%`;
  elements.distractingBar.style.width = `${Math.max(0, distracting)}%`;
}

// Update top sites list
function updateTopSites() {
  const topSites = getTopSites();
  
  if (topSites.length === 0) {
    elements.topSitesList.innerHTML = '<div class="site-item"><span class="site-name">No sites tracked yet</span></div>';
    return;
  }
  
  elements.topSitesList.innerHTML = topSites
    .slice(0, 5)
    .map(site => `
      <div class="site-item">
        <span class="site-name">${site.domain}</span>
        <span class="site-time">${formatDuration(site.time)}</span>
      </div>
    `)
    .join('');
}

// Get top sites from stats
function getTopSites() {
  const sites = [];
  
  if (currentStats && currentStats.today && currentStats.today.domains) {
    Object.entries(currentStats.today.domains).forEach(([domain, time]) => {
      sites.push({ domain, time });
    });
  }
  
  return sites.sort((a, b) => b.time - a.time);
}

// Update privacy UI
function updatePrivacyUI() {
  if (!privacySettings) return;
  
  // Set privacy mode
  if (privacySettings.privacyMode === 'whitelist') {
    elements.whitelistMode.checked = true;
  } else {
    elements.blacklistMode.checked = true;
  }
  
  // Update domain lists
  updateDomainList(elements.blacklistDomains, privacySettings.blacklist || [], 'blacklist');
  updateDomainList(elements.whitelistDomains, privacySettings.whitelist || [], 'whitelist');
  
  // Update productive/distracting domains
  const productiveDomains = document.getElementById('productive-domains');
  const distractingDomains = document.getElementById('distracting-domains');
  
  if (productiveDomains) {
    updateDomainList(productiveDomains, privacySettings.productiveDomains || [], 'productive');
  }
  if (distractingDomains) {
    updateDomainList(distractingDomains, privacySettings.distractingDomains || [], 'distracting');
  }
}

// Update domain list
function updateDomainList(container, domains, type) {
  container.innerHTML = domains
    .map(domain => `
      <div class="domain-item">
        <span>${domain}</span>
        <button data-domain="${domain}" data-type="${type}">×</button>
      </div>
    `)
    .join('');
  
  // Add click handlers for remove buttons
  container.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      const domain = btn.dataset.domain;
      const listType = btn.dataset.type;
      removeDomain(domain, listType);
    });
  });
}

// Set up event listeners
function setupEventListeners() {
  // Toggle tracking
  elements.toggleBtn.addEventListener('click', toggleTracking);
  
  // Quick actions
  elements.markProductive.addEventListener('click', () => categorizeCurrentSite('productive'));
  elements.markDistracting.addEventListener('click', () => categorizeCurrentSite('distracting'));
  
  // Footer actions
  elements.openGame.addEventListener('click', openGame);
  elements.privacySettings.addEventListener('click', showPrivacyModal);
  elements.clearData.addEventListener('click', clearAllData);
  
  // Privacy modal
  elements.closePrivacy.addEventListener('click', hidePrivacyModal);
  elements.blacklistMode.addEventListener('change', updatePrivacyMode);
  elements.whitelistMode.addEventListener('change', updatePrivacyMode);
  elements.addBlacklist.addEventListener('click', () => addDomain('blacklist'));
  elements.addWhitelist.addEventListener('click', () => addDomain('whitelist'));
  
  // Additional domain buttons
  const addProductive = document.getElementById('add-productive');
  const addDistracting = document.getElementById('add-distracting');
  if (addProductive) {
    addProductive.addEventListener('click', () => addDomain('productive'));
  }
  if (addDistracting) {
    addDistracting.addEventListener('click', () => addDomain('distracting'));
  }

  // Quick pet action buttons
  const feedPetBtn = document.getElementById('feed-pet');
  const battleNowBtn = document.getElementById('battle-now');
  const pauseTrackingBtn = document.getElementById('pause-tracking');
  
  if (feedPetBtn) {
    feedPetBtn.addEventListener('click', feedPet);
  }
  if (battleNowBtn) {
    battleNowBtn.addEventListener('click', forceBattle);
  }
  if (pauseTrackingBtn) {
    pauseTrackingBtn.addEventListener('click', pauseTrackingTemporary);
  }

  // Focus timer controls
  const timerStart = document.getElementById('timer-start');
  const timerPause = document.getElementById('timer-pause');
  const timerReset = document.getElementById('timer-reset');
  
  if (timerStart) {
    timerStart.addEventListener('click', startFocusTimer);
  }
  if (timerPause) {
    timerPause.addEventListener('click', pauseFocusTimer);
  }
  if (timerReset) {
    timerReset.addEventListener('click', resetFocusTimer);
  }

  // Export data button
  const exportCsv = document.getElementById('export-csv');
  if (exportCsv) {
    exportCsv.addEventListener('click', exportDataToCsv);
  }

  // Sound toggle
  const soundToggle = document.getElementById('sound-toggle');
  if (soundToggle) {
    soundToggle.addEventListener('click', toggleSound);
  }

  // Compact mode toggle
  const compactMode = document.getElementById('compact-mode');
  if (compactMode) {
    compactMode.addEventListener('click', toggleCompactMode);
  }
  
  // Enter key for domain inputs
  elements.blacklistInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addDomain('blacklist');
  });
  elements.whitelistInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addDomain('whitelist');
  });
  
  // Settings button
  const settingsBtn = document.getElementById('open-settings');
  if (settingsBtn) {
    settingsBtn.addEventListener('click', () => {
      chrome.tabs.create({ url: 'http://localhost:3000/settings' });
      window.close();
    });
  }
  
  // Help link
  const helpLink = document.getElementById('help-link');
  if (helpLink) {
    helpLink.addEventListener('click', (e) => {
      e.preventDefault();
      chrome.tabs.create({ url: 'http://localhost:3000/help' });
    });
  }
}

// Toggle tracking
async function toggleTracking() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'toggleTracking' });
    if (response) {
      // Update button immediately for better UX
      const isTracking = response.enabled;
      elements.toggleBtn.classList.toggle('paused', !isTracking);
      elements.toggleIcon.textContent = isTracking ? '⏸️' : '▶️';
      
      // Reload stats to reflect the change
      await loadStats();
    }
  } catch (error) {
    console.error('Failed to toggle tracking:', error);
  }
}

// Categorize current site
async function categorizeCurrentSite(category) {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url) {
      console.error('No active tab found');
      return;
    }
    
    const domain = new URL(tab.url).hostname.replace('www.', '');
    
    const response = await chrome.runtime.sendMessage({
      action: 'categorizeDomain',
      domain: domain,
      category: category,
    });
    
    if (response && response.success) {
      // Show feedback
      const btn = category === 'productive' 
        ? elements.markProductive 
        : elements.markDistracting;
      
      // Store original styles
      const originalBg = btn.style.background;
      const originalColor = btn.style.color;
      
      // Apply feedback styles
      btn.style.background = category === 'productive' 
        ? 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)' 
        : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
      btn.textContent = '✓ Done';
      
      setTimeout(() => {
        btn.style.background = originalBg;
        btn.style.color = originalColor;
        btn.innerHTML = category === 'productive' 
          ? '<span>✅</span> Productive'
          : '<span>🚫</span> Distracting';
      }, 1500);
      
      // Reload stats
      await loadStats();
      await loadCurrentTab();
    }
  } catch (error) {
    console.error('Failed to categorize site:', error);
  }
}

// Open game
function openGame() {
  // Try to open the game on the most common ports
  chrome.tabs.create({ url: 'http://localhost:3000' });
  window.close();
}

// Show privacy modal
function showPrivacyModal() {
  elements.privacyModal.classList.remove('hidden');
}

// Hide privacy modal
function hidePrivacyModal() {
  elements.privacyModal.classList.add('hidden');
}

// Update privacy mode
async function updatePrivacyMode() {
  const mode = elements.whitelistMode.checked ? 'whitelist' : 'blacklist';
  
  try {
    await chrome.runtime.sendMessage({
      action: 'updatePrivacySettings',
      settings: { privacyMode: mode },
    });
    
    await loadPrivacySettings();
  } catch (error) {
    console.error('Failed to update privacy mode:', error);
  }
}

// Add domain to list
async function addDomain(type) {
  let input;
  switch(type) {
    case 'blacklist':
      input = elements.blacklistInput;
      break;
    case 'whitelist':
      input = elements.whitelistInput;
      break;
    case 'productive':
      input = document.getElementById('productive-input');
      break;
    case 'distracting':
      input = document.getElementById('distracting-input');
      break;
    default:
      return;
  }
  
  if (!input) return;
  
  const domain = input.value.trim().toLowerCase();
  if (!domain) return;
  
  try {
    const capitalizedType = type.charAt(0).toUpperCase() + type.slice(1);
    await chrome.runtime.sendMessage({
      action: 'updatePrivacySettings',
      settings: {
        [`addTo${capitalizedType}`]: domain,
      },
    });
    
    input.value = '';
    await loadPrivacySettings();
  } catch (error) {
    console.error('Failed to add domain:', error);
  }
}

// Remove domain from list
async function removeDomain(domain, type) {
  try {
    await chrome.runtime.sendMessage({
      action: 'updatePrivacySettings',
      settings: {
        [`removeFrom${type.charAt(0).toUpperCase() + type.slice(1)}`]: domain,
      },
    });
    
    await loadPrivacySettings();
  } catch (error) {
    console.error('Failed to remove domain:', error);
  }
}

// Clear all data
async function clearAllData() {
  if (!confirm('Are you sure you want to clear all tracking data? This cannot be undone.')) {
    return;
  }
  
  try {
    await chrome.runtime.sendMessage({ action: 'clearData' });
    await loadStats();
    
    // Show feedback
    elements.clearData.textContent = '✓ Cleared';
    setTimeout(() => {
      elements.clearData.innerHTML = '🗑️ Clear Data';
    }, 2000);
  } catch (error) {
    console.error('Failed to clear data:', error);
  }
}

// Format time (milliseconds to mm:ss)
function formatTime(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

// Format duration (milliseconds to human readable)
function formatDuration(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  
  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  } else if (minutes > 0) {
    return `${minutes}m`;
  } else {
    return `${seconds}s`;
  }
}

// Format category name
function formatCategory(category) {
  if (!category) return 'Unknown';
  return category.charAt(0).toUpperCase() + category.slice(1);
}

// Clean up on unload
window.addEventListener('unload', () => {
  if (updateInterval) {
    clearInterval(updateInterval);
  }
});

// Quick pet action functions
async function feedPet() {
  try {
    const response = await fetch('http://localhost:3000/api/pets/feed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    
    if (response.ok) {
      const feedPetBtn = document.getElementById('feed-pet');
      if (feedPetBtn) {
        feedPetBtn.textContent = '✓ Fed!';
        setTimeout(() => {
          feedPetBtn.innerHTML = '🍖 Feed Pet';
        }, 2000);
      }
      
      // Show notification
      showNotification('🍖 Pet fed! Happiness increased!');
      
      // Reload user status to update pet info
      await loadUserStatus();
    }
  } catch (error) {
    console.error('Failed to feed pet:', error);
    showNotification('❌ Failed to feed pet. Is the game running?');
  }
}

async function forceBattle() {
  try {
    const response = await fetch('http://localhost:3000/api/activity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'force_battle',
        url: 'https://youtube.com/demo',
        productivity: 10
      })
    });
    
    if (response.ok) {
      const battleBtn = document.getElementById('battle-now');
      if (battleBtn) {
        battleBtn.textContent = '⚔️ Battle Started!';
        setTimeout(() => {
          battleBtn.innerHTML = '⚔️ Battle Now';
        }, 2000);
      }
      
      showNotification('⚔️ Demo battle started! Be productive to help your pet!');
      await loadUserStatus();
    }
  } catch (error) {
    console.error('Failed to start battle:', error);
    showNotification('❌ Failed to start battle. Is the game running?');
  }
}

async function pauseTrackingTemporary() {
  try {
    const response = await chrome.runtime.sendMessage({ 
      action: 'pauseTracking', 
      duration: 15 * 60 * 1000 // 15 minutes
    });
    
    if (response) {
      const pauseBtn = document.getElementById('pause-tracking');
      if (pauseBtn) {
        pauseBtn.textContent = '✓ Paused 15min';
        setTimeout(() => {
          pauseBtn.innerHTML = '⏸️ Pause 15min';
        }, 2000);
      }
      
      showNotification('⏸️ Tracking paused for 15 minutes');
    }
  } catch (error) {
    console.error('Failed to pause tracking:', error);
  }
}

// Focus timer functions
let focusTimer = null;
let focusTimeLeft = 25 * 60; // 25 minutes in seconds
let isTimerRunning = false;

function startFocusTimer() {
  if (isTimerRunning) return;
  
  isTimerRunning = true;
  const timerStart = document.getElementById('timer-start');
  const timerPause = document.getElementById('timer-pause');
  
  if (timerStart) timerStart.style.display = 'none';
  if (timerPause) timerPause.style.display = 'inline-block';
  
  focusTimer = setInterval(() => {
    focusTimeLeft--;
    updateTimerDisplay();
    
    if (focusTimeLeft <= 0) {
      completeFocusSession();
    }
  }, 1000);
  
  showNotification('🍅 Focus session started!');
}

function pauseFocusTimer() {
  if (!isTimerRunning) return;
  
  isTimerRunning = false;
  clearInterval(focusTimer);
  
  const timerStart = document.getElementById('timer-start');
  const timerPause = document.getElementById('timer-pause');
  
  if (timerStart) timerStart.style.display = 'inline-block';
  if (timerPause) timerPause.style.display = 'none';
  
  showNotification('⏸️ Focus session paused');
}

function resetFocusTimer() {
  isTimerRunning = false;
  clearInterval(focusTimer);
  
  const duration = document.getElementById('timer-duration');
  focusTimeLeft = (duration ? parseInt(duration.value) : 25) * 60;
  
  const timerStart = document.getElementById('timer-start');
  const timerPause = document.getElementById('timer-pause');
  
  if (timerStart) timerStart.style.display = 'inline-block';
  if (timerPause) timerPause.style.display = 'none';
  
  updateTimerDisplay();
  showNotification('🔄 Timer reset');
}

function updateTimerDisplay() {
  const minutes = Math.floor(focusTimeLeft / 60);
  const seconds = focusTimeLeft % 60;
  const display = `${minutes}:${seconds.toString().padStart(2, '0')}`;
  
  const timerTime = document.getElementById('timer-time');
  if (timerTime) {
    timerTime.textContent = display;
  }
}

function completeFocusSession() {
  isTimerRunning = false;
  clearInterval(focusTimer);
  
  const timerStart = document.getElementById('timer-start');
  const timerPause = document.getElementById('timer-pause');
  
  if (timerStart) timerStart.style.display = 'inline-block';
  if (timerPause) timerPause.style.display = 'none';
  
  showNotification('🎉 Focus session completed! Great work!');
  
  // Reset timer
  resetFocusTimer();
  
  // Trigger productive activity
  fetch('http://localhost:3000/api/activity', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'focus_session_complete',
      productivity: 95,
      duration: (document.getElementById('timer-duration')?.value || 25) * 60 * 1000
    })
  }).catch(console.error);
}

// Export data function
async function exportDataToCsv() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'exportData' });
    if (response && response.data) {
      const csvContent = convertToCSV(response.data);
      downloadCSV(csvContent, 'procrastination-data.csv');
      
      const exportBtn = document.getElementById('export-csv');
      if (exportBtn) {
        exportBtn.textContent = '✓ Downloaded';
        setTimeout(() => {
          exportBtn.innerHTML = '📄 Download CSV';
        }, 2000);
      }
    }
  } catch (error) {
    console.error('Failed to export data:', error);
    showNotification('❌ Failed to export data');
  }
}

function convertToCSV(data) {
  const headers = ['Date', 'Domain', 'Time Spent (minutes)', 'Category', 'Productivity Score'];
  const rows = [headers.join(',')];
  
  if (data.activities) {
    data.activities.forEach(activity => {
      const row = [
        new Date(activity.timestamp).toLocaleDateString(),
        activity.domain || 'Unknown',
        Math.round((activity.timeSpent || 0) / 60000), // Convert to minutes
        activity.category || 'neutral',
        activity.productivityScore || 0
      ];
      rows.push(row.join(','));
    });
  }
  
  return rows.join('\n');
}

function downloadCSV(content, filename) {
  const blob = new Blob([content], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Sound toggle function
function toggleSound() {
  const soundToggle = document.getElementById('sound-toggle');
  const isEnabled = localStorage.getItem('soundEnabled') !== 'false';
  const newState = !isEnabled;
  
  localStorage.setItem('soundEnabled', newState.toString());
  
  if (soundToggle) {
    soundToggle.textContent = newState ? '🔊' : '🔇';
  }
  
  // Send message to background script
  chrome.runtime.sendMessage({ 
    action: 'toggleSound', 
    enabled: newState 
  }).catch(console.error);
  
  showNotification(newState ? '🔊 Sound enabled' : '🔇 Sound disabled');
}

// Compact mode toggle
function toggleCompactMode() {
  const container = document.querySelector('.container');
  const compactBtn = document.getElementById('compact-mode');
  
  if (container) {
    container.classList.toggle('compact-mode');
    const isCompact = container.classList.contains('compact-mode');
    
    localStorage.setItem('compactMode', isCompact.toString());
    
    if (compactBtn) {
      compactBtn.textContent = isCompact ? '📱' : '🖥️';
    }
    
    showNotification(isCompact ? '📱 Compact mode enabled' : '🖥️ Full mode enabled');
  }
}

// Notification function
function showNotification(message) {
  // Try to use browser notifications first
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('Procrastination Monster Tamer', {
      body: message,
      icon: chrome.runtime.getURL('icons/icon-48.png')
    });
  } else {
    // Fallback to in-popup notification
    const notification = document.createElement('div');
    notification.className = 'popup-notification';
    notification.textContent = message;
    notification.style.cssText = `
      position: fixed;
      top: 10px;
      right: 10px;
      background: #4f46e5;
      color: white;
      padding: 10px 15px;
      border-radius: 8px;
      z-index: 1000;
      font-size: 14px;
      max-width: 250px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 3000);
  }
}

// Setup editable pet name functionality
function setupEditablePetName(element, petName, isInBattle) {
  if (!element) return;
  
  // Don't make editable during battle
  if (isInBattle) {
    element.textContent = `${petName} - ⚔️ Battling`;
    element.style.cursor = 'default';
    return;
  }
  
  // Clear existing content and setup editable display
  element.innerHTML = '';
  element.style.cursor = 'pointer';
  element.title = 'Click to edit pet name';
  
  // Create display elements
  const nameSpan = document.createElement('span');
  nameSpan.textContent = petName;
  nameSpan.className = 'pet-name-display';
  
  const editIcon = document.createElement('span');
  editIcon.textContent = ' ✏️';
  editIcon.className = 'pet-name-edit-icon';
  editIcon.style.opacity = '0.6';
  editIcon.style.fontSize = '0.8em';
  
  element.appendChild(nameSpan);
  element.appendChild(editIcon);
  
  // Add hover effect
  element.addEventListener('mouseenter', () => {
    editIcon.style.opacity = '1';
    nameSpan.style.color = '#8b5cf6';
  });
  
  element.addEventListener('mouseleave', () => {
    editIcon.style.opacity = '0.6';
    nameSpan.style.color = '';
  });
  
  // Add click handler for editing
  element.addEventListener('click', () => startPetNameEdit(element, petName));
}

function startPetNameEdit(element, currentName) {
  // Create input element
  const input = document.createElement('input');
  input.type = 'text';
  input.value = currentName;
  input.className = 'pet-name-input';
  input.style.cssText = `
    background: #374151;
    border: 1px solid #6b7280;
    color: white;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 12px;
    width: 100px;
    outline: none;
  `;
  
  // Create save/cancel buttons
  const buttonContainer = document.createElement('div');
  buttonContainer.style.cssText = 'display: inline-flex; gap: 4px; margin-left: 4px;';
  
  const saveBtn = document.createElement('button');
  saveBtn.textContent = '✓';
  saveBtn.style.cssText = `
    background: #10b981;
    border: none;
    color: white;
    padding: 2px 6px;
    border-radius: 3px;
    cursor: pointer;
    font-size: 10px;
  `;
  
  const cancelBtn = document.createElement('button');
  cancelBtn.textContent = '✕';
  cancelBtn.style.cssText = `
    background: #ef4444;
    border: none;
    color: white;
    padding: 2px 6px;
    border-radius: 3px;
    cursor: pointer;
    font-size: 10px;
  `;
  
  buttonContainer.appendChild(saveBtn);
  buttonContainer.appendChild(cancelBtn);
  
  // Replace element content
  element.innerHTML = '';
  element.appendChild(input);
  element.appendChild(buttonContainer);
  
  // Focus and select input
  input.focus();
  input.select();
  
  // Save function
  const saveName = async () => {
    const newName = input.value.trim();
    if (newName && newName !== currentName) {
      // Validate name
      if (newName.length > 20) {
        showNotification('❌ Pet name must be 20 characters or less');
        return;
      }
      
      if (!/^[a-zA-Z0-9\s\-_]+$/.test(newName)) {
        showNotification('❌ Pet name can only contain letters, numbers, spaces, hyphens, and underscores');
        return;
      }
      
      try {
        // Send rename request to server
        const response = await fetch('http://localhost:3000/api/pets/rename', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: newName })
        });
        
        if (response.ok) {
          showNotification(`🐾 Pet renamed to ${newName}!`);
          // Reload user status to update pet info everywhere
          await loadUserStatus();
        } else {
          showNotification('❌ Failed to rename pet. Is the game running?');
          setupEditablePetName(element, currentName, false);
        }
      } catch (error) {
        console.error('Failed to rename pet:', error);
        showNotification('❌ Failed to rename pet. Is the game running?');
        setupEditablePetName(element, currentName, false);
      }
    } else {
      // No change, restore original
      setupEditablePetName(element, currentName, false);
    }
  };
  
  // Cancel function
  const cancelEdit = () => {
    setupEditablePetName(element, currentName, false);
  };
  
  // Event listeners
  saveBtn.addEventListener('click', saveName);
  cancelBtn.addEventListener('click', cancelEdit);
  
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      saveName();
    } else if (e.key === 'Escape') {
      cancelEdit();
    }
  });
  
  input.addEventListener('blur', () => {
    // Small delay to allow button clicks
    setTimeout(() => {
      if (document.activeElement !== saveBtn && document.activeElement !== cancelBtn) {
        saveName();
      }
    }, 150);
  });
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', init);
