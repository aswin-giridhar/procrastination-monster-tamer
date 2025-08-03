#!/usr/bin/env node

/**
 * Prioritize Sprites Script
 * Temporarily configures the application to use sprite sheets instead of videos
 */

const fs = require('fs').promises;
const path = require('path');

async function prioritizeSprites() {
  console.log('🎨 Configuring application to prioritize sprite sheets...\n');

  // Check if sprite sheets exist
  const spriteDir = path.join(__dirname, '..', 'public', 'animations');
  
  try {
    const stats = await fs.stat(spriteDir);
    if (stats.isDirectory()) {
      console.log('✅ Sprite sheets directory found');
      
      // List available sprite categories
      const categories = await fs.readdir(spriteDir);
      console.log('📁 Available sprite categories:');
      
      for (const category of categories) {
        const categoryPath = path.join(spriteDir, category);
        try {
          const categoryStats = await fs.stat(categoryPath);
          if (categoryStats.isDirectory()) {
            const sprites = await fs.readdir(categoryPath);
            const pngSprites = sprites.filter(file => file.endsWith('.png'));
            console.log(`   ${category}: ${pngSprites.length} sprites`);
            
            // Show first few sprites as examples
            if (pngSprites.length > 0) {
              const examples = pngSprites.slice(0, 3);
              console.log(`     Examples: ${examples.join(', ')}`);
            }
          }
        } catch (error) {
          // Skip non-directories
        }
      }
    }
  } catch (error) {
    console.error('❌ Sprite sheets directory not found');
    return;
  }

  // Create a configuration file to force sprite usage
  const configPath = path.join(__dirname, '..', 'public', 'animation-config.json');
  const config = {
    preferredAnimationType: 'sprite',
    fallbackOrder: ['sprite', 'static', 'emoji'],
    videoEnabled: false,
    spriteSheetEnabled: true,
    lastUpdated: new Date().toISOString(),
    note: 'Temporarily prioritizing sprite sheets while MiniMax videos are generating'
  };

  await fs.writeFile(configPath, JSON.stringify(config, null, 2));
  console.log('\n✅ Created animation configuration file');
  console.log('📄 Config saved to: public/animation-config.json');

  // Check existing video directory
  const videoDir = path.join(__dirname, '..', 'public', 'videos', 'battles');
  try {
    const videoStats = await fs.stat(videoDir);
    if (videoStats.isDirectory()) {
      console.log('\n📹 Video directory exists (for future use)');
      
      // Check if any videos are already downloaded
      const categories = ['monsters', 'pets', 'effects', 'sequences'];
      let totalVideos = 0;
      
      for (const category of categories) {
        const categoryPath = path.join(videoDir, category);
        try {
          const videos = await fs.readdir(categoryPath);
          const mp4Videos = videos.filter(file => file.endsWith('.mp4'));
          totalVideos += mp4Videos.length;
          if (mp4Videos.length > 0) {
            console.log(`   ${category}: ${mp4Videos.length} videos ready`);
          }
        } catch (error) {
          // Category doesn't exist yet
        }
      }
      
      if (totalVideos > 0) {
        console.log(`\n🎬 ${totalVideos} videos are already available!`);
        console.log('💡 You can enable videos later by updating animation-config.json');
      } else {
        console.log('\n⏳ No videos downloaded yet (still generating)');
      }
    }
  } catch (error) {
    console.log('\n📹 Video directory will be created when videos are ready');
  }

  console.log('\n🎮 Application Configuration:');
  console.log('   ✅ Sprite sheets: ENABLED (primary)');
  console.log('   ⏸️  Videos: DISABLED (until ready)');
  console.log('   🛡️  Fallbacks: ENABLED (emoji backup)');

  console.log('\n🚀 Your battle system will now use sprite sheets!');
  console.log('💡 Run "npm run dev" to start the application');
  
  console.log('\n🔄 To enable videos later (when ready):');
  console.log('   1. Edit public/animation-config.json');
  console.log('   2. Set "videoEnabled": true');
  console.log('   3. Set "preferredAnimationType": "auto"');
}

// Run the script
if (require.main === module) {
  prioritizeSprites().catch(error => {
    console.error('💥 Failed to configure sprites:', error);
    process.exit(1);
  });
}

module.exports = { prioritizeSprites };
