/**
 * Telar Story – Next-Story Card
 *
 * The card that leads to the next story, one position after the last step as
 * the intro is one before the first. The story layout writes it, hidden, on a
 * site that reads its stories in order; this module shows it, hides it and
 * fills in its picture.
 *
 * It is a position and not a step. state.steps never holds it, and while it is
 * shown state.currentIndex stays on the last step, so the counter, the
 * fragment and the share link all go on naming that step. `lastPosition()` is
 * how far a reader can go, in step indices; `state.steps.length` remains the
 * answer to whether an index is a step.
 *
 * Two things are kept apart: where the card is, and whether it is shown. The
 * scroll engine carries it up over the last step frame by frame, as it carries
 * the first card over the intro, and all that way the reader is still on the
 * last step. It is shown once it covers the screen. Only then does it take
 * focus, are the cards and plates behind it inert, and is the last step's
 * player stopped.
 *
 * A story in an embed has no card to reach, nor does one with no steps, nor a
 * page the layout wrote no card in. A protected story starts only once it has
 * been unlocked, and has no steps until then.
 *
 * @version v1.8.4
 */

import { state } from './state.js';
import { moveSecondsNow } from './card-height.js';
import { closeAllPanels } from './panels.js';
import { updateObjectCredits } from './viewer.js';
import { reSnapActiveViewer } from './iiif-card.js';
import {
  upgradeIIIFThumbnailUrl,
  resolveManifestThumbnail,
  resolveInfoJsonThumbnail,
} from '../iiif-thumbnails/resolve.js';

/** How near its rest, as a share of the viewport, the card counts as there. */
const REST_TOLERANCE = 0.001;

/** The card's transform when it waits off the bottom of the screen. */
const OFF_SCREEN = 'translateY(100%)';

/** The timer that hides the card once its slide off the screen has ended. */
let _hideTimer = null;

/** The elements showNextCard made inert, for hideNextCard to give back. */
let _covered = [];

/** The window the last step was framed in when the card covered it. */
let _framedIn = null;

const _card = () => document.querySelector('[data-next-story]');

// ── How far the story goes ───────────────────────────────────────────────────

/**
 * Whether this page has a next-story card the reader can reach.
 *
 * @returns {boolean}
 */
export function hasNextCard() {
  return !state.isEmbed && state.steps.length > 0 && _card() !== null;
}

/**
 * The last position the reader can reach, as a step index: the last step, or
 * one more where the next-story card follows it.
 *
 * @returns {number}
 */
export function lastPosition() {
  return state.steps.length - 1 + (hasNextCard() ? 1 : 0);
}

// ── Where the card is ────────────────────────────────────────────────────────

/**
 * Put the card a fraction of the way up the screen: 0 is off the bottom, 1 is
 * at rest over the last step. The stylesheet's transition makes it a slide,
 * except while the reader's own scroll is writing every frame.
 *
 * @param {number} fraction
 */
function _placeCard(fraction) {
  const card = _card();
  if (fraction <= 0) {
    _sendOffScreen(card);
    return;
  }

  clearTimeout(_hideTimer);
  _hideTimer = null;
  if (card.hidden) {
    card.inert = !state.nextCardShown;
    card.style.transform = OFF_SCREEN;
    card.hidden = false;
    void card.offsetHeight;  // the slide starts from off the screen
  }
  const transform = fraction >= 1 ? 'translateY(0)' : `translateY(${(1 - fraction) * 100}%)`;
  if (card.style.transform !== transform) card.style.transform = transform;
}

/** Send the card off the bottom, and hide it once it has gone. */
function _sendOffScreen(card) {
  if (card.hidden || _hideTimer) return;
  card.style.transform = OFF_SCREEN;
  _hideTimer = setTimeout(() => {
    _hideTimer = null;
    card.hidden = true;
  }, moveSecondsNow() * 1000 + 100);
}

/**
 * Take the card to where a scroll position puts it.
 *
 * Between the last step and the card it follows only the reader's own scroll.
 * A move the story makes states its landing before it starts, and slides the
 * card there on its transition.
 *
 * @param {number} position - Scroll position: 0 is the intro, 1 is step 0.
 */
export function moveNextCardTo(position) {
  if (!hasNextCard()) return;

  const fraction = position - state.steps.length;
  if (fraction >= 1 - REST_TOLERANCE) {
    showNextCard();
    return;
  }

  const scrubbing = document.querySelector('.card-stack')?.classList.contains('is-scrubbing');
  const passing = fraction > REST_TOLERANCE;
  const place = passing && scrubbing ? fraction : 0;
  if (state.nextCardShown) {
    hideNextCard(Math.min(Math.floor(position), state.steps.length) - 1, place);
  } else if (!passing || scrubbing) {
    _placeCard(place);
  }
}

// ── Showing and leaving it ───────────────────────────────────────────────────

/**
 * Show the card over the last step, which the story is already on.
 *
 * Nothing is left running behind it: an open panel is closed, a player is
 * stopped, and no plate stays the active one. What it covers is inert, so
 * neither the keyboard nor a screen reader can reach it.
 */
export function showNextCard() {
  if (state.nextCardShown || !hasNextCard()) return;

  if (state.panelStack.length > 0) closeAllPanels();
  state.nextCardShown = true;
  _placeCard(1);

  const card = _card();
  card.inert = false;
  _covered = [...card.parentElement.children].filter((el) => el !== card && !el.inert);
  _covered.forEach((el) => { el.inert = true; });

  _framedIn = { w: window.innerWidth, h: window.innerHeight };
  _stopPlateBehind();
  document.getElementById('step-counter')?.classList.add('d-none');
  updateObjectCredits('');

  loadNextCardImage();
  _focus(card);
}

/**
 * Leave the card for the story.
 *
 * Back on the last step, everything is as the card found it: the plate is the
 * active one again with the framing it had, and a player goes on as it does
 * when a reader walks back to its step. A jump past the last step leaves the
 * plate to the jump, unless the step it goes to is drawn on the same one.
 *
 * @param {number} [target] - Step the reader goes to, -1 for the intro.
 * @param {number} [fraction] - How far up the screen the card still is.
 */
export function hideNextCard(target = state.steps.length - 1, fraction = 0) {
  if (!state.nextCardShown) return;

  state.nextCardShown = false;
  _card().inert = true;
  _placeCard(fraction);
  _covered.forEach((el) => { el.inert = false; });
  _covered = [];

  if (target >= 0) _restoreStep(target);
  _focus(state.textCards[target] || state.titleCards[target]
    || document.querySelector('.story-intro'));
}

/** Give the step the reader returns to its plate, counter and credit back. */
function _restoreStep(target) {
  const plate = _plateBehind();
  if (plate && state.stepToScene[target] === state.stepToScene[state.steps.length - 1]) {
    plate.container.classList.add('is-active');
    if (plate.isReady === undefined) {
      plate.center();  // a player, which starts again; an image keeps its framing
    } else if (_framedIn.w !== window.innerWidth || _framedIn.h !== window.innerHeight) {
      reSnapActiveViewer();
    }
  }
  document.getElementById('step-counter')?.classList.remove('d-none');
  updateObjectCredits(state.stepsData[target]?.object || '');
}

/**
 * Stand down the plate the card covers, and the player on it.
 *
 * A Google Drive preview has no controls to pause it with, so its frame is
 * replaced by a fresh copy, which starts stopped. Giving the same frame its
 * address again would put an entry in the browser's history.
 */
function _stopPlateBehind() {
  const plate = _plateBehind();
  if (!plate) return;
  plate.deactivate();
  if (plate.container.dataset.cardType === 'google-drive') {
    const frame = plate.container.querySelector('iframe.video-iframe');
    frame?.replaceWith(frame.cloneNode(false));
  }
}

/** The plate the last step is drawn on; a section step has none. */
function _plateBehind() {
  return state.viewerPlates[state.stepToScene[state.steps.length - 1]];
}

/**
 * Move focus to the card or to the step being returned to.
 *
 * Neither is a control, so each takes a tabindex only for as long as it holds
 * focus. A dialog open over the story keeps the focus it holds.
 *
 * @param {HTMLElement|null} el
 */
function _focus(el) {
  if (!el || document.querySelector('.modal.show')) return;
  el.tabIndex = -1;
  el.addEventListener('blur', () => el.removeAttribute('tabindex'), { once: true });
  el.focus({ preventScroll: true });
}

// ── Its keys ─────────────────────────────────────────────────────────────────

const ARROW_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/**
 * Give a key to the link or button of the card it was pressed on.
 *
 * Space opens a link, since the card's links are drawn as buttons, and the
 * arrow keys do nothing there. Both are cancelled, because the browser would
 * scroll the page with them and the scroll moves the story. Enter is the
 * browser's own. Every other key stays the story's.
 *
 * @param {KeyboardEvent} e
 * @returns {boolean} Whether the key was the control's.
 */
export function cardControlTookKey(e) {
  if (!state.nextCardShown) return false;
  const control = e.target?.closest?.('[data-next-story] a, [data-next-story] button');
  if (!control) return false;

  if (ARROW_KEYS.has(e.key)) {
    e.preventDefault();
    return true;
  }
  if (e.key !== ' ') return false;
  if (control.tagName === 'A') {
    e.preventDefault();
    if (!e.repeat) control.click();
  }
  return true;
}

// ── Its picture ──────────────────────────────────────────────────────────────

/** The home page's icons for an object that has a player and no picture. */
const MEDIA_ICONS = {
  Video: ['video-thumbnail', '<polygon points="6 3 20 12 6 21 6 3"/>'],
  Audio: ['audio-thumbnail', '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>'],
};

/**
 * Fill in the card's picture, the first time it is asked for: the one the home
 * page shows for the same object, or its icon for a video or an audio object.
 *
 * Card-pool asks as the reader nears the end of the story, so a reader who
 * never gets there fetches nothing.
 */
export function loadNextCardImage() {
  if (!hasNextCard()) return;
  const holder = _card().querySelector('.next-story-image');
  if (!holder || holder.dataset.requested) return;
  holder.dataset.requested = 'true';

  const icon = MEDIA_ICONS[holder.dataset.mediaType];
  if (icon) {
    holder.innerHTML = `<div class="${icon[0]}"><svg class="media-type-icon" xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon[1]}</svg></div>`;
    return;
  }

  _pictureUrls(holder.dataset)
    .then((urls) => _showPicture(holder, urls))
    .catch((error) => {
      console.error('Next-story card: no picture for', holder.dataset.objectId, error);
      _dropPicture(holder);
    });
}

/**
 * The addresses to try for an object's picture, best first, in the order the
 * home page looks for them (iiif-thumbnails/home.js): the object's own
 * thumbnail, its remote manifest, its local tiles. The picture covers half the
 * screen, so a size larger than a home-page card's is asked for, with the home
 * page's own behind it for a server that has nothing larger.
 *
 * @param {DOMStringMap} data - The holder's data attributes
 * @returns {Promise<string[]>}
 */
async function _pictureUrls({ objectId, infoJson }) {
  const object = (window.objectsData || []).find((o) => o.object_id === objectId);
  if (object?.thumbnail?.trim()) {
    return [upgradeIIIFThumbnailUrl(object.thumbnail), object.thumbnail];
  }
  if (object?.iiif_manifest) {
    const url = await resolveManifestThumbnail(object.iiif_manifest, '!800,800');
    return [url, url?.replace('/full/!800,800/', '/full/!400,400/')];
  }
  return [await resolveInfoJsonThumbnail(infoJson, 800)];
}

/** Put in the first address that loads, or drop the picture if none does. */
function _showPicture(holder, urls) {
  const [url, ...rest] = [...new Set(urls)].filter(Boolean);
  if (!url) {
    _dropPicture(holder);
    return;
  }
  const img = document.createElement('img');
  img.alt = '';
  img.onload = () => holder.replaceChildren(img);
  img.onerror = () => _showPicture(holder, rest);
  img.src = url;
}

/** Give the picture's half of the card to the text. */
function _dropPicture(holder) {
  holder.hidden = true;
  _card().classList.remove('next-story-card--with-image');
}
