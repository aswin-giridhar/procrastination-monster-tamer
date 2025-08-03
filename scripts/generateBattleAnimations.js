// Enhanced Battle Animation Sprite Generation Script
// Generates animated sprite sheets for battle sequences

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const https = require('https');
const sharp = require('sharp');

// Configuration
const RUNWARE_API_KEY = process.env.NEXT_PUBLIC_RUNWARE_API_KEY;
const RUNWARE_BASE_URL = 'https://api.runware.ai/v1';

if (!RUNWARE_API_KEY) {
  console.error('❌ RUNWARE_API_KEY not found in environment variables');
  process.exit(1);
}

// Generate UUID v4
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// Download image from URL and save to file
async function downloadImage(url, filepath) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(filepath);
    
    https.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to download image: ${response.statusCode}`));
        return;
      }
      
      response.pipe(file);
      
      file.on('finish', () => {
        file.close();
        resolve();
      });
      
      file.on('error', (err) => {
        fs.unlink(filepath, () => {}); // Delete the file on error
        reject(err);
      });
    }).on('error', (err) => {
      reject(err);
    });
  });
}

// Generate high-quality image using Runware API
async function generateImage(prompt, width = 512, height = 512) {
  const taskUUID = generateUUID();
  
  const requestBody = {
    taskType: 'imageInference',
    taskUUID,
    outputType: 'URL',
    outputFormat: 'PNG',
    outputQuality: 95,
    positivePrompt: prompt,
    negativePrompt: 'blurry, low quality, realistic, photographic, 3d render, jpeg artifacts, compression, noise, multiple characters, duplicate',
    height,
    width,
    model: 'runware:4@1', // Stable Diffusion 3
    steps: 25,
    CFGScale: 7.5,
    numberResults: 1,
    checkNSFW: false,
    includeCost: true,
  };

  console.log(`🎨 Generating: ${prompt.substring(0, 50)}...`);

  const response = await fetch(`${RUNWARE_BASE_URL}/image-inference`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${RUNWARE_API_KEY}`,
    },
    body: JSON.stringify([requestBody]),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Runware API error ${response.status}: ${errorText}`);
  }

  const data = await response.json();
  
  if (!data.data || !Array.isArray(data.data) || data.data.length === 0) {
    throw new Error('No images returned from Runware API');
  }

  const result = data.data[0];
  
  if (!result.imageURL) {
    throw new Error('No image URL in Runware response');
  }

  console.log(`✅ Generated successfully (Cost: $${result.cost || 'unknown'})`);
  return result.imageURL;
}

// Create sprite sheet from individual frames
async function createSpriteSheet(frames, outputPath, frameWidth = 512, frameHeight = 512) {
  const cols = Math.ceil(Math.sqrt(frames.length));
  const rows = Math.ceil(frames.length / cols);
  const sheetWidth = cols * frameWidth;
  const sheetHeight = rows * frameHeight;

  // Create a blank canvas
  const canvas = sharp({
    create: {
      width: sheetWidth,
      height: sheetHeight,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    }
  });

  const composite = [];

  // Position each frame in the sprite sheet
  for (let i = 0; i < frames.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const left = col * frameWidth;
    const top = row * frameHeight;

    composite.push({
      input: frames[i],
      left,
      top
    });
  }

  await canvas.composite(composite).png().toFile(outputPath);
  
  return {
    width: sheetWidth,
    height: sheetHeight,
    frameWidth,
    frameHeight,
    frames: frames.length,
    cols,
    rows
  };
}

// Battle animation definitions
const battleAnimations = {
  // Monster Animations
  monsters: {
    'scroll-demon': {
      idle: [
        'pixel art red demon with glowing eyes, idle pose, breathing animation frame 1, 512x512, transparent background',
        'pixel art red demon with glowing eyes, idle pose, breathing animation frame 2, 512x512, transparent background',
        'pixel art red demon with glowing eyes, idle pose, breathing animation frame 3, 512x512, transparent background',
        'pixel art red demon with glowing eyes, idle pose, breathing animation frame 4, 512x512, transparent background'
      ],
      attack: [
        'pixel art red demon with glowing eyes, preparing to attack, claws raised, 512x512, transparent background',
        'pixel art red demon with glowing eyes, mid-attack, claws slashing, 512x512, transparent background',
        'pixel art red demon with glowing eyes, attack impact, energy burst, 512x512, transparent background',
        'pixel art red demon with glowing eyes, returning to stance, 512x512, transparent background'
      ],
      hit: [
        'pixel art red demon with glowing eyes, taking damage, recoiling, 512x512, transparent background',
        'pixel art red demon with glowing eyes, stunned, sparks around body, 512x512, transparent background',
        'pixel art red demon with glowing eyes, recovering from hit, 512x512, transparent background'
      ],
      death: [
        'pixel art red demon with glowing eyes, starting to fade, 512x512, transparent background',
        'pixel art red demon with glowing eyes, half transparent, dissolving, 512x512, transparent background',
        'pixel art red demon with glowing eyes, almost gone, very transparent, 512x512, transparent background',
        'pixel art fading smoke where demon was, 512x512, transparent background'
      ]
    },
    'video-vortex': {
      idle: [
        'pixel art purple swirling vortex, slow rotation frame 1, 512x512, transparent background',
        'pixel art purple swirling vortex, slow rotation frame 2, 512x512, transparent background',
        'pixel art purple swirling vortex, slow rotation frame 3, 512x512, transparent background',
        'pixel art purple swirling vortex, slow rotation frame 4, 512x512, transparent background'
      ],
      attack: [
        'pixel art purple swirling vortex, charging energy, growing larger, 512x512, transparent background',
        'pixel art purple swirling vortex, spinning faster, energy building, 512x512, transparent background',
        'pixel art purple swirling vortex, releasing energy blast, 512x512, transparent background',
        'pixel art purple swirling vortex, returning to normal size, 512x512, transparent background'
      ]
    }
  },

  // Pet Animations
  pets: {
    dragon: {
      idle: [
        'pixel art cute dragon, idle pose, wings slightly moving frame 1, 512x512, transparent background',
        'pixel art cute dragon, idle pose, wings slightly moving frame 2, 512x512, transparent background',
        'pixel art cute dragon, idle pose, wings slightly moving frame 3, 512x512, transparent background',
        'pixel art cute dragon, idle pose, wings slightly moving frame 4, 512x512, transparent background'
      ],
      attack: [
        'pixel art cute dragon, preparing fire breath, inhaling, 512x512, transparent background',
        'pixel art cute dragon, breathing fire, flames coming out, 512x512, transparent background',
        'pixel art cute dragon, fire blast at full power, 512x512, transparent background',
        'pixel art cute dragon, finishing attack, smoke from mouth, 512x512, transparent background'
      ],
      victory: [
        'pixel art cute dragon, celebrating, wings spread wide, 512x512, transparent background',
        'pixel art cute dragon, victory dance, jumping up, 512x512, transparent background',
        'pixel art cute dragon, victory pose, chest puffed out proudly, 512x512, transparent background',
        'pixel art cute dragon, happy expression, tail wagging, 512x512, transparent background'
      ]
    }
  },

  // Battle Effects
  effects: {
    impact: [
      'pixel art explosion effect, initial burst, yellow and orange, 512x512, transparent background',
      'pixel art explosion effect, expanding blast, bright flash, 512x512, transparent background',
      'pixel art explosion effect, full explosion, sparks flying, 512x512, transparent background',
      'pixel art explosion effect, fading smoke and embers, 512x512, transparent background'
    ],
    magic: [
      'pixel art magical energy, swirling particles frame 1, blue and purple, 512x512, transparent background',
      'pixel art magical energy, swirling particles frame 2, growing brighter, 512x512, transparent background',
      'pixel art magical energy, swirling particles frame 3, peak brightness, 512x512, transparent background',
      'pixel art magical energy, swirling particles frame 4, fading away, 512x512, transparent background'
    ],
    victory_celebration: [
      'pixel art celebration effect, golden sparkles frame 1, 512x512, transparent background',
      'pixel art celebration effect, golden sparkles frame 2, more particles, 512x512, transparent background',
      'pixel art celebration effect, golden sparkles frame 3, confetti falling, 512x512, transparent background',
      'pixel art celebration effect, golden sparkles frame 4, gentle fade, 512x512, transparent background'
    ],
    screen_shake: [
      'pixel art impact lines, radiating from center, 512x512, transparent background',
      'pixel art impact lines, stronger burst, 512x512, transparent background',
      'pixel art impact lines, maximum intensity, 512x512, transparent background',
      'pixel art impact lines, fading away, 512x512, transparent background'
    ]
  }
};

// Progress tracking
function showProgress(current, total, category) {
  const percentage = Math.round((current / total) * 100);
  const progressBar = '█'.repeat(Math.floor(percentage / 5)) + '░'.repeat(20 - Math.floor(percentage / 5));
  console.log(`📊 ${category} Progress: [${progressBar}] ${percentage}% (${current}/${total})`);
}

// Main generation function
async function generateBattleAnimations() {
  console.log('🎬 Starting Battle Animation Generation...\n');
  
  let totalGenerated = 0;
  const errors = [];
  const animationManifest = {
    generated: new Date().toISOString(),
    model: 'runware:4@1',
    frameSize: '512x512',
    totalAnimations: 0,
    animations: {
      monsters: {},
      pets: {},
      effects: {}
    },
    errors: []
  };

  // Create output directories
  const baseDir = path.join(__dirname, '..', 'public', 'sprites', 'animations');
  const dirs = [
    path.join(baseDir, 'monsters'),
    path.join(baseDir, 'pets'),
    path.join(baseDir, 'effects'),
    path.join(baseDir, 'frames') // Store individual frames
  ];

  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`📁 Created directory: ${dir}`);
    }
  });

  // Generate monster animations
  console.log('👹 Generating Monster Animations...');
  for (const [monsterName, animations] of Object.entries(battleAnimations.monsters)) {
    animationManifest.animations.monsters[monsterName] = {};
    
    for (const [animationType, frames] of Object.entries(animations)) {
      try {
        console.log(`\n🎭 Generating ${monsterName} ${animationType} animation...`);
        
        const frameFiles = [];
        
        // Generate each frame
        for (let i = 0; i < frames.length; i++) {
          showProgress(i + 1, frames.length, `${monsterName} ${animationType}`);
          
          const imageUrl = await generateImage(frames[i]);
          const framePath = path.join(baseDir, 'frames', `${monsterName}-${animationType}-${i + 1}.png`);
          
          await downloadImage(imageUrl, framePath);
          frameFiles.push(framePath);
          
          // Delay to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 1500));
        }
        
        // Create sprite sheet
        const sheetPath = path.join(baseDir, 'monsters', `${monsterName}-${animationType}.png`);
        const sheetInfo = await createSpriteSheet(frameFiles, sheetPath);
        
        // Add to manifest
        animationManifest.animations.monsters[monsterName][animationType] = {
          spriteSheet: `/sprites/animations/monsters/${monsterName}-${animationType}.png`,
          ...sheetInfo
        };
        
        console.log(`✅ Created ${monsterName} ${animationType} sprite sheet`);
        totalGenerated++;
        
      } catch (error) {
        console.error(`❌ Failed to generate ${monsterName} ${animationType}:`, error.message);
        errors.push(`Monster ${monsterName} ${animationType}: ${error.message}`);
      }
    }
  }

  // Generate pet animations
  console.log('\n🐉 Generating Pet Animations...');
  for (const [petName, animations] of Object.entries(battleAnimations.pets)) {
    animationManifest.animations.pets[petName] = {};
    
    for (const [animationType, frames] of Object.entries(animations)) {
      try {
        console.log(`\n🎭 Generating ${petName} ${animationType} animation...`);
        
        const frameFiles = [];
        
        // Generate each frame
        for (let i = 0; i < frames.length; i++) {
          showProgress(i + 1, frames.length, `${petName} ${animationType}`);
          
          const imageUrl = await generateImage(frames[i]);
          const framePath = path.join(baseDir, 'frames', `${petName}-${animationType}-${i + 1}.png`);
          
          await downloadImage(imageUrl, framePath);
          frameFiles.push(framePath);
          
          // Delay to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 1500));
        }
        
        // Create sprite sheet
        const sheetPath = path.join(baseDir, 'pets', `${petName}-${animationType}.png`);
        const sheetInfo = await createSpriteSheet(frameFiles, sheetPath);
        
        // Add to manifest
        animationManifest.animations.pets[petName][animationType] = {
          spriteSheet: `/sprites/animations/pets/${petName}-${animationType}.png`,
          ...sheetInfo
        };
        
        console.log(`✅ Created ${petName} ${animationType} sprite sheet`);
        totalGenerated++;
        
      } catch (error) {
        console.error(`❌ Failed to generate ${petName} ${animationType}:`, error.message);
        errors.push(`Pet ${petName} ${animationType}: ${error.message}`);
      }
    }
  }

  // Generate effect animations
  console.log('\n💥 Generating Effect Animations...');
  for (const [effectName, frames] of Object.entries(battleAnimations.effects)) {
    try {
      console.log(`\n🎭 Generating ${effectName} effect animation...`);
      
      const frameFiles = [];
      
      // Generate each frame
      for (let i = 0; i < frames.length; i++) {
        showProgress(i + 1, frames.length, `${effectName} effect`);
        
        const imageUrl = await generateImage(frames[i]);
        const framePath = path.join(baseDir, 'frames', `${effectName}-${i + 1}.png`);
        
        await downloadImage(imageUrl, framePath);
        frameFiles.push(framePath);
        
        // Delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1500));
      }
      
      // Create sprite sheet
      const sheetPath = path.join(baseDir, 'effects', `${effectName}.png`);
      const sheetInfo = await createSpriteSheet(frameFiles, sheetPath);
      
      // Add to manifest
      animationManifest.animations.effects[effectName] = {
        spriteSheet: `/sprites/animations/effects/${effectName}.png`,
        ...sheetInfo
      };
      
      console.log(`✅ Created ${effectName} effect sprite sheet`);
      totalGenerated++;
      
    } catch (error) {
      console.error(`❌ Failed to generate ${effectName} effect:`, error.message);
      errors.push(`Effect ${effectName}: ${error.message}`);
    }
  }

  // Finalize manifest
  animationManifest.totalAnimations = totalGenerated;
  animationManifest.errors = errors;

  // Save manifest
  const manifestPath = path.join(baseDir, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(animationManifest, null, 2));

  // Final summary
  console.log('\n🎉 Battle Animation Generation Complete!');
  console.log(`✅ Total animations generated: ${totalGenerated}`);
  console.log(`📁 Saved to: public/sprites/animations/`);
  console.log(`📄 Manifest saved: public/sprites/animations/manifest.json`);
  
  if (errors.length > 0) {
    console.log(`\n⚠️  Errors encountered: ${errors.length}`);
    errors.forEach(error => console.log(`   - ${error}`));
  }

  console.log('\n📊 Animation Breakdown:');
  console.log(`   👹 Monster Animations: ${Object.keys(battleAnimations.monsters).length} characters`);
  console.log(`   🐉 Pet Animations: ${Object.keys(battleAnimations.pets).length} characters`);
  console.log(`   💥 Effect Animations: ${Object.keys(battleAnimations.effects).length} effects`);
  console.log(`\n🎬 Each animation includes multiple frames combined into sprite sheets`);
  console.log(`📐 Frame size: 512x512 pixels for smooth animation`);
}

// Run the generation
if (require.main === module) {
  generateBattleAnimations().catch(error => {
    console.error('💥 Animation generation failed:', error);
    process.exit(1);
  });
}

module.exports = { generateBattleAnimations };
