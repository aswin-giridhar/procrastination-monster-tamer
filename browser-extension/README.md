# Procrastination Monster Tracker - Browser Extension

This browser extension tracks your browsing activity in real-time and sends data to the Procrastination Monster Tamer game to help you fight procrastination monsters!

## Features

- 🔍 **Real-time Tab Tracking**: Monitors active tabs and time spent on each domain
- 📊 **Smart Categorization**: Automatically categorizes sites as productive, distracting, or neutral
- 🔒 **Privacy Controls**: Whitelist/blacklist modes, pause tracking, and data clearing
- 📈 **Productivity Analytics**: Track your productivity score and browsing patterns
- 🎮 **Game Integration**: Sends data to spawn monsters based on your procrastination

## Installation

### For Development

1. **Generate Icons** (one-time setup):
   - Open `browser-extension/icons/generate-icons.html` in a browser
   - Right-click each canvas and save as PNG with the specified filename

2. **Load Extension in Chrome**:
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top right)
   - Click "Load unpacked"
   - Select the `browser-extension` folder

3. **Start the Game**:
   - Make sure the Next.js app is running (`npm run dev`)
   - The extension will automatically connect to `http://localhost:3000`

### For Production

1. Update the API endpoint in `background.js`:
   ```javascript
   const API_ENDPOINT = 'https://your-deployed-app.vercel.app/api/activity';
   ```

2. Package the extension:
   - In Chrome extensions page, click "Pack extension"
   - Select the `browser-extension` directory
   - Chrome will create a `.crx` file

## Usage

### Extension Popup

Click the extension icon to see:
- Current site tracking status
- Today's productivity score
- Quick categorization buttons
- Top visited sites
- Privacy settings

### Privacy Controls

1. **Tracking Toggle**: Pause/resume tracking with one click
2. **Privacy Modes**:
   - **Blacklist Mode** (default): Track all sites except blacklisted
   - **Whitelist Mode**: Only track whitelisted sites
3. **Domain Management**: Add/remove domains from lists
4. **Clear Data**: Remove all tracking history

### Keyboard Shortcuts

- `Alt+P`: Toggle tracking on/off (customizable in Chrome settings)

## How It Works

1. **Tab Tracking**: The extension monitors tab switches and URL changes
2. **Time Tracking**: Records time spent on each domain
3. **Categorization**: Uses pattern matching and machine learning to categorize sites
4. **Data Sync**: Sends activity data to the game every 30 seconds
5. **Monster Spawning**: The game spawns monsters based on procrastination patterns

## Privacy & Security

- ✅ All data is processed locally first
- ✅ No personal information is collected
- ✅ System URLs (chrome://, file://) are never tracked
- ✅ You control what sites are tracked
- ✅ Data can be cleared at any time
- ✅ 30-day automatic data cleanup

## Troubleshooting

### Extension Not Connecting

1. Check if the game is running at `http://localhost:3000`
2. Reload the extension in Chrome
3. Check browser console for errors

### No Data Showing

1. Make sure tracking is enabled (not paused)
2. Check privacy settings - you might be in whitelist mode
3. Visit some websites and wait 30 seconds for sync

### Performance Issues

1. Clear old data using the "Clear Data" button
2. Reduce the number of open tabs
3. Disable tracking on resource-heavy sites

## Development

### File Structure

```
browser-extension/
├── manifest.json          # Extension configuration
├── background.js          # Main tracking logic
├── content.js            # Page interaction script
├── popup/
│   ├── popup.html        # Extension popup UI
│   ├── popup.js          # Popup logic
│   └── popup.css         # Popup styles
├── utils/
│   ├── storage.js        # Data persistence
│   ├── categorizer.js    # Site categorization
│   └── privacy.js        # Privacy controls
└── icons/                # Extension icons
```

### API Endpoints

The extension sends data to:
- `POST /api/activity` - Activity data updates
- `GET /api/activity` - Fetch latest data (for debugging)

### Data Format

```javascript
{
  timestamp: number,
  browserTabs: [{
    id: number,
    url: string,
    title: string,
    domain: string,
    category: 'productive' | 'distracting' | 'neutral',
    active: boolean
  }],
  currentTab: {
    id: number,
    url: string,
    title: string,
    domain: string,
    category: string,
    timeSpent: number
  },
  stats: {
    totalTime: number,
    productiveTime: number,
    distractingTime: number,
    tabSwitches: number,
    productivityScore: number
  }
}
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - See main project LICENSE file
