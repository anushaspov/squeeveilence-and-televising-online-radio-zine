/*
  SCRIPT.JS: what the page DOES.

  THE BIG IDEA
  The chat looks like a chat room, but it is really a short list of
  questions. Nothing appears by itself: each CLICK in the chat panel brings
  the next question. Only a few stay on screen; the oldest fades away as a
  new one arrives. When we reach the end of the list we go back to the start.
  Nobody is typing. Nobody replies. That is the point.

  How this code works: 
    1. Keep the questions in a list (section 1).
    2. Each time the visitor clicks, take the NEXT one and add it to the page (section 5).
    3. When the list is done, it will start again from the first one.

  VOCABULARY FOR NEW CODERS
    const      a named box whose contents won't be reassigned
    let        a named box whose contents can change later
    function   a named block of instructions you can run whenever you like
    array      a list, written in [square brackets]
    object     a bundle of named facts, written in { curly braces }
    //         a comment: the computer ignores it, it's a note for humans
*/


/* =========================================================
   1. THE MESSAGES (this is the part you will edit most)
   Each message has two facts:
     user = the name shown above the message
     text = the question itself (all lowercase, like a chat)
   Messages are separated by commas. Add, delete or reorder freely,
   just keep the brackets, quote marks and commas tidy.

   These are YOUR shortlist, in your words. Two small changes to check:
   - Your third line ended with a stray "recording?", so I left that off.
   The usernames are placeholders. Change them to anything you like.
   ========================================================= */

const MESSAGES = [
  { user: 'listener_01', text: 'when did being watched start feeling like being looked after?' },
  { user: 'listener_02', text: 'is squeeveillance just surveillance with better lighting?' },
  { user: 'listener_03', text: 'if it’s cute, do i still get to ask who’s using this data for the wrong reasons?' },
  { user: 'listener_04', text: 'i wanted to see the face behind the mix, but what did we trade for this?' },
  { user: 'listener_05', text: 'feeling stuck in the screen' },
  { user: 'listener_06', text: 'we try to nurture anti-algorithm platforms yet we end up performing for another algorithm' },
  { user: 'listener_07', text: 'what tools are behind this image?' }
];

// Note: ’ is a curly apostrophe ( ’ ). We write it this way so the
// apostrophe can't break the quote marks around the text. A plain ' inside
// a 'quoted' piece of text would end it too early.


/* =========================================================
   2. SETTINGS YOU CAN CHANGE, AND THE PAGE ELEMENTS WE NEED
   ========================================================= */

// How many messages can be on screen at once. When a new one arrives and
// there are already this many, the oldest is removed from the top.
const MAX_MESSAGES = 3;

// Colours for the little dot beside each name (from your palette). COME BACK ADD MORE 
const DOT_COLOURS = ['#5780b7', '#abcba2'];   // blue, sage

// document.getElementById('name') finds the element in index.html
// that has id="name", so JavaScript can use it.
const chatLog    = document.getElementById('chat-log');     // where messages appear
const chatPanel  = document.getElementById('chat');         // the whole chat side panel
const askButton  = document.getElementById('next-prompt');  // the "next question" button
const emptyNote  = document.getElementById('chat-empty');   // "click to begin" note, shown until the first message


/* =========================================================
   3. THE STATE: facts that change while the page runs
   ========================================================= */

let nextIndex = 0;      // which message is next (0 means the first one)


/* =========================================================
   4. HELPER: THE CURRENT TIME, LIKE "14:07"
   ========================================================= */

function currentTime() {
  const now = new Date();                       // "new Date()" is the time right now

  // getHours() might give 7; padStart(2, '0') turns it into "07".
  // String(...) turns a number into text first, because padStart works on text.
  const hours   = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');

  return hours + ':' + minutes;                 // the + joins pieces of text together
}


/* =========================================================
   5. ADDING ONE MESSAGE TO THE PAGE
   ========================================================= */

function addMessage() {

  // The first click removes the "click to begin" note
  if (emptyNote) emptyNote.remove();

  // Take the next message from the list
  const message = MESSAGES[nextIndex];
  const position = nextIndex;                   // remember this one's position

  // THE LOOP: move to the next message, and go back to 0 after the last one.
  // % is "remainder after dividing". Example: with 7 messages,
  // after message 6 we get (6 + 1) % 7 = 0, so we are back at the start.
  nextIndex = (nextIndex + 1) % MESSAGES.length;

  // Before adding, check whether the reader is near the bottom of the chat.
  // If they have scrolled UP to re-read something, we won't yank them down.
  const nearBottom =
    chatLog.scrollHeight - chatLog.scrollTop - chatLog.clientHeight < 60;

  // ---- Build the message, piece by piece, in memory ----

  // The outer box:  <div class="message"> ... </div>
  const box = document.createElement('div');
  box.className = 'message';

  // The top line (dot, name, time):  <div class="meta"> ... </div>
  const meta = document.createElement('div');
  meta.className = 'meta';

  // The dot. Its colour alternates between the colours in the list.
  const dot = document.createElement('span');
  dot.className = 'dot';
  dot.style.background = DOT_COLOURS[position % DOT_COLOURS.length];

  // The username
  const user = document.createElement('span');
  user.className = 'user';
  user.textContent = message.user;

  // The time
  const time = document.createElement('span');
  time.className = 'time';
  time.textContent = currentTime();

  // The question itself. We use textContent (not innerHTML) so the words
  // are treated as plain text only, which is safer.
  const text = document.createElement('div');
  text.className = 'text';
  text.textContent = message.text;

  // ---- Put the pieces together, then onto the page ----
  meta.appendChild(dot);
  meta.appendChild(user);
  meta.appendChild(time);
  box.appendChild(meta);
  box.appendChild(text);
  chatLog.appendChild(box);        // appendChild adds it to the END of the list

  // Only MAX_MESSAGES (3) stay on screen: remove the oldest if there are too many.
  while (chatLog.children.length > MAX_MESSAGES) {
    chatLog.removeChild(chatLog.firstChild);
  }

  // If the reader was at the bottom, scroll down to show the new message
  if (nearBottom) {
    chatLog.scrollTop = chatLog.scrollHeight;
  }
}


/* =========================================================
   6. THE CLICK: EACH CLICK BRINGS THE NEXT MESSAGE
   addEventListener('click', function) means "when this is clicked,
   run this function". Nothing happens until someone clicks.

   We listen on the WHOLE chat panel, so a click anywhere in it works.
   The button in the header does the same thing, which means keyboard
   users can press Tab to reach it, then Enter or Space.
   ========================================================= */

chatPanel.addEventListener('click', () => {
  addMessage();       // show the next message
});

// A pressed Enter or Space on the button already counts as a click, so
// the panel listener above covers it. Nothing extra is needed.


/* =========================================================
   9. TRACKLIST MARQUEE
   Each track row hides a <marquee> (scrolling text). CSS shows it on hover.

   Two small jobs for JavaScript:

   a) START IT FROM THE BEGINNING each time. Browsers don't start a
      marquee that was hidden when the page loaded, so on every hover we
      swap in a fresh copy. A fresh copy always starts scrolling from the
      far right edge.

   b) RESPECT "REDUCE MOTION". Some people set their device to reduce
      motion. For them we freeze the text with stop(), a built-in command
      of the <marquee> tag.
   ========================================================= */

const marqueeReduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function restartMarquee(row) {
  const old   = row.querySelector('marquee');   // the hidden scrolling text in this row
  const fresh = old.cloneNode(true);            // an identical copy (true = include its text)
  old.replaceWith(fresh);                       // swap the copy in: it starts scrolling
  if (marqueeReduceMotion) fresh.stop();               // frozen for people who asked for less motion
}

document.querySelectorAll('#track-list li').forEach((row) => {
  row.addEventListener('mouseenter', () => restartMarquee(row));   // pointer arrives
  row.addEventListener('focus',      () => restartMarquee(row));   // keyboard arrives (Tab)
});


/* =========================================================
   TRY CHANGING THESE (one at a time) TO LEARN
   - Add a new line to MESSAGES (copy one line, change user and text).
   - Change MAX_MESSAGES to 1, then to 6. How does the room feel with
     one voice, and with many?
   - Change DOT_COLOURS to three colours from your palette.
   ========================================================= */
