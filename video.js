/*
  VIDEO.JS: the video player (one preset video, on loop).

  THE BIG IDEA
  A hidden <video> plays your clip on a loop. About 60 times per second we:
    1. copy the current video frame onto a canvas,
    2. damage it a little (soft blur, ghosting, banding, glitch blocks),
    3. show the damaged version instead.

  THE HOVER IDEA
  While the pointer is over the video, the picture slowly sinks away from
  the edges and black shows around it, as if the frame is being removed
  from the room. Move away and it very slowly drifts back.
  The longer you play with it, the further away it gets.

  Everything you might want to change is in section 1, as named constants.

  VOCABULARY FOR NEW CODERS
    const      a named box whose contents won't be reassigned
    let        a named box whose contents can change later
    function   a named block of instructions you can run whenever you like
    event      something that happens (the pointer enters, a key is pressed)
    //         a comment: the computer ignores it, it's a note for humans
*/


/* =========================================================
   1. CONSTANTS: THE SETTINGS FOR HOW THE VIDEO LOOKS AND BEHAVES
   Change a number, save, refresh, and see what happens.
   ========================================================= */

// --- WHICH VIDEO ---
// The path is relative to index.html. Your clip sits in the SAME folder as
// index.html, so the path is just its file name. Spelling and capitals must
// match exactly (GitHub Pages is case-sensitive).
const VIDEO_SRC = 'anushaSGR_clip1.mp4';

// --- WHERE THE VIDEO SITS IN ITS FRAME ---
// 'cover'   = fill the whole frame, cropping the edges if needed
// 'contain' = show the whole video, with black bars if needed
const VIDEO_FIT = 'cover';

// Which part of the video stays in view when it is cropped.
// Two percentages: left-to-right, then top-to-bottom.
// '50% 50%' is the centre. '0% 50%' keeps the left edge. '50% 0%' keeps the top.
const VIDEO_POSITION = '50% 50%';

// The biggest side (in pixels) the canvas may have. Big phone videos make
// the page slow, and the look is soft anyway. Lower = faster, higher = sharper.
const MAX_SIZE = 1280;

// --- THE LOOK (these were your slider settings) ---
const SOFTNESS      = 22;   // bigger = blurrier            (2 to 30)
const COLOUR_LEVELS = 15;   // fewer = more colour banding  (4 to 48)
const GHOSTING      = 21;   // trails of past frames        (0 to 90)
const SMEAR         = 0;    // sideways streaks per frame   (0 to 40)
const GLITCH_CHANCE = 43;   // % of frames with a block band (0 to 100)
const SPECKLE       = 0;    // white flecks                 (0 to 400)
const PASTEL        = 50;   // fades colour and contrast    (0 to 100)

// --- THE HOVER "SINKING" ---
// How small the picture gets at its smallest. 1 = full size, 0.35 = about a third.
const MIN_SCALE = 0.35;

// How many seconds of hovering it takes to reach that smallest size.
const SHRINK_SECONDS = 12;

// How many seconds it takes to return to full size once the pointer leaves.
// The picture ALWAYS returns. Make it bigger for a slower drift back.
const RECOVER_SECONDS = 3;


/* =========================================================
   2. GRAB THE PAGE ELEMENTS WE NEED
   document.getElementById('name') finds the element in index.html
   that has id="name", so JavaScript can use it.
   ========================================================= */

const area  = document.getElementById('video-area');   // the whole video box
const video = document.getElementById('video');         // the hidden video
const stage = document.getElementById('stage');         // the canvas you can see
const hint  = document.getElementById('hint');          // a message, only used if something goes wrong

// A canvas has "tools" for drawing, called a context. We store them as "ctx".
const ctx = stage.getContext('2d');

// SCRATCH CANVAS "tiny": never shown. Drawing the video onto it small throws
// away detail, which is what makes the image soft.
const tiny    = document.createElement('canvas');
const tinyCtx = tiny.getContext('2d', { willReadFrequently: true });

// SCRATCH CANVAS "band": used for the blocky glitch strip.
const band    = document.createElement('canvas');
const bandCtx = band.getContext('2d');

// Does this person's device ask for less motion? (true or false)
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Position the picture in its frame using the constants above
stage.style.objectFit      = VIDEO_FIT;
stage.style.objectPosition = VIDEO_POSITION;


/* =========================================================
   3. START THE VIDEO
   The video is completely separate from the audio (see audio.js).
   It plays silently, on its own, forever.

   THE LOOP: the video repeats because of  video.loop = true.
   Every time it reaches the end it jumps back to the start by itself.
   Nothing else in the page is affected when that happens.
   ========================================================= */

video.src = VIDEO_SRC;      // point the video at your file
video.loop = true;          // <-- THE VIDEO LOOPS HERE: start again when it ends
video.muted = true;         // silent. This also lets browsers autoplay it

// 'loadedmetadata' fires once the video has told us its size.
video.addEventListener('loadedmetadata', () => {

  // Shrink big videos so the longest side fits MAX_SIZE.
  // Math.min picks the smaller number, so we never ENLARGE a small video.
  const fit = Math.min(1, MAX_SIZE / Math.max(video.videoWidth, video.videoHeight));

  stage.width  = Math.round(video.videoWidth  * fit);
  stage.height = Math.round(video.videoHeight * fit);
});

// Try to play. Some browsers refuse to autoplay; if so, ask for one click.
video.play().catch(() => {
  hint.textContent = 'click to play';
  hint.classList.remove('hidden');
  area.addEventListener('click', () => {
    video.play();
    hint.classList.add('hidden');
  }, { once: true });          // { once: true } = only listen for the first click
});

// If the file can't be found or played, say so instead of showing nothing.
video.addEventListener('error', () => {
  hint.textContent = 'video not found. check the file name and folder';
  hint.classList.remove('hidden');
});

// If the visitor switches to another tab, pause the video; resume on return.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    video.pause();
  } else {
    video.play().catch(() => {});
  }
});


/* =========================================================
   4. THE HOVER: SINKING AWAY
   We track one number called "progress":
     0 = full size, 1 = as small as MIN_SCALE.
   While the pointer is over the video, progress creeps up.
   When it leaves, progress slowly creeps back down.
   ========================================================= */

let pointerInside = false;   // is the pointer over the video right now?
let keyboardFocus = false;   // is someone on the video using the keyboard?
let hovering = false;        // true if either of the above is true
let progress = 0;        // 0 to 1, how far "sunk" the picture is
let lastTime = null;     // timestamp of the previous frame, to measure time passed

// Events: "when this happens, run this function".
area.addEventListener('pointerenter', () => { pointerInside = true;  });
area.addEventListener('pointerleave', () => { pointerInside = false; });

// Keyboard users can't hover, so tabbing onto the video does the same.
// IMPORTANT: clicking the video also "focuses" it. If we counted that, the
// picture would stay small after the pointer left. So we only count focus
// that came from the keyboard, which is what ':focus-visible' checks.
area.addEventListener('focus', () => { keyboardFocus = area.matches(':focus-visible'); });
area.addEventListener('blur',  () => { keyboardFocus = false; });

// Work out the picture's size from "progress".
function updateScale(seconds) {

  // Sunk if the pointer is over the video OR the keyboard is on it
  hovering = pointerInside || keyboardFocus;

  if (reduceMotion) {
    // People who ask for less motion get one calm change, not a slow animation.
    progress = hovering ? 1 : 0;

  } else if (hovering) {
    // Move toward 1. Seconds passed divided by the total time = the step.
    progress = Math.min(1, progress + seconds / SHRINK_SECONDS);

  } else {
    // Move back toward 0 (full size). Always happens once you leave.
    progress = Math.max(0, progress - seconds / Math.max(RECOVER_SECONDS, 0.1));
  }

  // EASING: it sinks quickly at first, then slows down, like something
  // drifting away. (1 - (1 - p)^2 is a simple "ease out" curve.)
  const eased = 1 - (1 - progress) * (1 - progress);

  // Turn eased progress into a size between 1 and MIN_SCALE
  const size = 1 - (1 - MIN_SCALE) * eased;

  // scale(0.5) draws the canvas at half size, from its centre.
  // The black behind it (see styles.css) shows around the edges.
  stage.style.transform = 'scale(' + size + ')';
}


/* =========================================================
   5. THE DRAW LOOP
   draw() runs about 60 times per second, once per screen refresh.
   Each run produces one damaged frame.
   ========================================================= */

// Can we read the pixels of the video? If the page was opened by double-clicking
// the file, some browsers treat that as "unsafe" and block it. We try once and,
// if blocked, simply skip the colour-banding step. Everything else still works.
let canReadPixels = true;

function draw(time) {

  // How many seconds since the last frame (capped, so switching tabs doesn't jump)
  if (lastTime === null) lastTime = time;
  const seconds = Math.min((time - lastTime) / 1000, 0.1);
  lastTime = time;

  updateScale(seconds);

  // video.readyState 2 or higher means "there is a frame I can draw".
  if (video.readyState >= 2 && stage.width > 0) {

    const w = stage.width;
    const h = stage.height;

    /* ---- STEP A: SOFTEN ----
       Draw the video onto the small scratch canvas. The browser averages
       many pixels into each tiny one, so detail is lost. */
    tiny.width  = Math.max(2, Math.floor(w / SOFTNESS));
    tiny.height = Math.max(2, Math.floor(h / SOFTNESS));
    tinyCtx.drawImage(video, 0, 0, tiny.width, tiny.height);

    /* ---- STEP B: BANDING (fewer colours) ----
       getImageData gives every pixel as numbers:
         [red, green, blue, alpha,  red, green, blue, alpha, ...]  (each 0-255) */
    if (canReadPixels) {
      try {
        const image  = tinyCtx.getImageData(0, 0, tiny.width, tiny.height);
        const pixels = image.data;

        // "step" is the gap between the colour values we allow.
        const step = 255 / (COLOUR_LEVELS - 1);

        // Loop through the list 4 numbers at a time (one pixel per round).
        for (let i = 0; i < pixels.length; i += 4) {
          // Divide by step, round, multiply back: this "snaps" each value
          // to the nearest allowed level.
          pixels[i]     = Math.round(pixels[i]     / step) * step;   // red
          pixels[i + 1] = Math.round(pixels[i + 1] / step) * step;   // green
          pixels[i + 2] = Math.round(pixels[i + 2] / step) * step;   // blue
        }
        tinyCtx.putImageData(image, 0, 0);

      } catch (error) {
        // The browser blocked reading pixels. Stop trying, and carry on without banding.
        canReadPixels = false;
        console.log('Banding skipped: open the page through Live Server or GitHub Pages to enable it.');
      }
    }

    /* ---- STEP C: SCALE UP SMOOTHLY, WITH GHOSTING ----
       Smoothing ON = soft enlargement. We do NOT clear the canvas first, and
       draw the new frame see-through, so movement leaves soft trails. */
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = 1 - GHOSTING / 100;
    ctx.drawImage(tiny, 0, 0, w, h);
    ctx.globalAlpha = 1;

    /* ---- STEP D: HORIZONTAL SMEAR ----
       Stretch random 1-pixel rows into streaks. (Off while SMEAR is 0.) */
    for (let i = 0; i < SMEAR; i++) {
      const y      = Math.floor(Math.random() * h);
      const streak = Math.floor(2 + Math.random() * 25);
      ctx.drawImage(stage, 0, y, w, 1,   0, y, w, streak);
    }

    /* ---- STEP E: BLOCKY GLITCH BAND ----
       Sometimes shrink a strip a lot and blow it back up with smoothing OFF,
       leaving a stripe of tiny blocks, like broken compression. */
    if (Math.random() * 100 < GLITCH_CHANCE) {
      const bandHeight = Math.floor(h * (0.05 + Math.random() * 0.15));
      const y          = Math.floor(Math.random() * (h - bandHeight));
      const blockSize  = 16;                       // bigger = chunkier blocks

      band.width  = Math.max(1, Math.floor(w / blockSize));
      band.height = Math.max(1, Math.floor(bandHeight / blockSize));
      bandCtx.drawImage(stage, 0, y, w, bandHeight,   0, 0, band.width, band.height);

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(band, 0, y, w, bandHeight);
      ctx.imageSmoothingEnabled = true;
    }

    /* ---- STEP F: WHITE SPECKLE ---- (Off while SPECKLE is 0.) */
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    for (let i = 0; i < SPECKLE; i++) {
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }

    /* ---- STEP G: PASTEL WASH ----
       CSS filters change how the canvas LOOKS without touching its pixels. */
    stage.style.filter =
      'contrast('   + (1 - PASTEL * 0.004) + ') ' +
      'brightness(' + (1 + PASTEL * 0.002) + ') ' +
      'saturate('   + (1 - PASTEL * 0.006) + ')';
  }

  // Ask the browser to run draw() again before the next screen refresh.
  requestAnimationFrame(draw);
}

// Start the loop
requestAnimationFrame(draw);


/* =========================================================
   TRY CHANGING THESE (one at a time) TO LEARN
   - MIN_SCALE: try 0.15 (almost gone) and 0.7 (barely moves).
   - SHRINK_SECONDS: try 3, then 40. How does the feeling change?
   - RECOVER_SECONDS: try 20 for a slow drift back, or 0.5 for a snap.
   - VIDEO_FIT: try 'contain'. VIDEO_POSITION: try '20% 50%'.
   - SOFTNESS and GHOSTING: how blurry can it get before it stops reading as an image?
   ========================================================= */
