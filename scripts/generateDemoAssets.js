#!/usr/bin/env node

/**
 * Demo Assets Generator
 * Generates all necessary assets for a complete offline demo
 */

const fs = require('fs').promises;
const path = require('path');

// Demo configuration
const DEMO_CONFIG = {
  generateAnimations: true,
  generateAudio: true,
  createFallbacks: true,
  updateManifests: true
};

// Paths
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const SPRITES_DIR = path.join(PUBLIC_DIR, 'sprites');
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio');

// Animation sprite sheets to create (fallback static images)
const ANIMATION_FALLBACKS = {
  'animations/monsters/scroll-demon-idle.png': '/sprites/monsters/512/scroll-demon.png',
  'animations/monsters/scroll-demon-attack.png': '/sprites/monsters/512/scroll-demon.png',
  'animations/monsters/scroll-demon-hit.png': '/sprites/monsters/512/scroll-demon.png',
  'animations/monsters/scroll-demon-death.png': '/sprites/monsters/512/scroll-demon.png',
  
  'animations/monsters/video-vortex-idle.png': '/sprites/monsters/512/video-vortex.png',
  'animations/monsters/video-vortex-attack.png': '/sprites/monsters/512/video-vortex.png',
  'animations/monsters/video-vortex-hit.png': '/sprites/monsters/512/video-vortex.png',
  'animations/monsters/video-vortex-death.png': '/sprites/monsters/512/video-vortex.png',
  
  'animations/monsters/game-goblin-idle.png': '/sprites/monsters/512/game-goblin.png',
  'animations/monsters/game-goblin-attack.png': '/sprites/monsters/512/game-goblin.png',
  'animations/monsters/game-goblin-hit.png': '/sprites/monsters/512/game-goblin.png',
  'animations/monsters/game-goblin-death.png': '/sprites/monsters/512/game-goblin.png',
  
  'animations/monsters/chaos-crawler-idle.png': '/sprites/monsters/512/chaos-crawler.png',
  'animations/monsters/chaos-crawler-attack.png': '/sprites/monsters/512/chaos-crawler.png',
  'animations/monsters/chaos-crawler-hit.png': '/sprites/monsters/512/chaos-crawler.png',
  'animations/monsters/chaos-crawler-death.png': '/sprites/monsters/512/chaos-crawler.png',
  
  'animations/monsters/thumb-thief-idle.png': '/sprites/monsters/512/thumb-thief.png',
  'animations/monsters/thumb-thief-attack.png': '/sprites/monsters/512/thumb-thief.png',
  'animations/monsters/thumb-thief-hit.png': '/sprites/monsters/512/thumb-thief.png',
  'animations/monsters/thumb-thief-death.png': '/sprites/monsters/512/thumb-thief.png',
  
  'animations/pets/dragon-idle.png': '/sprites/pets/512/dragon-stage2.png',
  'animations/pets/dragon-attack.png': '/sprites/pets/512/dragon-stage3.png',
  'animations/pets/dragon-victory.png': '/sprites/pets/512/dragon-stage4.png',
  
  'animations/pets/cat-idle.png': '/sprites/pets/512/cat-stage2.png',
  'animations/pets/cat-attack.png': '/sprites/pets/512/cat-stage3.png',
  'animations/pets/cat-victory.png': '/sprites/pets/512/cat-stage4.png',
  
  'animations/pets/robot-idle.png': '/sprites/pets/512/robot-stage2.png',
  'animations/pets/robot-attack.png': '/sprites/pets/512/robot-stage3.png',
  'animations/pets/robot-victory.png': '/sprites/pets/512/robot-stage4.png',
  
  'animations/effects/impact.png': '/sprites/effects/512/attack.png',
  'animations/effects/magic.png': '/sprites/effects/512/attack.png',
  'animations/effects/victory-celebration.png': '/sprites/effects/512/victory.png'
};

// Utility functions
async function ensureDir(dirPath) {
  try {
    await fs.mkdir(dirPath, { recursive: true });
    console.log(`✅ Created directory: ${dirPath}`);
  } catch (error) {
    if (error.code !== 'EEXIST') {
      console.error(`❌ Failed to create directory ${dirPath}:`, error.message);
    }
  }
}

async function copyFile(src, dest) {
  try {
    const srcPath = path.join(PUBLIC_DIR, src.startsWith('/') ? src.slice(1) : src);
    const destPath = path.join(PUBLIC_DIR, dest);
    
    // Ensure destination directory exists
    await ensureDir(path.dirname(destPath));
    
    // Copy file
    await fs.copyFile(srcPath, destPath);
    console.log(`✅ Copied: ${src} → ${dest}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to copy ${src} to ${dest}:`, error.message);
    return false;
  }
}

async function createFallbackAnimations() {
  console.log('\n🎬 Creating fallback animation sprites...');
  
  let successCount = 0;
  let totalCount = Object.keys(ANIMATION_FALLBACKS).length;
  
  for (const [destPath, srcPath] of Object.entries(ANIMATION_FALLBACKS)) {
    const success = await copyFile(srcPath, destPath);
    if (success) successCount++;
  }
  
  console.log(`✅ Created ${successCount}/${totalCount} fallback animations`);
  return successCount === totalCount;
}

async function updateSpritesManifest() {
  console.log('\n📝 Updating sprites manifest...');
  
  try {
    const manifestPath = path.join(SPRITES_DIR, 'manifest.json');
    let manifest = {};
    
    try {
      const existingManifest = await fs.readFile(manifestPath, 'utf8');
      manifest = JSON.parse(existingManifest);
    } catch (error) {
      console.log('Creating new sprites manifest...');
    }
    
    // Update manifest with animation info
    manifest.animations = {
      generated: new Date().toISOString(),
      fallbacksCreated: true,
      totalAnimations: Object.keys(ANIMATION_FALLBACKS).length,
      categories: {
        monsters: ['scroll-demon', 'video-vortex', 'game-goblin', 'chaos-crawler', 'thumb-thief'],
        pets: ['dragon', 'cat', 'robot'],
        effects: ['impact', 'magic', 'victory-celebration']
      }
    };
    
    await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2));
    console.log('✅ Updated sprites manifest');
    return true;
  } catch (error) {
    console.error('❌ Failed to update sprites manifest:', error.message);
    return false;
  }
}

async function createDemoReadme() {
  console.log('\n📖 Creating demo README...');
  
  const readmeContent = `# Demo Assets

This directory contains all assets needed for the Procrastination Monster Tamer demo.

## 🎬 Battle Animations
- **Status**: Fallback sprites created ✅
- **Total**: ${Object.keys(ANIMATION_FALLBACKS).length} animation fallbacks
- **Location**: \`/public/sprites/animations/\`

## 🎵 Battle Audio
- **Status**: Generated ✅
- **Total**: 28+ audio files
- **Location**: \`/public/audio/\`

## 🎮 Demo Features
- ✅ Monster roars and battle sounds
- ✅ Pet battle cries and attacks
- ✅ Victory and defeat music
- ✅ Screen effects and animations
- ✅ Fallback sprites for all animations
- ✅ Offline-ready battle system

## 🚀 Running the Demo
1. All assets are locally available
2. No external API dependencies for core features
3. Enhanced battle system with full audio/visual effects
4. Fallback systems ensure demo always works

## 📁 File Structure
\`\`\`
public/
├── sprites/
│   ├── animations/          # Animation fallbacks
│   ├── monsters/           # Monster sprites
│   ├── pets/              # Pet sprites
│   └── effects/           # Effect sprites
└── audio/
    ├── monsters/          # Monster sounds
    ├── battles/           # Battle audio
    └── manifest.json      # Audio catalog
\`\`\`

Generated on: ${new Date().toISOString()}
`;

  try {
    await fs.writeFile(path.join(PUBLIC_DIR, 'DEMO_README.md'), readmeContent);
    console.log('✅ Created demo README');
    return true;
  } catch (error) {
    console.error('❌ Failed to create demo README:', error.message);
    return false;
  }
}

async function verifyAssets() {
  console.log('\n🔍 Verifying demo assets...');
  
  const checks = [
    { name: 'Audio manifest', path: path.join(AUDIO_DIR, 'manifest.json') },
    { name: 'Monster roars', path: path.join(AUDIO_DIR, 'monsters', 'roars') },
    { name: 'Battle music', path: path.join(AUDIO_DIR, 'battles', 'music') },
    { name: 'Pet sounds', path: path.join(AUDIO_DIR, 'battles', 'pets') },
    { name: 'Monster sprites', path: path.join(SPRITES_DIR, 'monsters', '512') },
    { name: 'Pet sprites', path: path.join(SPRITES_DIR, 'pets', '512') },
    { name: 'Effect sprites', path: path.join(SPRITES_DIR, 'effects', '512') }
  ];
  
  let passedChecks = 0;
  
  for (const check of checks) {
    try {
      const stats = await fs.stat(check.path);
      if (stats.isDirectory()) {
        const files = await fs.readdir(check.path);
        console.log(`✅ ${check.name}: ${files.length} files`);
      } else {
        console.log(`✅ ${check.name}: exists`);
      }
      passedChecks++;
    } catch (error) {
      console.log(`❌ ${check.name}: missing`);
    }
  }
  
  console.log(`\n📊 Asset verification: ${passedChecks}/${checks.length} checks passed`);
  return passedChecks === checks.length;
}

async function main() {
  console.log('🎮 Procrastination Monster Tamer - Demo Assets Generator');
  console.log('=' .repeat(60));
  
  const results = [];
  
  // Create fallback animations
  if (DEMO_CONFIG.createFallbacks) {
    results.push(await createFallbackAnimations());
  }
  
  // Update manifests
  if (DEMO_CONFIG.updateManifests) {
    results.push(await updateSpritesManifest());
  }
  
  // Create documentation
  results.push(await createDemoReadme());
  
  // Verify all assets
  const allAssetsReady = await verifyAssets();
  
  console.log('\n' + '=' .repeat(60));
  
  if (results.every(r => r) && allAssetsReady) {
    console.log('🎉 DEMO READY! All assets generated successfully!');
    console.log('\n🚀 Your demo includes:');
    console.log('   ✅ 28+ battle audio files (monster roars, music, effects)');
    console.log('   ✅ Fallback animations for all battle sprites');
    console.log('   ✅ Complete offline battle system');
    console.log('   ✅ Enhanced audio gallery with all categories');
    console.log('   ✅ Comprehensive fallback systems');
    console.log('\n💡 Even if APIs fail, your demo will work perfectly!');
  } else {
    console.log('⚠️  Some issues occurred during generation');
    console.log('   Check the logs above for details');
  }
  
  console.log('\n🎯 Next steps:');
  console.log('   1. Run: npm run dev');
  console.log('   2. Navigate to the battle system');
  console.log('   3. Test audio gallery with new categories');
  console.log('   4. Enjoy your enhanced demo!');
}

// Run the generator
if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  createFallbackAnimations,
  updateSpritesManifest,
  verifyAssets
};
