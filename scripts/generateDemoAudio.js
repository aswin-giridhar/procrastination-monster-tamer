const fs = require('fs');
const path = require('path');
const https = require('https');
require('dotenv').config();

// Audio scenarios to pre-generate for demo
const audioScenarios = [
  // Monster Spawn Audio
  { 
    type: 'monster_spawn', 
    monsterType: 'Scroll Demon', 
    filename: 'scroll-demon-spawn.mp3',
    text: 'A Scroll Demon has appeared! Your endless scrolling has summoned this beast!'
  },
  { 
    type: 'monster_spawn', 
    monsterType: 'Video Vortex', 
    filename: 'video-vortex-spawn.mp3',
    text: 'The Video Vortex is here! Stop watching and start working!'
  },
  { 
    type: 'monster_spawn', 
    monsterType: 'Game Goblin', 
    filename: 'game-goblin-spawn.mp3',
    text: 'A Game Goblin blocks your path! Time to focus!'
  },
  { 
    type: 'monster_spawn', 
    monsterType: 'Chaos Crawler', 
    filename: 'chaos-crawler-spawn.mp3',
    text: 'Chaos Crawler detected! Your procrastination feeds its power!'
  },
  { 
    type: 'monster_spawn', 
    monsterType: 'Thumb Thief', 
    filename: 'thumb-thief-spawn.mp3',
    text: 'The Thumb Thief strikes! Put down that phone!'
  },

  // Battle Audio
  { 
    type: 'battle_start', 
    petName: 'Demo Pet', 
    filename: 'battle-start.mp3',
    text: 'Demo Pet enters battle! The fight begins!'
  },
  { 
    type: 'pet_attack', 
    petName: 'Demo Pet', 
    filename: 'pet-attack-1.mp3',
    text: 'Demo Pet attacks with fury!'
  },
  { 
    type: 'pet_attack', 
    petName: 'Demo Pet', 
    filename: 'pet-attack-2.mp3',
    text: 'Critical hit! The monster staggers!'
  },
  { 
    type: 'pet_attack', 
    petName: 'Demo Pet', 
    filename: 'pet-attack-3.mp3',
    text: 'A powerful strike lands!'
  },

  // Victory/Defeat Audio
  { 
    type: 'victory', 
    petName: 'Demo Pet', 
    filename: 'victory-1.mp3',
    text: 'Victory! Demo Pet has defeated the monster!'
  },
  { 
    type: 'victory', 
    petName: 'Demo Pet', 
    filename: 'victory-2.mp3',
    text: 'The monster is vanquished! Productivity wins!'
  },
  { 
    type: 'victory', 
    petName: 'Demo Pet', 
    filename: 'victory-3.mp3',
    text: 'Excellent work! The beast retreats in defeat!'
  },
  { 
    type: 'defeat', 
    petName: 'Demo Pet', 
    filename: 'defeat.mp3',
    text: 'The monster grows stronger! Demo Pet needs your help to focus!'
  },

  // Progress Audio
  { 
    type: 'level_up', 
    petName: 'Demo Pet', 
    level: 2, 
    filename: 'level-up-2.mp3',
    text: 'Congratulations! Demo Pet has reached level 2! New powers unlocked!'
  },
  { 
    type: 'level_up', 
    petName: 'Demo Pet', 
    level: 5, 
    filename: 'level-up-5.mp3',
    text: 'Congratulations! Demo Pet has reached level 5! New powers unlocked!'
  },
  { 
    type: 'level_up', 
    petName: 'Demo Pet', 
    level: 10, 
    filename: 'level-up-10.mp3',
    text: 'Congratulations! Demo Pet has reached level 10! New powers unlocked!'
  },

  // Achievement Audio
  { 
    type: 'achievement', 
    achievementName: 'First Victory', 
    filename: 'achievement-first-victory.mp3',
    text: 'Achievement unlocked: First Victory! Well done!'
  },
  { 
    type: 'achievement', 
    achievementName: 'Streak Master', 
    filename: 'achievement-streak-master.mp3',
    text: 'Achievement unlocked: Streak Master! Well done!'
  },
  { 
    type: 'achievement', 
    achievementName: 'Monster Slayer', 
    filename: 'achievement-monster-slayer.mp3',
    text: 'Achievement unlocked: Monster Slayer! Well done!'
  },
  { 
    type: 'achievement', 
    achievementName: 'Productivity Champion', 
    filename: 'achievement-productivity-champion.mp3',
    text: 'Achievement unlocked: Productivity Champion! Well done!'
  },

  // Generic fallback audio
  { 
    type: 'generic_monster', 
    filename: 'generic-monster-spawn.mp3',
    text: 'A monster has appeared! Time to focus and fight!'
  },
  { 
    type: 'generic_victory', 
    filename: 'generic-victory.mp3',
    text: 'Victory! The monster is defeated!'
  },
  { 
    type: 'generic_level_up', 
    filename: 'generic-level-up.mp3',
    text: 'Level up! Your pet grows stronger!'
  },
  { 
    type: 'generic_achievement', 
    filename: 'generic-achievement.mp3',
    text: 'Achievement unlocked! Great work!'
  }
];

class DemoAudioGenerator {
  constructor() {
    this.apiKey = process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY;
    this.voiceId = 'pNInz6obpgDQGcFmaJgB'; // Default voice ID
    this.outputDir = path.join(__dirname, '..', 'public', 'audio');
    this.generatedCount = 0;
    this.totalCount = audioScenarios.length;
  }

  async generateAllAudio() {
    console.log('🎵 Starting Demo Audio Generation...');
    console.log(`📊 Total scenarios to generate: ${this.totalCount}`);
    
    if (!this.apiKey) {
      console.error('❌ ElevenLabs API key not found in environment variables');
      process.exit(1);
    }

    // Create output directories
    this.createDirectories();

    // Generate audio files
    for (const scenario of audioScenarios) {
      try {
        await this.generateAudioFile(scenario);
        this.generatedCount++;
        this.showProgress();
      } catch (error) {
        console.error(`❌ Failed to generate ${scenario.filename}:`, error.message);
      }
      
      // Rate limiting - wait 1 second between requests
      await this.sleep(1000);
    }

    // Generate manifest file
    this.generateManifest();

    console.log('\n🎉 Demo Audio Generation Complete!');
    console.log(`✅ Generated: ${this.generatedCount}/${this.totalCount} files`);
    console.log(`📁 Output directory: ${this.outputDir}`);
  }

  createDirectories() {
    const dirs = [
      this.outputDir,
      path.join(this.outputDir, 'monsters'),
      path.join(this.outputDir, 'battles'),
      path.join(this.outputDir, 'progress'),
      path.join(this.outputDir, 'achievements'),
      path.join(this.outputDir, 'generic')
    ];

    dirs.forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        console.log(`📁 Created directory: ${dir}`);
      }
    });
  }

  async generateAudioFile(scenario) {
    const { filename, text } = scenario;
    const outputPath = this.getOutputPath(scenario);

    // Skip if file already exists
    if (fs.existsSync(outputPath)) {
      console.log(`⏭️  Skipping ${filename} (already exists)`);
      return;
    }

    console.log(`🎙️  Generating: ${filename}`);

    const audioBuffer = await this.callElevenLabsAPI(text);
    fs.writeFileSync(outputPath, audioBuffer);

    console.log(`✅ Generated: ${filename} (${(audioBuffer.length / 1024).toFixed(1)}KB)`);
  }

  getOutputPath(scenario) {
    const { type, filename } = scenario;
    
    if (type === 'monster_spawn') {
      return path.join(this.outputDir, 'monsters', filename);
    } else if (type.includes('battle') || type.includes('attack') || type.includes('victory') || type.includes('defeat')) {
      return path.join(this.outputDir, 'battles', filename);
    } else if (type.includes('level_up')) {
      return path.join(this.outputDir, 'progress', filename);
    } else if (type.includes('achievement')) {
      return path.join(this.outputDir, 'achievements', filename);
    } else if (type.includes('generic')) {
      return path.join(this.outputDir, 'generic', filename);
    } else {
      return path.join(this.outputDir, filename);
    }
  }

  async callElevenLabsAPI(text) {
    return new Promise((resolve, reject) => {
      const postData = JSON.stringify({
        text: text,
        model_id: 'eleven_monolingual_v1',
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.5,
          style: 0.5,
          use_speaker_boost: true
        }
      });

      const options = {
        hostname: 'api.elevenlabs.io',
        port: 443,
        path: `/v1/text-to-speech/${this.voiceId}`,
        method: 'POST',
        headers: {
          'Accept': 'audio/mpeg',
          'Content-Type': 'application/json',
          'xi-api-key': this.apiKey,
          'Content-Length': Buffer.byteLength(postData)
        }
      };

      const req = https.request(options, (res) => {
        if (res.statusCode !== 200) {
          reject(new Error(`API request failed with status ${res.statusCode}`));
          return;
        }

        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => resolve(Buffer.concat(chunks)));
      });

      req.on('error', reject);
      req.write(postData);
      req.end();
    });
  }

  generateManifest() {
    const manifest = {
      generated: new Date().toISOString(),
      version: '1.0.0',
      totalFiles: this.generatedCount,
      scenarios: audioScenarios.map(scenario => ({
        type: scenario.type,
        filename: scenario.filename,
        path: this.getRelativePath(scenario),
        text: scenario.text,
        metadata: {
          monsterType: scenario.monsterType,
          petName: scenario.petName,
          level: scenario.level,
          achievementName: scenario.achievementName
        }
      }))
    };

    const manifestPath = path.join(this.outputDir, 'manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    console.log(`📋 Generated manifest: ${manifestPath}`);
  }

  getRelativePath(scenario) {
    const outputPath = this.getOutputPath(scenario);
    return path.relative(this.outputDir, outputPath);
  }

  showProgress() {
    const percentage = Math.round((this.generatedCount / this.totalCount) * 100);
    const progressBar = '█'.repeat(Math.floor(percentage / 5)) + '░'.repeat(20 - Math.floor(percentage / 5));
    process.stdout.write(`\r📊 Progress: [${progressBar}] ${percentage}% (${this.generatedCount}/${this.totalCount})`);
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Run the generator
if (require.main === module) {
  const generator = new DemoAudioGenerator();
  generator.generateAllAudio().catch(console.error);
}

module.exports = DemoAudioGenerator;
