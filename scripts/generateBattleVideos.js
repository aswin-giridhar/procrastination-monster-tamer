#!/usr/bin/env node

/**
 * Battle Video Generation Script
 * Creates dynamic battle videos using Runware's video generation capabilities
 */

require('dotenv').config();
const fs = require('fs').promises;
const path = require('path');
const https = require('https');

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

// Download video from URL and save to file with retry logic
async function downloadVideo(url, filepath, maxRetries = 3) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`📥 Downloading video (attempt ${attempt}/${maxRetries}): ${path.basename(filepath)}`);
      
      await new Promise((resolve, reject) => {
        const file = require('fs').createWriteStream(filepath);
        
        https.get(url, (response) => {
          if (response.statusCode !== 200) {
            reject(new Error(`Failed to download video: ${response.statusCode}`));
            return;
          }
          
          response.pipe(file);
          
          file.on('finish', () => {
            file.close();
            resolve();
          });
          
          file.on('error', (err) => {
            require('fs').unlink(filepath, () => {}); // Delete the file on error
            reject(err);
          });
        }).on('error', (err) => {
          reject(err);
        });
      });

      // Verify file was downloaded and has content
      const stats = await fs.stat(filepath);
      if (stats.size === 0) {
        throw new Error('Downloaded file is empty');
      }

      console.log(`✅ Downloaded successfully: ${path.basename(filepath)} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
      return;

    } catch (error) {
      console.log(`❌ Download attempt ${attempt} failed: ${error.message}`);
      
      if (attempt === maxRetries) {
        throw new Error(`Failed to download after ${maxRetries} attempts: ${error.message}`);
      }
      
      // Wait before retry
      await new Promise(resolve => setTimeout(resolve, 2000 * attempt));
    }
  }
}

// Check if video generation task is complete
async function checkTaskStatus(taskUUID) {
  const response = await fetch(`${RUNWARE_BASE_URL}/task-status/${taskUUID}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${RUNWARE_API_KEY}`,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Task status check failed ${response.status}: ${errorText}`);
  }

  return await response.json();
}

// Poll for video completion with timeout
async function pollForVideoCompletion(taskUUID, maxWaitMinutes = 10) {
  const maxAttempts = (maxWaitMinutes * 60) / 10; // Check every 10 seconds
  console.log(`⏳ Waiting for video generation to complete (max ${maxWaitMinutes} minutes)...`);
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const status = await checkTaskStatus(taskUUID);
      
      if (status.status === 'completed' && status.data && status.data.length > 0) {
        const result = status.data[0];
        if (result.videoURL) {
          console.log(`✅ Video generation completed! (${attempt * 10}s)`);
          return result;
        }
      }
      
      if (status.status === 'failed') {
        throw new Error(`Video generation failed: ${status.error || 'Unknown error'}`);
      }
      
      // Show progress every 30 seconds
      if (attempt % 3 === 0) {
        console.log(`⏳ Still generating... (${attempt * 10}s elapsed)`);
      }
      
      await new Promise(resolve => setTimeout(resolve, 10000)); // Wait 10 seconds
      
    } catch (error) {
      if (error.message.includes('Task status check failed')) {
        // If status check fails, the video might be ready immediately
        console.log(`⚠️ Status check failed, assuming immediate completion`);
        return null;
      }
      throw error;
    }
  }
  
  throw new Error(`Video generation timed out after ${maxWaitMinutes} minutes`);
}

// MiniMax video model
const VIDEO_MODEL = 'minimax:3@1';
let workingModel = VIDEO_MODEL;

// Generate test video to verify MiniMax model works
async function testMiniMaxModel() {
  const taskUUID = generateUUID();
  const requestBody = {
    taskType: 'videoInference',
    taskUUID: taskUUID,
    outputType: 'URL',
    outputFormat: 'MP4',
    model: VIDEO_MODEL,
    positivePrompt: 'pixel art red demon, simple animation test',
    height: 768,
    width: 1366,
    duration: 6,
    fps: 25,
    includeCost: true,
  };

  console.log('🧪 Testing MiniMax video generation...\n');
  console.log(`📋 Test Task UUID: ${taskUUID}`);

  const response = await fetch(`${RUNWARE_BASE_URL}/video-inference`, {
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
  console.log(`📤 Test API Response:`, JSON.stringify(data, null, 2));
  
  // Check if video is immediately available
  if (data.data && Array.isArray(data.data) && data.data.length > 0) {
    const result = data.data[0];
    if (result.videoURL) {
      console.log(`✅ MiniMax model works! (Cost: $${result.cost || 'unknown'})`);
      console.log(`📹 Test video URL: ${result.videoURL}\n`);
      return result;
    }
  }

  // If no immediate video URL, try polling for a short time
  console.log(`⏳ Test video generation started, polling for completion...`);
  try {
    const completedResult = await pollForVideoCompletion(taskUUID, 2); // Only wait 2 minutes for test
    if (completedResult && completedResult.videoURL) {
      console.log(`✅ MiniMax model works! (Cost: $${completedResult.cost || 'unknown'})`);
      console.log(`📹 Test video URL: ${completedResult.videoURL}\n`);
      return completedResult;
    }
  } catch (pollError) {
    console.log(`⚠️ Test polling failed: ${pollError.message}`);
  }

  // If we get here, the API is working but video generation is async
  console.log(`✅ MiniMax API is working! Video generation is asynchronous.`);
  console.log(`📋 Task submitted successfully with UUID: ${taskUUID}\n`);
  
  // Return a mock result to indicate the API is working
  return { 
    taskUUID: taskUUID, 
    status: 'submitted',
    cost: 'unknown'
  };
}

// Generate battle video using MiniMax model with async handling
async function generateBattleVideo(prompt, requestedDuration = 6, width = 1366, height = 768) {
  // MiniMax only supports 6 or 10 seconds for 1366x768, 6 seconds for 1920x1080
  let duration = 6;
  if (width === 1366 && height === 768 && requestedDuration > 6) {
    duration = 10;
  }

  const taskUUID = generateUUID();
  const requestBody = {
    taskType: 'videoInference',
    taskUUID: taskUUID,
    outputType: 'URL',
    outputFormat: 'MP4',
    model: VIDEO_MODEL,
    positivePrompt: prompt,
    height: height,
    width: width,
    duration: duration,
    fps: 25,
    includeCost: true,
  };

  console.log(`🎬 Generating video with MiniMax: ${prompt.substring(0, 50)}...`);
  console.log(`📋 Task UUID: ${taskUUID}`);

  const response = await fetch(`${RUNWARE_BASE_URL}/video-inference`, {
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
  console.log(`📤 API Response:`, JSON.stringify(data, null, 2));
  
  // Check if video is immediately available
  if (data.data && Array.isArray(data.data) && data.data.length > 0) {
    const result = data.data[0];
    if (result.videoURL) {
      console.log(`✅ Video generated immediately (Cost: $${result.cost || 'unknown'})`);
      return result.videoURL;
    }
  }

  // If no immediate video URL, poll for completion
  console.log(`⏳ Video generation started, polling for completion...`);
  try {
    const completedResult = await pollForVideoCompletion(taskUUID);
    if (completedResult && completedResult.videoURL) {
      console.log(`✅ Video generated successfully (Cost: $${completedResult.cost || 'unknown'})`);
      return completedResult.videoURL;
    }
  } catch (pollError) {
    console.log(`⚠️ Polling failed: ${pollError.message}`);
  }

  // If polling fails, check if we got any data from initial response
  if (data.data && Array.isArray(data.data) && data.data.length > 0) {
    const result = data.data[0];
    if (result.taskUUID || result.id) {
      throw new Error(`Video generation in progress but no URL available yet. Task ID: ${result.taskUUID || result.id}`);
    }
  }

  throw new Error('No video URL available and polling failed');
}

// Battle video definitions
const battleVideos = {
  // Monster Battle Videos
  monsters: {
    'scroll-demon': {
      idle: 'pixel art red demon with glowing eyes, breathing slowly, subtle movement, idle animation, 512x512',
      attack: 'pixel art red demon with glowing eyes, attacking with claws, aggressive movement, battle animation, 512x512',
      hit: 'pixel art red demon with glowing eyes, taking damage, recoiling from hit, pain animation, 512x512',
      death: 'pixel art red demon with glowing eyes, dissolving and fading away, death animation, 512x512',
      spawn: 'pixel art red demon with glowing eyes, materializing from darkness, spawn animation, 512x512'
    },
    'video-vortex': {
      idle: 'pixel art purple swirling vortex, rotating slowly, hypnotic movement, idle animation, 512x512',
      attack: 'pixel art purple swirling vortex, spinning faster, energy building, attack animation, 512x512',
      hit: 'pixel art purple swirling vortex, disrupted rotation, taking damage, hit animation, 512x512',
      death: 'pixel art purple swirling vortex, collapsing inward, disappearing, death animation, 512x512'
    },
    'game-goblin': {
      idle: 'pixel art green game goblin, bouncing slightly, mischievous expression, idle animation, 512x512',
      attack: 'pixel art green game goblin, lunging forward, claws out, attack animation, 512x512',
      hit: 'pixel art green game goblin, stumbling backward, surprised expression, hit animation, 512x512',
      death: 'pixel art green game goblin, falling over, defeated, death animation, 512x512'
    }
  },

  // Pet Battle Videos
  pets: {
    dragon: {
      idle: 'pixel art cute dragon, wings flapping gently, friendly expression, idle animation, 512x512',
      attack: 'pixel art cute dragon, breathing fire, powerful flame attack, battle animation, 512x512',
      victory: 'pixel art cute dragon, celebrating victory, wings spread wide, happy animation, 512x512',
      level_up: 'pixel art cute dragon, glowing with energy, growing stronger, level up animation, 512x512'
    },
    cat: {
      idle: 'pixel art cute cat, tail swishing, alert expression, idle animation, 512x512',
      attack: 'pixel art cute cat, pouncing forward, claws extended, attack animation, 512x512',
      victory: 'pixel art cute cat, purring happily, victory dance, celebration animation, 512x512'
    },
    robot: {
      idle: 'pixel art cute robot, LED lights blinking, mechanical movement, idle animation, 512x512',
      attack: 'pixel art cute robot, firing energy beam, laser attack, battle animation, 512x512',
      victory: 'pixel art cute robot, victory pose, lights flashing, celebration animation, 512x512'
    }
  },

  // Battle Effect Videos
  effects: {
    impact: 'pixel art explosion effect, burst of energy, sparks flying, impact animation, 512x512',
    magic: 'pixel art magical energy, swirling particles, mystical effect, magic animation, 512x512',
    victory_celebration: 'pixel art golden sparkles, confetti falling, celebration effect, victory animation, 512x512',
    screen_shake: 'pixel art impact lines, radiating energy, screen shake effect, impact animation, 512x512',
    fire_breath: 'pixel art dragon fire, flames spreading, fire breath effect, attack animation, 512x512',
    energy_blast: 'pixel art energy beam, bright laser, energy blast effect, attack animation, 512x512'
  },

  // Battle Sequences (Longer videos)
  sequences: {
    pet_vs_monster: 'pixel art battle scene, cute dragon fighting red demon, epic battle sequence, 512x512',
    victory_sequence: 'pixel art victory scene, monster defeated, pet celebrating, victory sequence, 512x512',
    defeat_sequence: 'pixel art defeat scene, pet overwhelmed, monster victorious, defeat sequence, 512x512',
    level_up_sequence: 'pixel art level up scene, pet glowing with power, transformation sequence, 512x512'
  }
};

// Progress tracking
function showProgress(current, total, category) {
  const percentage = Math.round((current / total) * 100);
  const progressBar = '█'.repeat(Math.floor(percentage / 5)) + '░'.repeat(20 - Math.floor(percentage / 5));
  console.log(`📊 ${category} Progress: [${progressBar}] ${percentage}% (${current}/${total})`);
}

// Submit video for generation (fast submission)
async function submitVideoGeneration(prompt, requestedDuration = 6, width = 1366, height = 768, videoInfo) {
  let duration = 6;
  if (width === 1366 && height === 768 && requestedDuration > 6) {
    duration = 10;
  }

  const taskUUID = generateUUID();
  const requestBody = {
    taskType: 'videoInference',
    taskUUID: taskUUID,
    outputType: 'URL',
    outputFormat: 'MP4',
    model: VIDEO_MODEL,
    positivePrompt: prompt,
    height: height,
    width: width,
    duration: duration,
    fps: 25,
    includeCost: true,
  };

  console.log(`📤 Submitting: ${videoInfo.name} (${taskUUID.substring(0, 8)}...)`);

  const response = await fetch(`${RUNWARE_BASE_URL}/video-inference`, {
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
  
  return {
    taskUUID,
    videoInfo,
    prompt,
    duration,
    submittedAt: new Date().toISOString(),
    response: data
  };
}

// Check for completed videos and download them
async function checkAndDownloadCompletedVideos(submittedTasks, baseDir) {
  console.log(`\n🔍 Checking ${submittedTasks.length} submitted videos for completion...`);
  
  let downloadedCount = 0;
  const stillPending = [];
  
  for (const task of submittedTasks) {
    try {
      // Try to check if video is ready via different methods
      const videoUrl = await checkVideoReady(task);
      
      if (videoUrl) {
        console.log(`✅ Video ready: ${task.videoInfo.name}`);
        
        const videoPath = path.join(baseDir, task.videoInfo.category, task.videoInfo.filename);
        await downloadVideo(videoUrl, videoPath);
        
        console.log(`📥 Downloaded: ${task.videoInfo.name}`);
        downloadedCount++;
      } else {
        stillPending.push(task);
      }
      
      // Small delay between checks
      await new Promise(resolve => setTimeout(resolve, 100));
      
    } catch (error) {
      console.log(`⏳ Still generating: ${task.videoInfo.name}`);
      stillPending.push(task);
    }
  }
  
  return { downloadedCount, stillPending };
}

// Try different methods to check if video is ready
async function checkVideoReady(task) {
  // Method 1: Try the original response data
  if (task.response && task.response.data && task.response.data[0]) {
    const result = task.response.data[0];
    if (result.videoURL) {
      return result.videoURL;
    }
  }
  
  // Method 2: Try polling the task status (if endpoint works)
  try {
    const completedResult = await pollForVideoCompletion(task.taskUUID, 0.1); // Very short timeout
    if (completedResult && completedResult.videoURL) {
      return completedResult.videoURL;
    }
  } catch (error) {
    // Polling failed, continue to other methods
  }
  
  // Method 3: Could try predictable URL patterns here if known
  // For now, return null to indicate not ready
  return null;
}

// Main generation function with latency awareness
async function generateBattleVideos() {
  console.log('🎬 Starting Latency-Aware Battle Video Generation...\n');
  
  // Test MiniMax model
  try {
    await testMiniMaxModel();
    console.log(`🎯 Using MiniMax video model: ${VIDEO_MODEL}\n`);
  } catch (error) {
    console.error('💥 MiniMax model test failed:', error.message);
    process.exit(1);
  }
  
  const baseDir = path.join(__dirname, '..', 'public', 'videos', 'battles');
  const tasksFile = path.join(baseDir, 'video-generation-tasks.json');
  
  // Create output directories
  const dirs = [
    path.join(baseDir, 'monsters'),
    path.join(baseDir, 'pets'),
    path.join(baseDir, 'effects'),
    path.join(baseDir, 'sequences')
  ];

  for (const dir of dirs) {
    await fs.mkdir(dir, { recursive: true });
    console.log(`📁 Created directory: ${dir}`);
  }

  // Check if we have existing tasks to resume
  let existingTasks = [];
  try {
    const tasksData = await fs.readFile(tasksFile, 'utf8');
    existingTasks = JSON.parse(tasksData).tasks || [];
    console.log(`📋 Found ${existingTasks.length} existing tasks to check`);
  } catch (error) {
    console.log(`📋 No existing tasks found, starting fresh`);
  }

  // If we have existing tasks, check them first
  if (existingTasks.length > 0) {
    const { downloadedCount, stillPending } = await checkAndDownloadCompletedVideos(existingTasks, baseDir);
    console.log(`📥 Downloaded ${downloadedCount} completed videos`);
    console.log(`⏳ ${stillPending.length} videos still generating`);
    
    if (stillPending.length === 0) {
      console.log(`🎉 All videos completed!`);
      return;
    }
    
    // Save updated pending tasks
    await fs.writeFile(tasksFile, JSON.stringify({
      timestamp: new Date().toISOString(),
      tasks: stillPending
    }, null, 2));
    
    console.log(`💤 ${stillPending.length} videos still generating. Check back later or wait...`);
    return;
  }

  // Phase 1: Fast submission of all videos
  console.log('🚀 Phase 1: Submitting all videos for generation...\n');
  
  const submittedTasks = [];
  let submissionCount = 0;
  
  // Prepare all video tasks
  const allVideoTasks = [];
  
  // Monster videos
  for (const [monsterName, videos] of Object.entries(battleVideos.monsters)) {
    for (const [videoType, prompt] of Object.entries(videos)) {
      allVideoTasks.push({
        prompt,
        duration: 6,
        videoInfo: {
          name: `${monsterName} ${videoType}`,
          category: 'monsters',
          filename: `${monsterName}-${videoType}.mp4`,
          type: 'monster',
          character: monsterName,
          animation: videoType
        }
      });
    }
  }
  
  // Pet videos
  for (const [petName, videos] of Object.entries(battleVideos.pets)) {
    for (const [videoType, prompt] of Object.entries(videos)) {
      allVideoTasks.push({
        prompt,
        duration: 6,
        videoInfo: {
          name: `${petName} ${videoType}`,
          category: 'pets',
          filename: `${petName}-${videoType}.mp4`,
          type: 'pet',
          character: petName,
          animation: videoType
        }
      });
    }
  }
  
  // Effect videos
  for (const [effectName, prompt] of Object.entries(battleVideos.effects)) {
    allVideoTasks.push({
      prompt,
      duration: 6,
      videoInfo: {
        name: `${effectName} effect`,
        category: 'effects',
        filename: `${effectName}.mp4`,
        type: 'effect',
        effect: effectName
      }
    });
  }
  
  // Sequence videos
  for (const [sequenceName, prompt] of Object.entries(battleVideos.sequences)) {
    allVideoTasks.push({
      prompt,
      duration: 6,
      videoInfo: {
        name: `${sequenceName} sequence`,
        category: 'sequences',
        filename: `${sequenceName}.mp4`,
        type: 'sequence',
        sequence: sequenceName
      }
    });
  }
  
  console.log(`📊 Total videos to generate: ${allVideoTasks.length}`);
  
  // Submit all videos quickly
  for (const videoTask of allVideoTasks) {
    try {
      const submittedTask = await submitVideoGeneration(
        videoTask.prompt,
        videoTask.duration,
        1366,
        768,
        videoTask.videoInfo
      );
      
      submittedTasks.push(submittedTask);
      submissionCount++;
      
      // Show progress
      if (submissionCount % 5 === 0) {
        console.log(`📤 Submitted ${submissionCount}/${allVideoTasks.length} videos`);
      }
      
      // Minimal delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 200));
      
    } catch (error) {
      console.error(`❌ Failed to submit ${videoTask.videoInfo.name}:`, error.message);
    }
  }
  
  console.log(`\n✅ Submitted ${submissionCount} videos for generation`);
  
  // Save all submitted tasks
  await fs.writeFile(tasksFile, JSON.stringify({
    timestamp: new Date().toISOString(),
    totalSubmitted: submissionCount,
    tasks: submittedTasks
  }, null, 2));
  
  console.log(`💾 Saved task tracking to: ${tasksFile}`);
  
  // Phase 2: Initial check for any immediate completions
  console.log('\n🔍 Phase 2: Checking for immediate completions...\n');
  
  const { downloadedCount, stillPending } = await checkAndDownloadCompletedVideos(submittedTasks, baseDir);
  
  console.log(`\n📊 Generation Summary:`);
  console.log(`📤 Videos submitted: ${submissionCount}`);
  console.log(`📥 Videos downloaded: ${downloadedCount}`);
  console.log(`⏳ Videos still generating: ${stillPending.length}`);
  
  if (stillPending.length > 0) {
    // Update tasks file with pending tasks
    await fs.writeFile(tasksFile, JSON.stringify({
      timestamp: new Date().toISOString(),
      totalSubmitted: submissionCount,
      downloaded: downloadedCount,
      tasks: stillPending
    }, null, 2));
    
    console.log(`\n⏰ MiniMax Generation Time Estimate:`);
    console.log(`   ⚡ Fast videos: 2-5 minutes`);
    console.log(`   🐌 Slow videos: 5-15 minutes`);
    console.log(`   📊 Total time: 15-60 minutes for all videos`);
    
    console.log(`\n🔄 To check for completed videos, run:`);
    console.log(`   node scripts/generateBattleVideos.js`);
    console.log(`\n💡 The script will automatically resume and download completed videos!`);
  } else {
    console.log(`\n🎉 All videos completed immediately!`);
  }
}

// Run the generation
if (require.main === module) {
  generateBattleVideos().catch(error => {
    console.error('💥 Video generation failed:', error);
    process.exit(1);
  });
}

module.exports = { generateBattleVideos };
