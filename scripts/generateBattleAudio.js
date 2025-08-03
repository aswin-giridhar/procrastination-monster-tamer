const fs = require('fs');
const path = require('path');
const https = require('https');
require('dotenv').config();

// Enhanced audio scenarios including monster sounds, roars, and battle music
const battleAudioScenarios = [
  // Monster Roars and Sounds
  { 
    type: 'monster_roar', 
    monsterType: 'Scroll Demon', 
    filename: 'scroll-demon-roar.mp3',
    text: '*GROWLING DEMONIC ROAR* GRAAAHHHHH! *EVIL LAUGHTER*',
    voiceSettings: { stability: 0.3, similarity_boost: 0.8, style: 0.9 }
  },
  { 
    type: 'monster_roar', 
    monsterType: 'Video Vortex', 
    filename: 'video-vortex-roar.mp3',
    text: '*SWIRLING WIND SOUND* WHOOOOOOSH! *ELECTRONIC DISTORTION*',
    voiceSettings: { stability: 0.2, similarity_boost: 0.7, style: 0.8 }
  },
  { 
    type: 'monster_roar', 
    monsterType: 'Game Goblin', 
    filename: 'game-goblin-roar.mp3',
    text: '*MISCHIEVOUS CACKLE* HEH HEH HEH! *GOBLIN SHRIEK*',
    voiceSettings: { stability: 0.4, similarity_boost: 0.6, style: 0.7 }
  },
  { 
    type: 'monster_roar', 
    monsterType: 'Chaos Crawler', 
    filename: 'chaos-crawler-roar.mp3',
    text: '*INSECTOID CLICKING* CLICK CLICK HISSSSSS! *CHITTERING*',
    voiceSettings: { stability: 0.3, similarity_boost: 0.9, style: 0.8 }
  },
  { 
    type: 'monster_roar', 
    monsterType: 'Thumb Thief', 
    filename: 'thumb-thief-roar.mp3',
    text: '*SNEAKY WHISPER* Hehehehe... *PHONE NOTIFICATION SOUNDS*',
    voiceSettings: { stability: 0.5, similarity_boost: 0.5, style: 0.6 }
  },

  // Monster Pain/Hit Sounds
  { 
    type: 'monster_hit', 
    monsterType: 'Scroll Demon', 
    filename: 'scroll-demon-hit.mp3',
    text: '*PAINED ROAR* ARRRGHHH! *ANGRY SNARL*',
    voiceSettings: { stability: 0.4, similarity_boost: 0.8, style: 0.7 }
  },
  { 
    type: 'monster_hit', 
    monsterType: 'Video Vortex', 
    filename: 'video-vortex-hit.mp3',
    text: '*DISTORTED SCREECH* BZZZZT! *STATIC NOISE*',
    voiceSettings: { stability: 0.3, similarity_boost: 0.7, style: 0.8 }
  },
  { 
    type: 'monster_hit', 
    monsterType: 'Game Goblin', 
    filename: 'game-goblin-hit.mp3',
    text: '*SURPRISED YELP* OW! *ANGRY CHITTERING*',
    voiceSettings: { stability: 0.5, similarity_boost: 0.6, style: 0.6 }
  },
  { 
    type: 'monster_hit', 
    monsterType: 'Chaos Crawler', 
    filename: 'chaos-crawler-hit.mp3',
    text: '*INSECT SCREECH* SKREEEEE! *ANGRY CLICKING*',
    voiceSettings: { stability: 0.3, similarity_boost: 0.8, style: 0.9 }
  },
  { 
    type: 'monster_hit', 
    monsterType: 'Thumb Thief', 
    filename: 'thumb-thief-hit.mp3',
    text: '*SURPRISED GASP* Ah! *PHONE DROPPING SOUND*',
    voiceSettings: { stability: 0.6, similarity_boost: 0.5, style: 0.5 }
  },

  // Monster Death Sounds
  { 
    type: 'monster_death', 
    monsterType: 'Scroll Demon', 
    filename: 'scroll-demon-death.mp3',
    text: '*FADING ROAR* NOOOOOO... *DEMONIC WHISPER FADING*',
    voiceSettings: { stability: 0.5, similarity_boost: 0.8, style: 0.8 }
  },
  { 
    type: 'monster_death', 
    monsterType: 'Video Vortex', 
    filename: 'video-vortex-death.mp3',
    text: '*POWERING DOWN* BZZZZT... *ELECTRONIC FADE OUT*',
    voiceSettings: { stability: 0.4, similarity_boost: 0.7, style: 0.7 }
  },
  { 
    type: 'monster_death', 
    monsterType: 'Game Goblin', 
    filename: 'game-goblin-death.mp3',
    text: '*DEFEATED WHIMPER* Awwww... *FADING AWAY*',
    voiceSettings: { stability: 0.6, similarity_boost: 0.6, style: 0.5 }
  },
  { 
    type: 'monster_death', 
    monsterType: 'Chaos Crawler', 
    filename: 'chaos-crawler-death.mp3',
    text: '*FINAL SCREECH* SKREEEEE... *SILENCE*',
    voiceSettings: { stability: 0.4, similarity_boost: 0.8, style: 0.8 }
  },
  { 
    type: 'monster_death', 
    monsterType: 'Thumb Thief', 
    filename: 'thumb-thief-death.mp3',
    text: '*PHONE POWERING OFF* Beep... *SILENCE*',
    voiceSettings: { stability: 0.7, similarity_boost: 0.5, style: 0.4 }
  },

  // Pet Battle Sounds
  { 
    type: 'pet_roar', 
    filename: 'pet-battle-roar.mp3',
    text: '*HEROIC ROAR* RAAAWR! *DETERMINED GROWL*',
    voiceSettings: { stability: 0.6, similarity_boost: 0.7, style: 0.6 }
  },
  { 
    type: 'pet_power_up', 
    filename: 'pet-power-up.mp3',
    text: '*MAGICAL CHARGING* WHOOOOOM! *ENERGY BUILDING*',
    voiceSettings: { stability: 0.5, similarity_boost: 0.6, style: 0.7 }
  },
  { 
    type: 'pet_critical_hit', 
    filename: 'pet-critical-hit.mp3',
    text: '*POWERFUL STRIKE* THWACK! *ENERGY BURST*',
    voiceSettings: { stability: 0.4, similarity_boost: 0.8, style: 0.8 }
  },

  // Battle Music and Ambience (using vocal techniques)
  { 
    type: 'battle_music_intro', 
    filename: 'battle-music-intro.mp3',
    text: '*DRAMATIC ORCHESTRAL HUMMING* Dun dun dun DUUUUN! *EPIC BUILDUP*',
    voiceSettings: { stability: 0.7, similarity_boost: 0.5, style: 0.8 }
  },
  { 
    type: 'battle_music_loop', 
    filename: 'battle-music-loop.mp3',
    text: '*INTENSE RHYTHMIC HUMMING* Da da da DUM da da da DUM! *BATTLE RHYTHM*',
    voiceSettings: { stability: 0.6, similarity_boost: 0.6, style: 0.7 }
  },
  { 
    type: 'victory_fanfare', 
    filename: 'victory-fanfare.mp3',
    text: '*TRIUMPHANT MELODY* Ta da da DAAAA! *CELEBRATION MUSIC*',
    voiceSettings: { stability: 0.8, similarity_boost: 0.5, style: 0.6 }
  },
  { 
    type: 'defeat_theme', 
    filename: 'defeat-theme.mp3',
    text: '*SAD TROMBONE* Wah wah wah waaaaah... *MELANCHOLY TUNE*',
    voiceSettings: { stability: 0.7, similarity_boost: 0.6, style: 0.5 }
  },

  // Sound Effects
  { 
    type: 'impact_sound', 
    filename: 'impact-heavy.mp3',
    text: '*HEAVY IMPACT* THOOM! *REVERB*',
    voiceSettings: { stability: 0.3, similarity_boost: 0.9, style: 0.9 }
  },
  { 
    type: 'impact_sound', 
    filename: 'impact-light.mp3',
    text: '*LIGHT HIT* Thwap! *QUICK IMPACT*',
    voiceSettings: { stability: 0.5, similarity_boost: 0.7, style: 0.6 }
  },
  { 
    type: 'magic_sound', 
    filename: 'magic-spell.mp3',
    text: '*MAGICAL ENERGY* WHOOOOSH! *SPARKLES*',
    voiceSettings: { stability: 0.4, similarity_boost: 0.6, style: 0.8 }
  },
  { 
    type: 'explosion_sound', 
    filename: 'explosion.mp3',
    text: '*BIG EXPLOSION* BOOOOM! *RUMBLING*',
    voiceSettings: { stability: 0.2, similarity_boost: 0.9, style: 0.9 }
  },

  // Ambient Sounds
  { 
    type: 'battle_ambience', 
    filename: 'battle-ambience.mp3',
    text: '*WIND BLOWING* Whooooo... *DISTANT THUNDER*',
    voiceSettings: { stability: 0.8, similarity_boost: 0.4, style: 0.3 }
  },
  { 
    type: 'victory_ambience', 
    filename: 'victory-ambience.mp3',
    text: '*PEACEFUL WIND* Ahhhh... *BIRDS CHIRPING*',
    voiceSettings: { stability: 0.9, similarity_boost: 0.3, style: 0.2 }
  }
];

class BattleAudioGenerator {
  constructor() {
    this.apiKey = process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY;
    this.voiceId = 'pNInz6obpgDQGcFmaJgB'; // Default voice ID
    this.outputDir = path.join(__dirname, '..', 'public', 'audio');
    this.generatedCount = 0;
    this.totalCount = battleAudioScenarios.length;
  }

  async generateAllBattleAudio() {
    console.log('🎵 Starting Battle Audio Generation...');
    console.log(`📊 Total battle audio scenarios to generate: ${this.totalCount}`);
    
    if (!this.apiKey) {
      console.error('❌ ElevenLabs API key not found in environment variables');
      process.exit(1);
    }

    // Create output directories
    this.createBattleDirectories();

    // Generate audio files
    for (const scenario of battleAudioScenarios) {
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

    // Update manifest file
    this.updateManifest();

    console.log('\n🎉 Battle Audio Generation Complete!');
    console.log(`✅ Generated: ${this.generatedCount}/${this.totalCount} battle audio files`);
    console.log(`📁 Output directory: ${this.outputDir}`);
  }

  createBattleDirectories() {
    const dirs = [
      path.join(this.outputDir, 'monsters', 'roars'),
      path.join(this.outputDir, 'monsters', 'hits'),
      path.join(this.outputDir, 'monsters', 'deaths'),
      path.join(this.outputDir, 'battles', 'pets'),
      path.join(this.outputDir, 'battles', 'music'),
      path.join(this.outputDir, 'battles', 'effects'),
      path.join(this.outputDir, 'battles', 'ambience')
    ];

    dirs.forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        console.log(`📁 Created directory: ${dir}`);
      }
    });
  }

  async generateAudioFile(scenario) {
    const { filename, text, voiceSettings } = scenario;
    const outputPath = this.getBattleOutputPath(scenario);

    // Skip if file already exists
    if (fs.existsSync(outputPath)) {
      console.log(`⏭️  Skipping ${filename} (already exists)`);
      return;
    }

    console.log(`🎙️  Generating: ${filename}`);

    const audioBuffer = await this.callElevenLabsAPI(text, voiceSettings);
    fs.writeFileSync(outputPath, audioBuffer);

    console.log(`✅ Generated: ${filename} (${(audioBuffer.length / 1024).toFixed(1)}KB)`);
  }

  getBattleOutputPath(scenario) {
    const { type, filename } = scenario;
    
    if (type === 'monster_roar') {
      return path.join(this.outputDir, 'monsters', 'roars', filename);
    } else if (type === 'monster_hit') {
      return path.join(this.outputDir, 'monsters', 'hits', filename);
    } else if (type === 'monster_death') {
      return path.join(this.outputDir, 'monsters', 'deaths', filename);
    } else if (type.includes('pet_')) {
      return path.join(this.outputDir, 'battles', 'pets', filename);
    } else if (type.includes('music') || type.includes('fanfare') || type.includes('theme')) {
      return path.join(this.outputDir, 'battles', 'music', filename);
    } else if (type.includes('sound')) {
      return path.join(this.outputDir, 'battles', 'effects', filename);
    } else if (type.includes('ambience')) {
      return path.join(this.outputDir, 'battles', 'ambience', filename);
    } else {
      return path.join(this.outputDir, 'battles', filename);
    }
  }

  async callElevenLabsAPI(text, voiceSettings = {}) {
    return new Promise((resolve, reject) => {
      const postData = JSON.stringify({
        text: text,
        model_id: 'eleven_monolingual_v1',
        voice_settings: {
          stability: voiceSettings.stability || 0.5,
          similarity_boost: voiceSettings.similarity_boost || 0.5,
          style: voiceSettings.style || 0.5,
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

  updateManifest() {
    const manifestPath = path.join(this.outputDir, 'manifest.json');
    let manifest = { scenarios: [] };
    
    // Load existing manifest if it exists
    if (fs.existsSync(manifestPath)) {
      try {
        manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      } catch (error) {
        console.warn('Could not load existing manifest, creating new one');
      }
    }

    // Add new battle audio scenarios
    const newScenarios = battleAudioScenarios.map(scenario => ({
      type: scenario.type,
      filename: scenario.filename,
      path: this.getRelativePath(scenario),
      text: scenario.text,
      metadata: {
        monsterType: scenario.monsterType,
        voiceSettings: scenario.voiceSettings,
        category: 'battle_audio'
      }
    }));

    // Merge with existing scenarios
    manifest.scenarios = [...(manifest.scenarios || []), ...newScenarios];
    manifest.generated = new Date().toISOString();
    manifest.version = '2.0.0';
    manifest.totalFiles = manifest.scenarios.length;

    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    console.log(`📋 Updated manifest: ${manifestPath}`);
  }

  getRelativePath(scenario) {
    const outputPath = this.getBattleOutputPath(scenario);
    return path.relative(this.outputDir, outputPath).replace(/\\/g, '/');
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
  const generator = new BattleAudioGenerator();
  generator.generateAllBattleAudio().catch(console.error);
}

module.exports = BattleAudioGenerator;
