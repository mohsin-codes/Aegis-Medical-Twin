/**
 * Aegis Demo — Video Stitcher (v2)
 *
 * Strategy:
 *  1. Use @napi-rs/canvas to composite each screenshot with captions → PNG buffer
 *  2. Repeat each PNG buffer N times (4s × 24fps = 96 frames per slide)
 *  3. Stream all PNG buffers into Playwright's bundled ffmpeg via stdin
 *     using the image2pipe demuxer → outputs aegis_demo.webm
 *
 * Run: node make_video.js
 */

const { spawn }      = require('child_process');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const path = require('path');
const fs   = require('fs');
const os   = require('os');

// ── Config ────────────────────────────────────────────────────────────────────
const SCREENSHOTS_DIR = __dirname;
const VIDEO_OUT       = path.join(__dirname, '..', 'demo_video', 'aegis_demo.webm');
const FRAME_DURATION  = 4;     // seconds each slide is shown
const FPS             = 24;
const W               = 1920;
const H               = 1080;

const FFMPEG_BIN = path.join(
  os.homedir(),
  'AppData', 'Local', 'ms-playwright', 'ffmpeg-1011', 'ffmpeg-win64.exe'
);

// ── Captions ─────────────────────────────────────────────────────────────────
const SLIDES = [
  { key: 'step_01_login',              caption: 'Aegis — Medical Digital Twin  |  Kaggle × Google Agentic AI Capstone' },
  { key: 'step_02_patient_dashboard',  caption: 'Role-Based Dashboards  |  Patient, Doctor, and Admin views' },
  { key: 'step_03_submit_event_form',  caption: 'Patient submits a real-time glucose reading (glucose=180, insulin=4, carbs=60)' },
  { key: 'step_04_agent_pipeline',     caption: 'Multi-agent pipeline fires  |  Ingestion → Twin → Explanation Agents' },
  { key: 'step_05_simulation_form',    caption: 'Run a "What If" insulin adjustment simulation (+2.0 units)' },
  { key: 'step_06_simulation_results', caption: 'ExplanationAgent generates a natural-language outcome prediction' },
  { key: 'step_07_doctor_dashboard',   caption: 'Doctors review all assigned patients in real time' },
  { key: 'step_08_admin_dashboard',    caption: 'Admins monitor full system health — DB, Redis, RabbitMQ' },
  { key: 'step_09_swagger_docs',       caption: 'RESTful API documented with interactive FastAPI Swagger UI' },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
function ensureDir(d) { if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); }

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

async function compositeSlide(slide, slideIndex, totalSlides) {
  const canvas = createCanvas(W, H);
  const ctx    = canvas.getContext('2d');

  // ── Background ──────────────────────────────────────────────────────────────
  ctx.fillStyle = '#0d0d1a';
  ctx.fillRect(0, 0, W, H);

  // ── Screenshot (centered, fit inside content area) ─────────────────────────
  const imgFile = path.join(SCREENSHOTS_DIR, `${slide.key}.png`);
  if (fs.existsSync(imgFile)) {
    const img   = await loadImage(imgFile);
    const scale = Math.min((W - 0) / img.width, (H - 100) / img.height);
    const iw    = img.width  * scale;
    const ih    = img.height * scale;
    const ix    = (W - iw) / 2;
    const iy    = 56 + ((H - 100 - ih) / 2);  // reserve 56px top, 100px bottom
    ctx.drawImage(img, ix, iy, iw, ih);
  }

  // ── Top banner ─────────────────────────────────────────────────────────────
  const topGrad = ctx.createLinearGradient(0, 0, W, 0);
  topGrad.addColorStop(0,   '#1a1a3e');
  topGrad.addColorStop(0.5, '#0f3460');
  topGrad.addColorStop(1,   '#1a1a3e');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, W, 52);

  ctx.font      = 'bold 22px sans-serif';
  ctx.fillStyle = '#e0e0ff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('⚕  AEGIS — Medical Digital Twin  |  Kaggle × Google Agentic AI Capstone  ⚕', W / 2, 26);

  // ── Bottom caption bar ─────────────────────────────────────────────────────
  const botGrad = ctx.createLinearGradient(0, H - 96, W, H);
  botGrad.addColorStop(0, '#0d0d1a');
  botGrad.addColorStop(1, '#16213e');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, H - 96, W, 96);

  // Caption text (wrapped)
  ctx.font      = 'bold 24px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const captionLines = wrapText(ctx, slide.caption, W - 200);
  const lineH = 32;
  const startY = H - 96 + (96 - captionLines.length * lineH) / 2 + lineH / 2;
  captionLines.forEach((line, li) => {
    ctx.fillText(line, W / 2, startY + li * lineH);
  });

  // Step counter (bottom-right)
  ctx.font      = '18px sans-serif';
  ctx.fillStyle = '#7878aa';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`${slideIndex + 1} / ${totalSlides}`, W - 24, H - 8);

  // Progress bar
  const progress = (slideIndex + 1) / totalSlides;
  ctx.fillStyle = '#1a1a3e';
  ctx.fillRect(0, H - 4, W, 4);
  const barGrad = ctx.createLinearGradient(0, 0, W * progress, 0);
  barGrad.addColorStop(0, '#4facfe');
  barGrad.addColorStop(1, '#00f2fe');
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, H - 4, W * progress, 4);

  return canvas.toBuffer('image/png');
}

// ── Main ──────────────────────────────────────────────────────────────────────
(async () => {
  ensureDir(FRAMES_DIR);
  ensureDir(path.dirname(VIDEO_OUT));

  if (!fs.existsSync(FFMPEG_BIN)) {
    console.error(`❌ FFmpeg not found at: ${FFMPEG_BIN}`);
    process.exit(1);
  }
  console.log(`✅ FFmpeg: ${FFMPEG_BIN}\n`);

  // Check which slides have screenshots
  const available = SLIDES.filter(s =>
    fs.existsSync(path.join(SCREENSHOTS_DIR, `${s.key}.png`))
  );
  console.log(`📸 Found ${available.length}/${SLIDES.length} screenshots\n`);

  // ── Phase 1: Composite all slide buffers ──────────────────────────────────
  const framesPerSlide = FRAME_DURATION * FPS;  // 4s × 24fps = 96 frames
  const slideBuffers = [];
  for (let si = 0; si < available.length; si++) {
    const slide = available[si];
    process.stdout.write(`🎨 Rendering slide ${si + 1}/${available.length}: ${slide.key} ...`);
    const buf = await compositeSlide(slide, si, available.length);
    slideBuffers.push({ buf, slide });
    console.log(` ✅`);
  }

  const totalFrames = available.length * framesPerSlide;
  console.log(`\n✅ Total frames to stream: ${totalFrames}`);
  console.log(`🎬 Encoding video → ${VIDEO_OUT}\n`);

  // ── Phase 2: Stream PNG frames into FFmpeg via stdin (image2pipe) ──────────
  // Playwright's FFmpeg only has: image2pipe demuxer, mjpeg parser/decoder, libvpx, webm
  // We use the mjpeg decoder path but feed PNG — actually mjpeg != PNG.
  // The only supported input path without drawtext/scale is pipe:0 + image2pipe + mjpeg.
  // But PNG is not MJPEG. Instead, use the -f image2pipe + -vcodec png trick:
  const ffArgs = [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'png',
    '-framerate', String(FPS),
    '-i', 'pipe:0',
    '-c:v', 'libvpx',
    '-b:v', '6M',
    '-auto-alt-ref', '0',
    VIDEO_OUT,
  ];

  console.log(`Running: ffmpeg ${ffArgs.join(' ')}\n`);

  await new Promise((resolve, reject) => {
    const ff = spawn(FFMPEG_BIN, ffArgs, {
      stdio: ['pipe', 'inherit', 'inherit'],
      shell: false,
    });

    ff.on('error', reject);
    ff.on('close', code => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg exited with code ${code}`));
    });

    // Write all frames to ffmpeg stdin
    (async () => {
      let written = 0;
      for (const { buf } of slideBuffers) {
        for (let f = 0; f < framesPerSlide; f++) {
          await new Promise((res, rej) => {
            if (!ff.stdin.write(buf)) {
              ff.stdin.once('drain', res);
            } else {
              setImmediate(res);
            }
          });
          written++;
          if (written % 96 === 0) {
            process.stdout.write(`\r   Piping frame ${written}/${totalFrames}...`);
          }
        }
      }
      console.log(`\r   Piped ${written} frames. Flushing...         `);
      ff.stdin.end();
    })().catch(reject);
  });

  const size = (fs.statSync(VIDEO_OUT).size / (1024 * 1024)).toFixed(1);
  console.log(`\n✅ Video created successfully!`);
  console.log(`📁 ${VIDEO_OUT}`);
  console.log(`📐 ${W}×${H} @ ${FPS}fps  |  ~${available.length * FRAME_DURATION}s  |  ${size} MB`);
  console.log(`\n💡 Open the video with VLC, Edge, Chrome, or any WebM-compatible player.`);
})();
