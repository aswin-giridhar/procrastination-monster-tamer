// Content script - runs on web pages
// Used for page-specific tracking and notifications

// Track time spent on page
let pageStartTime = Date.now();
let isPageVisible = !document.hidden;

// Listen for visibility changes
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    // Page became hidden
    if (isPageVisible) {
      recordPageTime();
      isPageVisible = false;
    }
  } else {
    // Page became visible
    if (!isPageVisible) {
      pageStartTime = Date.now();
      isPageVisible = true;
    }
  }
});

// Record time spent on page
function recordPageTime() {
  const timeSpent = Date.now() - pageStartTime;
  
  // Send to background script
  chrome.runtime.sendMessage({
    action: 'pageTimeUpdate',
    url: window.location.href,
    timeSpent: timeSpent,
  });
}

// Listen for page unload
window.addEventListener('beforeunload', () => {
  if (isPageVisible) {
    recordPageTime();
  }
});

// Inject productivity reminder (optional feature)
function injectProductivityReminder() {
  // Check if we should show reminders on this domain
  chrome.runtime.sendMessage(
    { action: 'shouldShowReminder', url: window.location.href },
    (response) => {
      if (response && response.shouldShow) {
        showReminder(response.message);
      }
    }
  );
}

// Show productivity reminder
function showReminder(message) {
  const reminder = document.createElement('div');
  reminder.id = 'procrastination-monster-reminder';
  reminder.innerHTML = `
    <div style="
      position: fixed;
      top: 20px;
      right: 20px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 16px 24px;
      border-radius: 8px;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      z-index: 999999;
      max-width: 300px;
      animation: slideIn 0.3s ease-out;
    ">
      <div style="display: flex; align-items: center; gap: 12px;">
        <div style="font-size: 24px;">👹</div>
        <div>
          <div style="font-weight: bold; margin-bottom: 4px;">Monster Alert!</div>
          <div>${message}</div>
        </div>
      </div>
      <button id="dismiss-reminder" style="
        position: absolute;
        top: 8px;
        right: 8px;
        background: none;
        border: none;
        color: white;
        cursor: pointer;
        font-size: 18px;
        padding: 0;
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: 0.8;
        transition: opacity 0.2s;
      ">×</button>
    </div>
    <style>
      @keyframes slideIn {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
      #dismiss-reminder:hover {
        opacity: 1;
      }
    </style>
  `;
  
  document.body.appendChild(reminder);
  
  // Auto-dismiss after 10 seconds
  setTimeout(() => {
    reminder.remove();
  }, 10000);
  
  // Manual dismiss
  document.getElementById('dismiss-reminder').addEventListener('click', () => {
    reminder.remove();
  });
}

// Check for productivity reminders periodically
setInterval(() => {
  if (isPageVisible) {
    injectProductivityReminder();
  }
}, 300000); // Every 5 minutes

// Listen for messages from extension
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.action) {
    case 'ping':
      // Used to check if content script is loaded
      sendResponse({ status: 'ready' });
      break;
      
    case 'showNotification':
      showReminder(request.message);
      sendResponse({ shown: true });
      break;
      
    case 'getPageInfo':
      sendResponse({
        url: window.location.href,
        title: document.title,
        timeOnPage: Date.now() - pageStartTime,
        isVisible: isPageVisible,
      });
      break;
  }
});

// Track specific user interactions (for learning patterns)
let lastInteractionTime = Date.now();

// Track mouse movement
let mouseMoveTimeout;
document.addEventListener('mousemove', () => {
  clearTimeout(mouseMoveTimeout);
  mouseMoveTimeout = setTimeout(() => {
    lastInteractionTime = Date.now();
  }, 100);
});

// Track clicks
document.addEventListener('click', () => {
  lastInteractionTime = Date.now();
});

// Track scrolling
let scrollTimeout;
document.addEventListener('scroll', () => {
  clearTimeout(scrollTimeout);
  scrollTimeout = setTimeout(() => {
    lastInteractionTime = Date.now();
  }, 100);
});

// Track keyboard input
document.addEventListener('keypress', () => {
  lastInteractionTime = Date.now();
});

// Send interaction data periodically
setInterval(() => {
  if (isPageVisible) {
    const timeSinceInteraction = Date.now() - lastInteractionTime;
    
    chrome.runtime.sendMessage({
      action: 'interactionUpdate',
      url: window.location.href,
      isActive: timeSinceInteraction < 30000, // Active if interaction within 30 seconds
      timeSinceInteraction: timeSinceInteraction,
    });
  }
}, 60000); // Every minute

// Initialize
console.log('🎮 Procrastination Monster Tracker active on this page');
