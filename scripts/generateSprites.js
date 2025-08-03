// Enhanced Sprite Generation Script with Multi-Resolution Support
// Generates high-quality sprites at 1024x1024 and creates downscaled versions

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

// Create downscaled versions using Sharp
async function createDownscaledVersions(originalPath, baseName, category) {
  const resolutions = [512, 256];
  const results = {};
  
  try {
    // Read the original image
    const originalBuffer = await sharp(originalPath).png().toBuffer();
    
    // Create downscaled versions
    for (const size of resolutions) {
      const outputPath = path.join(__dirname, '..', 'public', 'sprites', category, size.toString(), `${baseName}.png`);
      
      await sharp(originalBuffer)
        .resize(size, size, {
          kernel: sharp.kernel.lanczos3,
          fit: 'contain',
          background: { r: 0, g: 0, b: 0, alpha: 0 }
        })
        .png()
        .toFile(outputPath);
      
      results[size] = outputPath;
      console.log(`   📐 Created ${size}x${size} version`);
    }
    
    return results;
  } catch (error) {
    console.error(`❌ Failed to create downscaled versions for ${baseName}:`, error.message);
    return {};
  }
}

// Generate high-quality image using Runware API
async function generateImage(prompt, width = 1024, height = 1024) {
  const taskUUID = generateUUID();
  
  const requestBody = {
    taskType: 'imageInference',
    taskUUID,
    outputType: 'URL',
    outputFormat: 'PNG',
    outputQuality: 95, // Higher quality
    positivePrompt: prompt,
    negativePrompt: 'blurry, low quality, realistic, photographic, 3d render, jpeg artifacts, compression, noise',
    height,
    width,
    model: 'runware:4@1', // Stable Diffusion 3 - highest quality
    steps: 30, // More steps for better quality
    CFGScale: 8.0, // Better prompt adherence
    numberResults: 1,
    checkNSFW: false,
    includeCost: true,
  };

  console.log(`🎨 Generating: ${prompt.substring(0, 60)}...`);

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

// Enhanced monster definitions with quality keywords
const monsters = {
  'scroll-demon': 'high detail pixel art red demon with glowing eyes holding smartphone, sharp crisp 1024x1024 game sprite, transparent background, retro gaming style, detailed textures',
  'video-vortex': 'high detail pixel art purple swirling vortex with play button symbols, sharp crisp 1024x1024 game sprite, transparent background, retro gaming style, detailed textures',
  'game-goblin': 'high detail pixel art green goblin holding game controller, sharp crisp 1024x1024 game sprite, transparent background, retro gaming style, detailed textures',
  'chaos-crawler': 'high detail pixel art dark spider creature with chaotic energy, sharp crisp 1024x1024 game sprite, transparent background, retro gaming style, detailed textures',
  'thumb-thief': 'high detail pixel art sneaky creature made of phone notifications, sharp crisp 1024x1024 game sprite, transparent background, retro gaming style, detailed textures'
};

// Enhanced pet definitions with quality keywords
const pets = {
  dragon: {
    1: 'high detail pixel art cute baby dragon, small wings, friendly eyes, sharp crisp 1024x1024 game sprite, transparent background, retro gaming style, detailed textures',
    2: 'high detail pixel art young dragon with larger wings, confident pose, sharp crisp 1024x1024 game sprite, transparent background, retro gaming style, detailed textures',
    3: 'high detail pixel art majestic adult dragon with fire breath, sharp crisp 1024x1024 game sprite, transparent background, retro gaming style, detailed textures',
    4: 'high detail pixel art ancient dragon with golden scales and crown, sharp crisp 1024x1024 game sprite, transparent background, retro gaming style, detailed textures'
  },
  cat: {
    1: 'high detail pixel art adorable kitten with big eyes, sharp crisp 1024x1024 game sprite, transparent background, retro gaming style, detailed textures',
    2: 'high detail pixel art playful cat with collar, sharp crisp 1024x1024 game sprite, transparent background, retro gaming style, detailed textures',
    3: 'high detail pixel art regal cat with cape, sharp crisp 1024x1024 game sprite, transparent background, retro gaming style, detailed textures',
    4: 'high detail pixel art magical cat with glowing aura, sharp crisp 1024x1024 game sprite, transparent background, retro gaming style, detailed textures'
  },
  robot: {
    1: 'high detail pixel art simple friendly robot with antenna, sharp crisp 1024x1024 game sprite, transparent background, retro gaming style, detailed textures',
    2: 'high detail pixel art robot with upgraded parts and LED eyes, sharp crisp 1024x1024 game sprite, transparent background, retro gaming style, detailed textures',
    3: 'high detail pixel art advanced robot with jetpack, sharp crisp 1024x1024 game sprite, transparent background, retro gaming style, detailed textures',
    4: 'high detail pixel art futuristic AI robot with holographic display, sharp crisp 1024x1024 game sprite, transparent background, retro gaming style, detailed textures'
  }
};

// Enhanced battle effects with quality keywords
const effects = {
  'attack': 'high detail pixel art explosive impact effect with sparks and energy, sharp crisp 1024x1024 game effect, transparent background, retro gaming style, detailed textures',
  'victory': 'high detail pixel art golden celebration particles and stars, sharp crisp 1024x1024 game effect, transparent background, retro gaming style, detailed textures',
  'defeat': 'high detail pixel art dark smoke and defeat symbols, sharp crisp 1024x1024 game effect, transparent background, retro gaming style, detailed textures'
};

// Enhanced achievement badges with quality keywords
const achievements = {
  'first-victory': 'high detail pixel art golden trophy with sword, sharp crisp 1024x1024 achievement badge, transparent background, retro gaming style, detailed textures',
  'streak-master': 'high detail pixel art fire emblem with number 7, sharp crisp 1024x1024 achievement badge, transparent background, retro gaming style, detailed textures',
  'monster-slayer': 'high detail pixel art shield with defeated monster silhouette, sharp crisp 1024x1024 achievement badge, transparent background, retro gaming style, detailed textures',
  'productivity-champion': 'high detail pixel art crown with productivity symbols, sharp crisp 1024x1024 achievement badge, transparent background, retro gaming style, detailed textures'
};

// Progress tracking
function showProgress(current, total, category) {
  const percentage = Math.round((current / total) * 100);
  const progressBar = '█'.repeat(Math.floor(percentage / 5)) + '░'.repeat(20 - Math.floor(percentage / 5));
  console.log(`\n📊 ${category} Progress: [${progressBar}] ${percentage}% (${current}/${total})`);
}

// Main generation function
async function generateAllSprites() {
  console.log('🚀 Starting HIGH-QUALITY sprite generation...\n');
  console.log('⚙️  Settings: 1024x1024, Stable Diffusion 3, 30 steps, CFG 8.0\n');
  
  let totalGenerated = 0;
  let totalCost = 0;
  const errors = [];
  const spriteManifest = {
    generated: new Date().toISOString(),
    model: 'runware:4@1',
    baseResolution: '1024x1024',
    resolutions: ['1024', '512', '256'],
    totalSprites: 0,
    sprites: {
      monsters: {},
      pets: {},
      effects: {},
      achievements: {}
    },
    errors: []
  };

  // Generate monsters
  console.log('👹 Generating Monsters...');
  const monsterKeys = Object.keys(monsters);
  let monsterCount = 0;
  
  for (const [monsterName, prompt] of Object.entries(monsters)) {
    try {
      showProgress(monsterCount, monsterKeys.length, 'Monsters');
      
      const imageUrl = await generateImage(prompt);
      const originalPath = path.join(__dirname, '..', 'public', 'sprites', 'monsters', '1024', `${monsterName}.png`);
      
      await downloadImage(imageUrl, originalPath);
      console.log(`✅ Downloaded: ${monsterName}.png (1024x1024)`);
      
      // Create downscaled versions
      const downscaled = await createDownscaledVersions(originalPath, monsterName, 'monsters');
      
      // Add to manifest
      spriteManifest.sprites.monsters[monsterName] = {
        '1024': `/sprites/monsters/1024/${monsterName}.png`,
        '512': `/sprites/monsters/512/${monsterName}.png`,
        '256': `/sprites/monsters/256/${monsterName}.png`
      };
      
      totalGenerated++;
      monsterCount++;
      
      // Delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 2000));
    } catch (error) {
      console.error(`❌ Failed to generate ${monsterName}:`, error.message);
      errors.push(`Monster ${monsterName}: ${error.message}`);
    }
  }

  // Generate pets
  console.log('\n🐉 Generating Pets...');
  const totalPetStages = Object.values(pets).reduce((sum, stages) => sum + Object.keys(stages).length, 0);
  let petCount = 0;
  
  for (const [petType, stages] of Object.entries(pets)) {
    spriteManifest.sprites.pets[petType] = {};
    
    for (const [stage, prompt] of Object.entries(stages)) {
      try {
        showProgress(petCount, totalPetStages, 'Pets');
        
        const imageUrl = await generateImage(prompt);
        const fileName = `${petType}-stage${stage}`;
        const originalPath = path.join(__dirname, '..', 'public', 'sprites', 'pets', '1024', `${fileName}.png`);
        
        await downloadImage(imageUrl, originalPath);
        console.log(`✅ Downloaded: ${fileName}.png (1024x1024)`);
        
        // Create downscaled versions
        const downscaled = await createDownscaledVersions(originalPath, fileName, 'pets');
        
        // Add to manifest
        spriteManifest.sprites.pets[petType][`stage${stage}`] = {
          '1024': `/sprites/pets/1024/${fileName}.png`,
          '512': `/sprites/pets/512/${fileName}.png`,
          '256': `/sprites/pets/256/${fileName}.png`
        };
        
        totalGenerated++;
        petCount++;
        
        // Delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 2000));
      } catch (error) {
        console.error(`❌ Failed to generate ${petType} stage ${stage}:`, error.message);
        errors.push(`Pet ${petType} stage ${stage}: ${error.message}`);
      }
    }
  }

  // Generate effects
  console.log('\n💥 Generating Effects...');
  const effectKeys = Object.keys(effects);
  let effectCount = 0;
  
  for (const [effectName, prompt] of Object.entries(effects)) {
    try {
      showProgress(effectCount, effectKeys.length, 'Effects');
      
      const imageUrl = await generateImage(prompt);
      const originalPath = path.join(__dirname, '..', 'public', 'sprites', 'effects', '1024', `${effectName}.png`);
      
      await downloadImage(imageUrl, originalPath);
      console.log(`✅ Downloaded: ${effectName}.png (1024x1024)`);
      
      // Create downscaled versions
      const downscaled = await createDownscaledVersions(originalPath, effectName, 'effects');
      
      // Add to manifest
      spriteManifest.sprites.effects[effectName] = {
        '1024': `/sprites/effects/1024/${effectName}.png`,
        '512': `/sprites/effects/512/${effectName}.png`,
        '256': `/sprites/effects/256/${effectName}.png`
      };
      
      totalGenerated++;
      effectCount++;
      
      // Delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 2000));
    } catch (error) {
      console.error(`❌ Failed to generate ${effectName}:`, error.message);
      errors.push(`Effect ${effectName}: ${error.message}`);
    }
  }

  // Generate achievements
  console.log('\n🏆 Generating Achievements...');
  const achievementKeys = Object.keys(achievements);
  let achievementCount = 0;
  
  for (const [achievementName, prompt] of Object.entries(achievements)) {
    try {
      showProgress(achievementCount, achievementKeys.length, 'Achievements');
      
      const imageUrl = await generateImage(prompt);
      const originalPath = path.join(__dirname, '..', 'public', 'sprites', 'achievements', '1024', `${achievementName}.png`);
      
      await downloadImage(imageUrl, originalPath);
      console.log(`✅ Downloaded: ${achievementName}.png (1024x1024)`);
      
      // Create downscaled versions
      const downscaled = await createDownscaledVersions(originalPath, achievementName, 'achievements');
      
      // Add to manifest
      spriteManifest.sprites.achievements[achievementName] = {
        '1024': `/sprites/achievements/1024/${achievementName}.png`,
        '512': `/sprites/achievements/512/${achievementName}.png`,
        '256': `/sprites/achievements/256/${achievementName}.png`
      };
      
      totalGenerated++;
      achievementCount++;
      
      // Delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 2000));
    } catch (error) {
      console.error(`❌ Failed to generate ${achievementName}:`, error.message);
      errors.push(`Achievement ${achievementName}: ${error.message}`);
    }
  }

  // Finalize manifest
  spriteManifest.totalSprites = totalGenerated;
  spriteManifest.errors = errors;

  // Save manifest
  const manifestPath = path.join(__dirname, '..', 'public', 'sprites', 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(spriteManifest, null, 2));

  // Final summary
  console.log('\n🎉 HIGH-QUALITY Sprite Generation Complete!');
  console.log(`✅ Total sprites generated: ${totalGenerated} (${totalGenerated * 3} files including downscaled)`);
  console.log(`📁 Saved to: public/sprites/ with 3 resolutions each`);
  console.log(`📄 Manifest saved: public/sprites/manifest.json`);
  
  if (errors.length > 0) {
    console.log(`\n⚠️  Errors encountered: ${errors.length}`);
    errors.forEach(error => console.log(`   - ${error}`));
  }

  console.log('\n📊 Final Breakdown:');
  console.log(`   👹 Monsters: ${Object.keys(monsters).length} × 3 resolutions = ${Object.keys(monsters).length * 3} files`);
  console.log(`   🐉 Pets: ${Object.values(pets).reduce((sum, stages) => sum + Object.keys(stages).length, 0)} × 3 resolutions = ${Object.values(pets).reduce((sum, stages) => sum + Object.keys(stages).length, 0) * 3} files`);
  console.log(`   💥 Effects: ${Object.keys(effects).length} × 3 resolutions = ${Object.keys(effects).length * 3} files`);
  console.log(`   🏆 Achievements: ${Object.keys(achievements).length} × 3 resolutions = ${Object.keys(achievements).length * 3} files`);
  console.log(`\n🎨 Quality: 1024x1024 base resolution with Stable Diffusion 3`);
  console.log(`📐 Resolutions: 1024px (original), 512px (medium), 256px (optimized)`);
}

// Run the generation
generateAllSprites().catch(error => {
  console.error('💥 Generation failed:', error);
  process.exit(1);
});
