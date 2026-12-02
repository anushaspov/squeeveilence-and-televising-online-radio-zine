/*
  AUDIO.JS: the mix player.

  The video and the audio are SEPARATE. The video loops silently on its own in video.js.

  CODING VOCAB CHEAT SHEET 
    const      a named box whose contents won't be reassigned
    let        a named box whose contents can change later
    function   a named block of instructions you can run whenever you like
    event      something that happens (a click, a time update)
    //         a comment: the computer ignores it, it's a note for humans
*/


/* =========================================================
   1. SETTINGS
   ========================================================= */

// Your mix. It sits in the same folder as index.html, so the path is just
// its file name. Spelling and capitals must match exactly.
const AUDIO_SRC = 'anusha_sgr_bush_edited.wav';

// How loud, from 0 (silent) to 1 (full).
const AUDIO_VOLUME = 1;


/* =========================================================
   2. GRAB THE PAGE ELEMENTS WE NEED
   ========================================================= */

const audio      = document.getElementById('audio');        // the (invisible) audio itself
const playButton = document.getElementById('audio-play');   // the play / pause button
const seekBar    = document.getElementById('audio-seek');   // the slider you can drag
const timeLabel  = document.getElementById('audio-time');   // the "0:00 / 52:10" text

audio.src = AUDIO_SRC;
audio.volume = AUDIO_VOLUME;
audio.loop = false;       // a mix plays once. When it ends, the button goes back to "play"


/* =========================================================
   3. HELPER: TURN SECONDS INTO "m:ss"
   Example: 125 seconds becomes "2:05".
   ========================================================= */

function formatTime(totalSeconds) {

  // If the length isn't known yet, show zero instead of "NaN".
  if (!isFinite(totalSeconds)) totalSeconds = 0;

  const minutes = Math.floor(totalSeconds / 60);                       // whole minutes
  const seconds = String(Math.floor(totalSeconds % 60)).padStart(2, '0');  // leftover seconds, 2 digits

  return minutes + ':' + seconds;
}

// Update the slider position and the time text to match the audio.
function showProgress() {
  seekBar.value = audio.currentTime;
  timeLabel.textContent = formatTime(audio.currentTime) + ' / ' + formatTime(audio.duration);
}


/* =========================================================
   4. THE PLAY / PAUSE BUTTON
   Only this button starts or stops the mix. The video is not involved.
   ========================================================= */

playButton.addEventListener('click', () => {
  if (audio.paused) {
    audio.play().catch(() => {});    // start the mix
  } else {
    audio.pause();                   // stop the mix (it keeps its place)
  }
});

// These fire whenever the audio actually starts or stops, however that happened.
// Using them (instead of changing the button inside the click) keeps the
// button honest.
audio.addEventListener('play', () => {
  playButton.textContent = 'pause mix';
  playButton.setAttribute('aria-pressed', 'true');
});

audio.addEventListener('pause', () => {
  playButton.textContent = 'play mix';
  playButton.setAttribute('aria-pressed', 'false');
});

// When the mix reaches the end, go back to the start, ready to play again.
audio.addEventListener('ended', () => {
  audio.currentTime = 0;
  showProgress();
});


/* =========================================================
   5. THE PROGRESS SLIDER
   ========================================================= */

// Once the browser knows how long the mix is, we can set up the slider.
audio.addEventListener('loadedmetadata', () => {
  seekBar.max = audio.duration;     // the slider's far right = the end of the mix
  seekBar.disabled = false;
  showProgress();
});

// As the mix plays, move the slider along.
audio.addEventListener('timeupdate', showProgress);

// When the visitor drags the slider, jump the audio to that moment.
seekBar.addEventListener('input', () => {
  audio.currentTime = Number(seekBar.value);
});

// If the file can't be found, say so instead of a button that does nothing.
audio.addEventListener('error', () => {
  timeLabel.textContent = 'audio not found. check the file name';
  playButton.disabled = true;
});
