// Copyright (c) 2026 Stubaggs
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

(function () {
  'use strict';

  const el = (id) => document.getElementById(id);
  const app = el('app');
  const locked = el('locked');
  const results = el('results');
  const resultsStatus = el('results-status');
  const queueList = el('queue');
  const playedList = el('played');
  const searchInput = el('search');
  const toastEl = el('toast');

  let party = null;
  // Whether a radio station is playing, for the line under the search box.
  let onStation = false;
  // Whether Roon allows a skip now (can_skip in the queue data). Hidden until known.
  let canSkip = false;
  let started = false;
  let expandedKey = null;
  let searchTimer = null;
  let lastResults = [];

  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  async function api(path, options) {
    // With the session cookie: older browsers' fetch leaves cookies out unless
    // asked (the default changed in Chrome 72, Firefox 61 and Safari 12.1).
    const res = await fetch(path, Object.assign({ credentials: 'same-origin', headers: { 'Content-Type': 'application/json' } }, options));
    const body = await res.json().catch(() => ({}));
    if (res.status === 401 || res.status === 403) {
      // Party Off answers "closed": requests are over, not the guest's link.
      // No session (a new party, or it ran out): opening /GuestHub again lets
      // the guest back in, once; if that didn't help (cookies blocked), say so.
      if (body.error !== 'closed' && rejoin()) throw new Error('no_session');
      showLocked(body.error === 'closed' ? 'closed' : 'locked', body.playlist === true, body.party_name);
      throw new Error('no_session');
    }
    // Past the per-minute limit (lib/server.js): one note here, so callers stay
    // quiet about it rather than each saying something failed.
    if (res.status === 429 && body.error === 'too_many_requests') toast(t('toast.too_many_requests'));
    if (!res.ok) throw Object.assign(new Error(body.error || 'error'), { body });
    return body;
  }

  /** Opens /GuestHub again for a new session, unless it was tried a moment ago. */
  function rejoin() {
    const KEY = 'partyMode.rejoined';
    // A named catch, not catch {}: browsers before Chrome 66 and Safari 11.1
    // can't read the shorter form, and would refuse the whole page.
    try {
      if (Date.now() - Number(sessionStorage.getItem(KEY) || 0) < 30000) return false;
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch (err) {
      return false; // No storage: no way to tell a loop, so "Scan the code again".
    }
    window.location.replace('/GuestHub');
    return true;
  }

  /** Errors already explained: the page is closed, or the limit note is up. */
  const explained = (err) => err.message === 'no_session' || err.message === 'too_many_requests';

  /**
   * In place of the page: 'locked' (scan again) or 'closed' (requests are
   * over), with a link to the playlist while the host offers it. Closed keeps
   * the party's name as the title, as the page had it; opened again after the
   * party, it would otherwise be the guest page's own ("Add a track").
   */
  function showLocked(which, playlist, partyName) {
    document.title = which === 'closed' ? partyName || t('page.title') : t('locked.title');
    app.hidden = true;
    el('nickname').hidden = true;
    closeInvite();
    locked.hidden = which !== 'locked';
    el('closed').hidden = which !== 'closed';
    el('closed-playlist').hidden = !(which === 'closed' && playlist);
  }

  const { t } = window.I18N;
  const minutes = window.I18N.minutes;

  /**
   * A guest's allowance lives on the button it limits: "Add to queue · 3 left",
   * "Skip · in 5 min". Each such button carries data-bucket (add, next, skip)
   * and data-label (its text key), so it can be relabelled in place when the
   * counts change, without rebuilding the list around it. A button with
   * data-quiet (Skip) says nothing while it can be used, only when it can't.
   */
  function allowanceNote(bucket) {
    const status = party.allowances[bucket];
    if (party.party_mode === 'paused') return { text: t('button.paused'), usable: false };
    if (status.remaining === null) return { text: '', usable: true };
    if (status.remaining > 0) return { text: t('button.left', { count: status.remaining }), usable: true };
    if (status.nextIn) {
      const wait = t('time.short', { count: Math.max(1, Math.ceil(status.nextIn / 60000)) });
      return { text: t('button.wait', { wait }), usable: false };
    }
    return { text: t('button.used'), usable: false };
  }

  function labelButton(button) {
    const note = allowanceNote(button.dataset.bucket);
    button.textContent = t(button.dataset.label);
    if (note.text && !(note.usable && 'quiet' in button.dataset)) {
      const dot = document.createElement('span');
      dot.className = 'note-dot';
      dot.setAttribute('aria-hidden', 'true');
      dot.textContent = ' · ';
      const count = document.createElement('span');
      count.className = 'note';
      count.textContent = note.text;
      button.append(dot, count);
    }
    // Used up, the button stays focusable so a screen reader still hears
    // "Skip, in 5 min"; pressing it explains instead (spentMessage).
    button.setAttribute('aria-disabled', String(!note.usable));
  }

  const isSpent = (button) => button.getAttribute('aria-disabled') === 'true';

  /** What to say when a used-up button is pressed. */
  function spentMessage(bucket) {
    if (party.party_mode === 'paused') return t('allowance.paused');
    const wait = party.allowances[bucket].nextIn;
    return wait ? t('toast.none_left_wait', { wait: minutes(wait) }) : t('toast.none_left');
  }

  let refillTimer = null;

  function renderAllowances() {
    if (!party) return;
    // A line under the search box only when there is nothing to press.
    const notice = el('notice');
    if (party.party_mode === 'paused') notice.textContent = t('allowance.paused');
    else if (!party.capabilities.add && !party.capabilities.next) notice.textContent = t('allowance.closed');
    else if (onStation) notice.textContent = t('queue.waiting_for_host');
    else notice.textContent = '';
    notice.hidden = !notice.textContent;

    document.querySelectorAll('[data-bucket]').forEach(labelButton);

    // Fetch again when a used-up button is due back, so it comes back on time.
    clearTimeout(refillTimer);
    const waits = ['add', 'next', 'skip'].map((b) => party.allowances[b].nextIn).filter(Boolean);
    if (waits.length) refillTimer = setTimeout(refreshParty, Math.min(...waits) + 1000);
  }

  async function refreshParty() {
    try {
      party = await api('/api/party');
      renderAllowances();
      renderNameChip();
    } catch (err) {
      /* the next refresh will try again */
    }
  }

  /** The party and queue as they are now, when the page has fallen behind. */
  async function catchUp() {
    await refreshParty();
    showSkip();
    const snapshot = await api('/api/queue').catch(() => null);
    if (snapshot) renderQueue(snapshot);
  }

  function artUrl(key, size) {
    return key ? `/api/image/${encodeURIComponent(key)}?size=${size}` : '';
  }

  function setArt(img, key, size) {
    if (key) {
      // Firefox starts the same picture over when it's set again, as the queue
      // and live updates both do on joining, so it's set only when it changes.
      const url = artUrl(key, size);
      if (img.getAttribute('src') !== url) img.src = url;
      img.hidden = false;
    } else {
      img.removeAttribute('src');
      img.hidden = false;
    }
  }

  // ------------------------------------------------------------------ search

  /**
   * Redraw the results. The list is rebuilt, which would drop keyboard and
   * screen reader focus, so focus goes back to the row for focusKey: the
   * result just opened or requested.
   */
  function renderResults(focusKey) {
    results.innerHTML = '';
    if (!lastResults.length) {
      if (searchInput.value.trim().length >= 2) {
        const p = document.createElement('p');
        p.className = 'empty';
        p.textContent = t('search.no_results');
        results.appendChild(p);
      }
      return;
    }

    for (const track of lastResults) {
      const row = document.createElement('button');
      row.className = 'row';
      row.type = 'button';
      row.dataset.key = track.key;

      const img = document.createElement('img');
      img.className = 'art';
      img.alt = '';
      img.width = 48;
      img.height = 48;
      // Only the rows in view load their art: a search shows up to 40.
      img.loading = 'lazy';
      setArt(img, track.image_key, 96);

      const text = document.createElement('div');
      text.className = 'row-text';
      const title = document.createElement('p');
      title.className = 'row-title';
      title.textContent = track.title;
      const sub = document.createElement('p');
      sub.className = 'row-sub';
      sub.textContent = track.subtitle;
      text.append(title, sub);

      const state = document.createElement('span');
      state.className = 'row-state';
      if (track.added) state.textContent = t('track.added');
      else if (track.in_queue) state.textContent = t('track.in_queue');

      row.append(img, text, state);
      results.appendChild(row);

      // Added, or queued while duplicates are blocked: still in the list, and
      // reachable, but not a working button. Queued but not blocked, it is
      // marked and can still be requested.
      if (track.blocked || track.added) {
        row.setAttribute('aria-disabled', 'true');
        continue;
      }

      row.setAttribute('aria-expanded', String(expandedKey === track.key));
      row.addEventListener('click', () => {
        expandedKey = expandedKey === track.key ? null : track.key;
        renderResults(track.key);
      });

      if (expandedKey === track.key) {
        const actions = document.createElement('div');
        actions.className = 'actions';

        if (party.capabilities.add) {
          const add = document.createElement('button');
          add.className = 'pill pill-primary';
          Object.assign(add.dataset, { bucket: 'add', label: 'track.add' });
          labelButton(add);
          add.addEventListener('click', () => request(track, 'add', add));
          actions.appendChild(add);
        }
        if (party.capabilities.next) {
          const next = document.createElement('button');
          // The main button when it's the only one.
          next.className = party.capabilities.add ? 'pill pill-ghost' : 'pill pill-primary';
          Object.assign(next.dataset, { bucket: 'next', label: 'track.next' });
          labelButton(next);
          next.addEventListener('click', () => request(track, 'next', next));
          actions.appendChild(next);
        }
        results.appendChild(actions);
      }
    }

    if (focusKey) {
      const row = [...results.querySelectorAll('.row')].find((r) => r.dataset.key === focusKey);
      if (row) row.focus();
    }
  }

  function announceResults(query) {
    if (query.trim().length < 2) resultsStatus.textContent = '';
    else if (!lastResults.length) resultsStatus.textContent = t('search.no_results');
    else resultsStatus.textContent = t('search.results', { count: lastResults.length });
  }

  // Only the latest search's answer is shown: an earlier one may come back last.
  let searchSeq = 0;

  async function runSearch(query) {
    const mine = ++searchSeq;
    if (query.trim().length < 2) {
      lastResults = [];
      renderResults();
      announceResults(query);
      return;
    }
    // Roon can take a while to answer: say so, in place of results that no
    // longer match what was typed.
    showSearching();
    try {
      const body = await api(`/api/search?q=${encodeURIComponent(query)}`);
      if (mine !== searchSeq || body.superseded) return;
      lastResults = body.results;
      expandedKey = null;
      renderResults();
      announceResults(query);
    } catch (err) {
      if (mine !== searchSeq) return;
      renderResults();
      resultsStatus.textContent = '';
      if (!explained(err)) toast(t('search.unavailable'));
    }
  }

  function showSearching() {
    results.innerHTML = '';
    const p = document.createElement('p');
    p.className = 'empty';
    p.textContent = t('search.searching');
    results.appendChild(p);
    // Screen readers hear it too; announceResults replaces it with the answer.
    resultsStatus.textContent = t('search.searching');
  }

  const searchClear = el('search-clear');

  function clearSearch() {
    clearTimeout(searchTimer);
    searchInput.value = '';
    searchClear.hidden = true;
    runSearch('');
    searchInput.focus();
  }

  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    const query = searchInput.value;
    searchClear.hidden = !query;
    searchTimer = setTimeout(() => runSearch(query), 350);
  });

  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && searchInput.value) {
      event.preventDefault();
      clearSearch();
    }
  });

  searchClear.addEventListener('click', clearSearch);

  // ----------------------------------------------------------------- actions

  async function request(track, mode, button) {
    if (isSpent(button)) return toast(spentMessage(mode));
    button.disabled = true;
    try {
      const body = await api('/api/request', {
        method: 'POST',
        // The server knows the track by its key, from the results it sent.
        body: JSON.stringify({ key: track.key, mode })
      });
      party.allowances = body.allowances;
      track.added = true;
      expandedKey = null;
      renderAllowances();
      renderResults(track.key);
      toast(doneMessage(mode === 'next' ? 'toast.queued_next' : 'toast.queued', mode));
    } catch (err) {
      button.disabled = false;
      const detail = err.body || {};
      if (err.message === 'already_queued') toast(t('toast.already_queued'));
      else if (err.message === 'paused') toast(t('allowance.paused'));
      else if (err.message === 'rate_limited') {
        refreshParty(); // the counts were out of date; grey the button out
        toast(detail.next_in ? t('toast.none_left_wait', { wait: minutes(detail.next_in) }) : t('toast.none_left'));
      } else if (err.message === 'disabled') toast(t('toast.disabled'));
      else if (!explained(err)) toast(t('toast.failed'));
    }
  }

  /**
   * What a done request or skip says, with what's left on that button, as
   * the button shows it: "Added to the queue · 3 left", "Skipped · in 5 min".
   */
  function doneMessage(key, bucket) {
    const note = allowanceNote(bucket).text;
    return note ? `${t(key)} · ${note}` : t(key);
  }

  el('skip').addEventListener('click', async () => {
    if (isSpent(el('skip'))) return toast(spentMessage('skip'));
    try {
      const body = await api('/api/skip', { method: 'POST' });
      party.allowances = body.allowances;
      renderAllowances();
      toast(doneMessage('toast.skipped', 'skip'));
    } catch (err) {
      const detail = err.body || {};
      if (err.message === 'paused') toast(t('allowance.paused'));
      else if (err.message === 'rate_limited') {
        refreshParty();
        toast(detail.next_in ? t('toast.none_left_wait', { wait: minutes(detail.next_in) }) : t('toast.none_left'));
      } else if (!explained(err)) {
        // The host turned skips off, or Roon won't skip now, since the page
        // last heard: catch up, so Skip hides.
        if (err.message === 'disabled' || err.message === 'cant_skip') catchUp();
        toast(t('toast.failed'));
      }
    }
  });

  // ------------------------------------------------------------------- queue

  function playingLabel(playing) {
    if (!playing || playing.state !== 'playing') return t('playing.paused');
    return playing.station ? t('playing.station') : t('playing.now');
  }

  /**
   * Skip shows when the host allows it and Roon will skip now: not on a radio
   * station, or on the last track with Roon Radio off.
   */
  function showSkip() {
    el('skip').hidden = !(party && party.capabilities.skip) || !canSkip;
  }

  function renderQueue(snapshot) {
    window.I18N.setHostName(snapshot.host_name);
    const playing = snapshot.now_playing;
    el('playing-title').textContent = playing ? playing.title : t('playing.nothing');
    el('playing-artist').textContent = playing ? playing.artist : '';
    // Already in what Roon sends; radio streams and some tracks have none.
    const album = el('playing-album');
    album.textContent = (playing && playing.album) || '';
    album.hidden = !album.textContent;
    const who = el('playing-who');
    who.hidden = !(playing && playing.kind);
    who.textContent = who.hidden ? '' : creditText(playing);
    who.classList.toggle('radio', !who.hidden && playing.kind === 'radio');
    who.classList.toggle('next', !who.hidden && playing.kind === 'next');
    who.classList.toggle('host', !who.hidden && playing.kind === 'host');
    el('playing-label').textContent = playingLabel(playing);
    setArt(el('playing-art'), playing && playing.image_key, 144);
    if (Boolean(snapshot.can_skip) !== canSkip) {
      canSkip = Boolean(snapshot.can_skip);
      showSkip();
    }
    // While a radio station plays, the line under the search box says requests
    // wait for the host.
    const station = Boolean(playing && playing.station);
    if (station !== onStation) {
      onStation = station;
      renderAllowances();
    }

    renderList(queueList, snapshot.upcoming, t(snapshot.empty || 'queue.empty'), (item, index) => {
      const position = document.createElement('span');
      position.className = 'queue-position';
      position.textContent = String(index + 1);
      // The list is numbered already; don't read the number twice.
      position.setAttribute('aria-hidden', 'true');
      return [position, ...trackCells(item)];
    });
    showCount('upnext-count', snapshot.upcoming.length, snapshot.queue_full);

    renderList(playedList, snapshot.played || [], t('played.empty'), (item) => {
      const cells = trackCells(item);
      if (item.skipped) {
        const tag = document.createElement('span');
        tag.className = 'badge skipped';
        tag.textContent = window.I18N.skippedBy(item);
        cells[1].appendChild(tag);
      }
      return cells;
    });
    showCount('played-count', (snapshot.played || []).length, snapshot.played_full);
  }

  function creditText(track) {
    return window.I18N.requestedBy(track);
  }

  /**
   * "12 tracks" across from Up next or Played, as on the Party Hub; at the most
   * Roon sends or Played keeps, "500+ tracks", as there may be more. None while
   * it's empty.
   */
  function showCount(id, count, full) {
    const label = el(id);
    label.hidden = !count;
    const text = count ? t('queue.count', { count }) : '';
    label.textContent = full ? text.replace(String(count), `${count}+`) : text;
  }

  function renderList(list, items, emptyText, cells) {
    list.innerHTML = '';
    if (!items.length) {
      const p = document.createElement('li');
      p.className = 'empty';
      p.textContent = emptyText;
      list.appendChild(p);
      return;
    }
    items.forEach((item, index) => {
      const li = document.createElement('li');
      li.className = 'row';
      li.append(...cells(item, index));
      list.appendChild(li);
    });
  }

  /** Album art plus title, artist and, under it, who requested it. */
  function trackCells(item) {
    const img = document.createElement('img');
    img.className = 'art';
    img.alt = '';
    img.width = 40;
    img.height = 40;
    img.loading = 'lazy';
    setArt(img, item.image_key, 80);

    const text = document.createElement('div');
    text.className = 'row-text';
    const title = document.createElement('p');
    title.className = 'row-title';
    title.textContent = item.title;
    const sub = document.createElement('p');
    sub.className = 'row-sub';
    sub.textContent = item.artist;
    text.append(title, sub);
    if (item.kind) {
      const badge = document.createElement('span');
      badge.className = ['next', 'radio', 'host'].includes(item.kind) ? `badge ${item.kind}` : 'badge';
      badge.textContent = window.I18N.credit(item);
      text.appendChild(badge);
    }

    return [img, text];
  }

  // ----------------------------------------------------------------- dialogs

  /**
   * Escape closes an open dialog, and Tab and Shift+Tab stay inside it. Listened
   * for on the whole page: in Chrome and Safari, Tab past a dialog's last button
   * moves focus out to the page behind it, where the dialog's own listener
   * would no longer hear Escape.
   */
  function dialogKeys(dialog, close) {
    document.addEventListener('keydown', (event) => {
      if (dialog.hidden) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== 'Tab') return;
      const stops = [...dialog.querySelectorAll('button, input, a[href]')].filter(
        (stop) => !stop.disabled && stop.getClientRects().length
      );
      if (!stops.length) return;
      const first = stops[0];
      const last = stops[stops.length - 1];
      const inside = dialog.contains(document.activeElement);
      if (event.shiftKey ? !inside || document.activeElement === first : !inside || document.activeElement === last) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    });
  }

  // --------------------------------------------------------------- nickname

  // Remembered on the phone, so a new scan (which starts a new session) or a
  // later visit doesn't ask again. Storage can be unavailable in private mode.
  const NAME_KEY = 'party_name';
  const remembered = {
    get() {
      try {
        return localStorage.getItem(NAME_KEY);
      } catch (err) {
        return null;
      }
    },
    set(name) {
      try {
        localStorage.setItem(NAME_KEY, name);
      } catch (err) {
        /* private mode */
      }
    }
  };

  const nickname = el('nickname');
  const nicknameInput = el('nickname-input');

  /** The name tag at the top: "✎ Stu", or "Add your name" before there is one. */
  function renderNameChip() {
    const name = party && party.guest_name;
    const chip = el('name-chip');
    chip.textContent = name ? '' : t('name.add');
    // <bdi>: on a right-to-left page "Sam!" would otherwise read "!Sam".
    if (name) chip.appendChild(document.createElement('bdi')).textContent = name;
    chip.classList.toggle('named', Boolean(name));
    // Said in full to a screen reader: "Adding as Stu. Change".
    chip.setAttribute('aria-label', name ? `${t('name.adding_as', { name })}. ${t('name.change')}` : t('name.add'));
  }

  /**
   * `confirm` says the guest knows another guest goes by this name; without it
   * the server answers `name_taken` instead. A remembered name is sent with it:
   * it's this phone's own, often still on its session from before a rescan.
   */
  async function saveName(name, confirm = false) {
    const body = await api('/api/name', { method: 'POST', body: JSON.stringify({ name, confirm }) });
    party.guest_name = body.guest_name;
    renderNameChip();
  }

  let changingName = false;
  let nicknameOpener = null;
  // The name the guest was just told someone else uses; sending it again confirms.
  let takenName = null;
  const nicknameNote = el('nickname-note');
  const nicknameGo = el('nickname-go');

  /** A line in the dialog, or none; "Use it anyway" only while it asks. */
  function setNameNote(text, asking = false) {
    nicknameNote.textContent = text || '';
    nicknameNote.hidden = !text;
    nicknameGo.textContent = asking ? t('name.use_anyway') : t('name.go');
  }

  /**
   * First visit offers Skip; changing a name later offers Cancel instead.
   * While it is open the page behind is inert, so focus stays in the dialog.
   */
  function askName(changing) {
    changingName = changing === true;
    el('nickname-skip').textContent = changingName ? t('name.cancel') : t('name.skip');
    nicknameInput.value = (party && party.guest_name) || remembered.get() || '';
    takenName = null;
    setNameNote(null);
    nicknameOpener = document.activeElement;
    app.inert = true;
    nickname.hidden = false;
    nicknameInput.focus();
  }

  /**
   * Back to the button that opened it. On a first visit nothing did, and
   * focusing the search box would pop up a phone's keyboard unasked.
   */
  function closeName() {
    nickname.hidden = true;
    app.inert = false;
    if (nicknameOpener && nicknameOpener !== document.body) nicknameOpener.focus();
    nicknameOpener = null;
  }

  el('nickname-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = nicknameInput.value.trim();
    try {
      await saveName(name, name !== '' && name === takenName);
    } catch (err) {
      // Turned down, or someone else uses it: say so and leave the dialog open.
      if (err.message === 'name_reserved' || err.message === 'name_taken') {
        const asking = err.message === 'name_taken';
        takenName = asking ? name : null;
        const vars = { name: err.body.name };
        setNameNote(asking ? t('name.taken', vars) : t('name.reserved', vars), asking);
        nicknameInput.focus();
        return;
      }
      if (!explained(err)) toast(t('toast.failed'));
    }
    // Skipping stores an empty name, so "Skip" isn't asked again on this phone.
    remembered.set(name);
    closeName();
  });

  // Typing something else clears the note about the old name.
  nicknameInput.addEventListener('input', () => {
    if (!nicknameNote.hidden && nicknameInput.value.trim() !== takenName) {
      takenName = null;
      setNameNote(null);
    }
  });

  function skipName() {
    if (changingName) {
      closeName();
      return;
    }
    nicknameInput.value = '';
    // requestSubmit runs the form's submit handler; before Chrome 76, Firefox
    // 75 and Safari 16 (an iOS 15 iPad) there's none, so send the event itself.
    const form = el('nickname-form');
    if (form.requestSubmit) form.requestSubmit();
    else form.dispatchEvent(new Event('submit', { cancelable: true }));
  }

  el('nickname-skip').addEventListener('click', skipName);

  // Escape does what the second button says: Cancel, or Skip on a first visit.
  dialogKeys(nickname, skipName);

  el('name-chip').addEventListener('click', () => askName(true));

  // ---------------------------------------------------------------- language

  // The guest's choice is a cookie the server reads when it sends the page's
  // text (lib/i18n.js), so the page reloads to switch. A year, like a setting.
  const LANG_COOKIE = 'party_lang';
  const languageDialog = el('language');
  let languageOpener = null;

  /** Just a globe; the language's name is in its label and tooltip. */
  function renderLanguageChip() {
    const chip = el('lang-chip');
    const name = t('_language');
    chip.textContent = '🌐';
    chip.title = name;
    chip.setAttribute('aria-label', t('lang.change', { language: name }));
  }

  function chooseLanguage(code) {
    document.cookie = code
      ? `${LANG_COOKIE}=${encodeURIComponent(code)}; path=/; max-age=31536000; samesite=lax`
      : `${LANG_COOKIE}=; path=/; max-age=0; samesite=lax`;
    location.reload();
  }

  /** "Automatic" (the phone's language), then every language by its own name. */
  function openLanguages() {
    const list = el('language-list');
    list.innerHTML = '';
    const option = (label, code, current, lang) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      // Each name is read in its own language, and written in its own direction.
      if (lang) button.lang = lang;
      button.dir = 'auto';
      if (current) button.setAttribute('aria-current', 'true');
      button.addEventListener('click', () => (current ? closeLanguages() : chooseLanguage(code)));
      list.appendChild(button);
      return button;
    };
    const automatic = option(t('lang.automatic'), null, !window.I18N.chosen);
    let current = automatic;
    for (const language of window.I18N.languages) {
      const isCurrent = window.I18N.chosen && language.code === window.I18N.lang;
      const button = option(language.name, language.code, isCurrent, language.code);
      if (isCurrent) current = button;
    }
    languageOpener = document.activeElement;
    app.inert = true;
    languageDialog.hidden = false;
    current.focus();
  }

  function closeLanguages() {
    languageDialog.hidden = true;
    app.inert = false;
    if (languageOpener && languageOpener !== document.body) languageOpener.focus();
    languageOpener = null;
  }

  el('lang-chip').addEventListener('click', openLanguages);
  el('language-cancel').addEventListener('click', closeLanguages);
  dialogKeys(languageDialog, closeLanguages);

  // ------------------------------------------------------------------ invite

  // The party's name, top left. With Party invites on, it shows the join code, so
  // a guest can pass the party on from their phone; off, it's just the name.
  const invite = el('invite');
  let inviteOpener = null;

  function renderPartyChip() {
    const name = party.party_name || t('party.default_name');
    const chip = el('party-chip');
    chip.hidden = !party.invite;
    el('party-label').hidden = party.invite;
    el('party-chip-name').textContent = name;
    el('party-label-name').textContent = name;
    chip.title = t('invite.open', { name });
    chip.setAttribute('aria-label', chip.title);
    el('invite-title').textContent = name;
    if (!party.invite) closeInvite();
  }

  function openInvite() {
    // Asked for each time: a new party has a new code.
    el('invite-qr').src = `/embed/join-qr.svg?t=${Date.now()}`;
    inviteOpener = document.activeElement;
    app.inert = true;
    invite.hidden = false;
    el('invite-close').focus();
  }

  function closeInvite() {
    if (invite.hidden) return;
    invite.hidden = true;
    app.inert = false;
    if (inviteOpener && inviteOpener !== document.body) inviteOpener.focus();
    inviteOpener = null;
  }

  el('party-chip').addEventListener('click', openInvite);
  el('invite-close').addEventListener('click', closeInvite);
  // A tap beside the card closes it too.
  invite.addEventListener('click', (event) => {
    if (event.target === invite) closeInvite();
  });
  dialogKeys(invite, closeInvite);

  /** First visit asks; a remembered name (or a remembered skip) is applied quietly. */
  async function settleName() {
    if (party.guest_name) return;
    const name = remembered.get();
    if (name === null) return askName();
    if (name) await saveName(name, true).catch(() => {});
  }

  // -------------------------------------------------------------- lifecycle

  async function boot() {
    try {
      party = await api('/api/party');
    } catch (err) {
      return;
    }
    app.hidden = false;
    locked.hidden = true;
    el('closed').hidden = true;
    document.title = party.party_name || t('page.title');
    const skip = el('skip');
    // Runs again when Party changes, with the station still playing.
    showSkip();
    if (party.capabilities.skip) Object.assign(skip.dataset, { bucket: 'skip', label: 'skip.button', quiet: '' });
    else delete skip.dataset.bucket;
    renderAllowances();
    renderNameChip();
    renderLanguageChip();
    renderPartyChip();

    // boot() runs again when the party settings change; set up the rest once.
    if (started) return;
    started = true;
    await settleName();

    const snapshot = await api('/api/queue').catch(() => null);
    if (snapshot) renderQueue(snapshot);

    const events = new EventSource('/api/events');
    events.addEventListener('queue', (event) => renderQueue(JSON.parse(event.data)));
    events.addEventListener('party', () => boot());

    setInterval(refreshParty, 30000);
  }

  boot();
})();
