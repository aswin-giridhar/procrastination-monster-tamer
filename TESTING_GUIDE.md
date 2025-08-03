# Testing the Browser Extension

## Quick Test Steps

### 1. Verify Extension is Installed
- Click the extension icon in Chrome toolbar
- You should see the popup with tracking stats

### 2. Test Real-Time Tracking
1. Open http://localhost:3000/test in a new tab
2. You should see "Extension Connected!" if everything is working
3. Browse different websites in other tabs:
   - **Productive sites**: GitHub, Stack Overflow, documentation
   - **Distracting sites**: YouTube, Reddit, Twitter/X
4. Watch the test page update in real-time with:
   - Current tab information
   - Productivity score changes
   - Tab count and categories

### 3. Test Monster Spawning
1. Go to the main game at http://localhost:3000
2. Browse distracting sites for 30+ seconds
3. A monster should spawn automatically!
4. Switch to productive sites
5. Your pet should attack the monster

### 4. Test Extension Features
- **Pause/Resume**: Click the pause button in extension popup
- **Categorize Sites**: Use the ✅/🚫 buttons to mark sites
- **Privacy Settings**: Click 🔒 to manage tracked domains
- **View Stats**: Check productivity score and time tracking

## What to Look For

### In the Extension Popup:
- ✅ Current site name and domain
- ✅ Time spent on current site (updates every second)
- ✅ Productivity score percentage
- ✅ Total browsing time
- ✅ Tab switch count
- ✅ Top 5 visited sites with time spent

### In the Game:
- ✅ Real-time activity updates in the tracker panel
- ✅ Monsters spawning when procrastinating
- ✅ Pet attacking monsters when productive
- ✅ Productivity score matching extension data

## Troubleshooting

### Extension Not Connecting:
1. Reload the extension in chrome://extensions/
2. Make sure the app is running on http://localhost:3000
3. Check browser console for errors (F12)

### No Monsters Spawning:
1. Ensure you're on a "distracting" site
2. Wait at least 30 seconds for data sync
3. Check if tracking is enabled (not paused)

### Data Not Updating:
1. Refresh the game page
2. Check the test page at /test for raw data
3. Clear extension data and try again

## Demo Scenarios

### Scenario 1: Productivity Battle
1. Open multiple productive tabs (GitHub, docs)
2. Watch productivity score increase
3. Open YouTube or Reddit
4. See monster spawn
5. Close distracting tabs
6. Watch pet defeat monster

### Scenario 2: Tab Management
1. Open 10+ tabs of mixed content
2. Switch between tabs rapidly
3. Watch tab switch counter increase
4. See how it affects monster spawning

### Scenario 3: Privacy Testing
1. Add a domain to blacklist
2. Visit that domain
3. Verify it's not being tracked
4. Switch to whitelist mode
5. Only whitelisted sites should be tracked
