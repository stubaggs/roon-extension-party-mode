# Releases

What's new in each version of Party Mode, newest first. Roon shows the version you're
running in its Extensions list.

## 1.4.2 (in progress)

Not released yet.

Latest beta: 1.4.2-beta.1<br>
Image built: 2026-12-25 fcff413<br>
Code fingerprint: `718330cb08ac`<br>
Docker image: `stubaggs/roon-extension-party-mode:1.4.2-beta.1`<br>
Docker sha256: `cc6690289d437d83c1e91796d791eeaf1417cf15167700043ac1e3aa76ab133b`

### Improvements

- A new look for the icon.

### Fixed

- On Arabic and Hebrew pages, a guest's name that ends in punctuation, such as "Sam!", no
  longer shows as "!Sam" at the top of the guest page.
- On a computer with several networks, Party Mode's links use the main network's address.

### Security

- Various security enhancements.
- The Docker image now uses Alpine Linux 3.25.

## 1.4.1 (5b21c60)

Docker image: `stubaggs/roon-extension-party-mode:1.4.1`<br>
Docker sha256: `906acde736d4e89bafee85623e9f8055610043c3db3f79e55cd937cde2a66caf`<br>
Code fingerprint: `ea6fe928ab3e`

### Fixed

- **Searching, on the guest page**
  - A search with no matches no longer lists "No Results" as a track guests could pick.
  - The guest page shows "Searching…" while a search is under way, so a slow answer from
    Roon no longer looks like the page has frozen.
  - Titles and artists in Japanese, Chinese, Korean, Cyrillic, Greek, Hebrew, Arabic and
    Thai are told apart, so different tracks no longer count as duplicates or share a credit.
- **Skips and Played**
  - Two guests skipping the same track at the same moment now skip it once, not twice.
  - Choosing another party zone no longer drops that zone's first track from **Played**.
- **Joining and QR codes**
  - QR codes carry the address the Party Hub or guest page was opened on, so they work on a
    second network such as guest Wi-Fi.
  - Once the party is over, the guest page keeps the party's name as its title when it's
    opened again, rather than "Add a track".
- Roon's website link for Party Mode no longer points at 127.0.0.1 when Party Mode starts
  before the network is up.
- The About page no longer reports a problem with the Roon profile after a Roon Core
  restart.
- Updated translations.

### Security

- Various security enhancements.

## 1.4.0 (36cd254)

Docker image: `stubaggs/roon-extension-party-mode:1.4.0`<br>
Docker sha256: `30e1d3c3432d27c74466ccf852151f2c792a3d94f7f2b9bc5327cd09a347c740`<br>
Code fingerprint: `d2a63034c5ec`

### New

- **Pass it on:** guests tap the party's name to show the QR code to a friend. Turn it off
  with **Invites**.
- Once the party is over, guests can download the playlist from the guest page too.
- **Roon Display:** the Party Hub can show Roon's own display page beside the QR code and
  Up next.
- **Basic Party Hub** for older TVs, used automatically where the Party Hub can't show.
- Each screen can choose its view: `/PartyHub/Standard`, `/PartyHub/Roon` or
  `/PartyHub/Basic`.
- A jukebox icon for the guest page and the Party Hub, in browser tabs, bookmarks and on
  home screens.
- **About page:** the version and licences, the running copy's details to paste into a
  forum post, and a code fingerprint to check against the one listed here for each
  release.
- **Detailed log** under **Advanced**, for troubleshooting, without a restart.
- **Setup program** for Linux and DietPi: installs Party Mode with Docker or the Extension
  Manager, shows what's installed, and updates or uninstalls it.
- **Your own Party Hub:** build a screen of your own from what Party Mode shares under
  `/embed/` ([EMBED.md](EMBED.md)). Pages to start from are in
  [roon-extension-party-mode-hubs](https://github.com/stubaggs/roon-extension-party-mode-hubs).

### Improvements

- **One QR code for every party,** so guests' bookmarks and printed codes can keep
  working. Links to join from earlier versions no longer work: scan the new code once.
- Up next and Played on the guest page say how many tracks they have.
- **Played** starts empty with each new party.
- **A new Party Hub layout:** a much bigger QR code on the left, and about twice as many
  tracks in Up next.
- Up next on the Party Hub drops its numbers, and says how many tracks are queued when
  they don't all fit.
- Simpler settings: only **Party** shows at first, and the rest is in groups.
- Adding to the queue and playing next can be allowed separately.
- Roon's link for Party Mode opens the About page, with **Open the Party Hub** and the
  Hub's address to copy.
- **Easier Docker install:** settings live in a Docker volume, with no file to set up
  first. Moving an existing copy to it means choosing its settings in Roon again.

### Performance improvements

- A crowd searching at once no longer overwhelms your Core.
- Album art loads faster with lots of guests, especially on a Raspberry Pi, and search
  results load covers as guests scroll.

### Fixes

- The guest page works on older phones (iOS 10.3, or Chrome 55 on Android), and **Skip** in
  the nickname window works before iOS 16.
- Joining is quicker in Firefox.
- The guest page's dialogs always close with Escape, and Tab stays inside them.
- The search box's clear button is round on iOS 15.
- Screen readers find the Party Hub's main content, and the name prompt as a dialog.
- Skip disappears straight away when Roon can't skip.
- The Party Hub fills 4K and 8K screens.
- A guest's track keeps their name however long it waits in the queue, instead of being
  credited to the host after a few hours.
- The first track asked for while nothing is playing shows its guest's name straight
  away, and in **Played**, instead of the host's.
- A track that ends while the Roon Core is away no longer shows as skipped in **Played**.
- A party with no name is called "Party", rather than after its zone.
- If the party zone or your Core goes away, requests pause by themselves and come back
  when it returns.
- A search, request or skip gives up after 30 seconds if your Core stops answering.
- A long queue no longer slows Party Mode down, which on a Raspberry Pi could make the
  guest page unusable and lose the connection to your Core.
- A **Host name** over 24 characters shows an error instead of being cut short.
- When a setting can't be saved, Roon's status says which.
- Party Mode keeps its **Web port**, and Roon's status says so if something else is using
  it, instead of moving to another.
- Docker no longer shows Party Mode as unhealthy on a busy Raspberry Pi 1.
- The `docker run` command works where Docker logs to the system journal, as on DietPi.
- A 512 MB memory limit in `docker-compose.yml` and the `docker run` command: download the
  new file, or run the new command, to get it.
- Translation fixes, and the host is named the same gender-neutral way everywhere.

### Security

- **Flood protection**, under **Advanced**, with higher defaults. It replaces
  `ROON_EXTENSION_PARTY_MODE_RATE_LIMIT` and `…_SEARCH_LIMIT`: if you set them, choose
  **Custom** and enter them there.
- The playlist has a new, hard-to-guess address for each party, instead of a fixed one.
- Various security enhancements.

## 1.3.2

Docker image: `stubaggs/roon-extension-party-mode:1.3.2`<br>
Docker sha256: `d3a801fba58640ee1b856ebeea9b548dc8bccc964df328c011c0359b5160f07c`

### Fixes

- After the Roon Core restarts, **Up next** shows the queue again and keeps up with it.
  Before, it stayed empty until you chose the party zone again.
- Scanning the QR code again no longer gives a guest a fresh set of adds, play-nexts and
  skips: they carry on with what they had left, under the same name.

### Security

- Various security enhancements.

## 1.3.1

Docker image: `stubaggs/roon-extension-party-mode:1.3.1`<br>
Docker sha256: `4479bb446d6774e3f461510755979c3042320bf9106d39cbd15237da6f87567b`

### Security

- You can check that a Docker image was built from the code here on GitHub: each image
  now carries a signed record of the commit it came from, and a list of everything inside
  it. Each release's image is listed here with its digest, so you can pin that exact
  image instead of `latest`, and a release number on Docker Hub is never replaced.

## 1.3.0

Docker image: `stubaggs/roon-extension-party-mode:1.3.0`<br>
Docker sha256: `b2a1339e64544fca2265d09190015024eb4a2209a0ddfa39ff7607096c9687bd`

### New

- **Party host name** setting, your name, in place of **Host** on the tracks you queue
  and skip in Roon, and in the playlist download. Left blank, it's "Host" in each guest's language.
- **Party Hub language** setting in Roon: choose the Party Hub's language for every
  screen showing it, handy for a TV whose browser is hard to set. **Automatic** (the
  default) follows the screen's browser, as before. Guests' phones still follow their own.
- **Hide names in downloadable playlist** setting, under **Advanced**: the playlist
  download credits every guest's track to Anon instead of their name. Roon Radio and Host
  stay.

### Improvements
- A radio station playing on the party zone shows "Radio station"
  instead of showing it as a track. Skip is hidden, since Roon can't skip a station.
  Guests' tracks wait in the queue until you start queue from Roon.
- Tracks you queue in Roon get a **Host** tag, in sky blue, on the Party Hub, the guest
  page and in the playlist download. Before, with Roon Radio on, they were labelled Roon
  Radio; Roon Radio's tag now goes only on the tracks it picks.
- A track cut short in Roon shows in Played as **Skipped by Host**.
- The word for **Host** no longer assumes the host is a man: languages that had a
  masculine word now use a neutral one, often "the hosts".
- The playlist download opens correctly in Excel with a double-click: accented names
  (Beyoncé, Sigur Rós) no longer come out garbled. A new first column numbers the tracks.
- With **Roon Loop** on, the playlist download no longer lists a track again each time it
  comes round.
- Clearer setting names in Roon: **Display playlist download** is now **Playlist on the
  Party Hub**, the limits are named after the guest page's buttons ("Add to queue",
  "Play it next" and "Skip" per guest).
- **Roon profile for guest requests** is now **Party profile**, next to **Party zone**. Its
  first choice names the profile guests' tracks play under when you don't choose one,
  normally Roon's **Guest** profile.
- With **Let guests add tracks** on No, guests can't play a track next either, since that
  adds a track too, so the play next settings have moved into **Adding tracks**.
  Skipping still follows its own setting.
- Skip is hidden when there's nothing to skip to, on the last track with Roon Radio off,
  instead of failing when pressed.
- An empty Up next invites guests to add a track, and with Roon Radio on offers it as the
  alternative: "Nothing lined up. Add a track, or leave it to Roon Radio." On the guest
  page and the Party Hub.

### Fixes
- Guests can't call themselves **Host**, **Roon Radio**, **Radio** or **Anon** (in any
  language), so those tags always mean what they say. A guest who picks a name someone
  else at the party already uses is asked whether to use it anyway.
- Changing how many tracks, plays next or skips each guest gets now applies straight away
  to guests already at the party, counting what they've used. Before, raising a limit
  didn't give them any more.

### Security
- Various security enhancements.
- The container is now called `roon-extension-party-mode` (it was `party-mode`). When
  updating from an earlier version with `docker run`, remove the old one once with
  `docker rm -f party-mode`.
- Hardened the docker container: the image no longer ships package managers, and the example
  docker-compose.yml runs it read-only with no Linux capabilities or privilege escalation.
  Re-download the new docker-compose to get the changes.
- Rate limiting for requests.

## 1.2.0

Docker image: `stubaggs/roon-extension-party-mode:1.2.0`<br>
Docker sha256: `082b9c61ad9e05a462c39e05a524b8cf0ab7cdb05614bcc943cc2a1245ab2e4d`

### Party Hub

- The party screen is now the **Party Hub**, at `/PartyHub`. Its browser tab shows the
  party's name, such as "House Party Hub". Roon's link and status line point there,
  and old `/roonparty` bookmarks still open it.
- The playing track shows its album, on the Party Hub and the guest page.

### Guest page

- The guest page is now at `/GuestHub`. The QR code takes guests there as before, but a
  bookmark or home-screen shortcut to the old address needs a fresh scan.
- 25 more languages for the guest pages and the Party Hub, 30 in all: Arabic (including
  Egyptian), Bulgarian, Chinese (Simplified and Traditional), Czech, Danish, Finnish,
  Greek, Hebrew, Hungarian, Italian, Japanese, Korean, Norwegian, Polish, Portuguese
  (Portugal and Brazil), Romanian, Russian, Swedish, Thai, Turkish, Ukrainian and
  Vietnamese. Hebrew and Arabic pages read right to left. The translations were generated
  by AI, so apologies for any errors; corrections from native speakers are welcome.
- Guests can choose their page's language with a 🌐 button beside their name tag;
  otherwise it follows the phone's.
- Long translations fit narrow phones: buttons wrap instead of running off the screen,
  and messages use the screen's width. Names in another script (a Hebrew name on an
  English page, say) stay in the right order.
- After adding a track, playing one next or skipping, the message shows what's left, as
  the button does: "Added to the queue · 3 left", "Skipped · in 5 min".
- Guests stay in as long as they keep using the page. Before, everyone had to scan the
  code again 8 hours after joining. Now that only happens after 12 hours without using it.

### Settings

- The **Party mode** setting reads **Pause** while the party is on and **Unpause** while
  it's paused, and says when turning it on starts a new party.
- Roon's status line always shows the party's state and name, with the Party Hub's
  address below, for example "Paused: House Party".
- **Web port** has moved under **Advanced** in Roon's settings, with a hint saying what
  it's for.
- The **Display playlist download** hint in Roon gives the playlist's address on a line
  of its own; it always works, whatever the setting.
- New defaults for guests: each guest can add 5 tracks to start, earning one back every
  10 minutes (was 10, every 2 minutes), and play next once an hour (was every 20
  minutes). Settings you've already saved in Roon stay as they are.

### Search and the playlist

- Search marks tracks already in the queue as **In the queue** even when **Block tracks
  already in the queue** is off, without stopping guests adding them.
- Search tells a band's versions of a track on different albums apart. Before, queueing
  one marked them all as in the queue, and could miss the one actually queued.
- The playlist download is now at `/Download/playlist.csv`.
- The party's playlist holds up to 5000 tracks, up from 2000. At a party that runs for
  weeks, your own and Roon Radio's oldest tracks make room first, before any guest's
  request.

### Running it

- Run more than one Party Mode against one Core: give each extra copy a name with
  `ROON_EXTENSION_PARTY_MODE_INSTANCE`, and it shows in Roon as its own extension, such
  as "Party Mode (Garden)", with its own settings and party zone.
- The experimental version shows in Roon as "Party Mode (experimental)", a separate
  extension, so it can run alongside the released one. Give it its own party zone.

## 1.1.1

- No changes to the extension itself. These release notes are corrected: the environment
  variable names came with 1.0.2, not 1.0.3.

## 1.1.0

### End the party, keep the playlist

- **Party mode** is the first setting, with three choices:
  - **On**: guests add tracks.
  - **Paused**: for a speech or the cake. The music pauses, guests' requests wait, and
    the QR code stays up. Back to **On**, the music carries on where it was.
  - **Off**: when you're done taking requests. The music pauses and the party screen says
    "Requests are closed". Turning it back on starts a new party, with a new QR code
    (old links stop working) and a new playlist.
- **Download the party's playlist**: every track queued during the party, with who asked
  for it and when, as a spreadsheet file. It's in the format Soundiiz imports, so you can
  turn it into a TIDAL, Qobuz or Spotify playlist that Roon then shows with your others.
- With Party mode **Off**, the party screen says "Requests are closed" where the playing
  track was, and guests' phones say so too, instead of asking them to scan the code again.
- **Display playlist download** setting: once Party mode is **Off**, the party screen shows
  a QR code guests can scan to get the playlist, just a link, or nothing. The setting's
  hint gives the download address, which works whichever you pick.

### Party screen

- The whole queue, under everything else, with album covers.
- "Scan to add a track" is itself the guest link, so you can click it to open the guest page.
- Name tags are coloured by how the track was added: lavender for the end of the queue,
  amber for Play it next, mint for Roon Radio, on the party screen and guests' phones alike.
- On a narrow screen, "Playing now" sits at the left edge under the QR code.
- "Nothing lined up." when the queue is empty.

### Guest page

- Allowances show on the buttons themselves. Skip only shows a count once skips run out.
- Buttons that are used up stay readable and can still be reached with a keyboard or
  screen reader.
- A guest's name shows as a tag. Guests who don't give a name show as "Anon".
- A name given later also goes on the tracks that guest added earlier.
- **Played** says who skipped a track, or "Skipped in Roon" for a track cut short in Roon.
  It no longer shows the time.

### Security

- Various security enhancements.
- The Docker instructions now keep `config.json`, which holds Roon's key for Party Mode,
  readable only by the extension.

### Fixes

- Searching while another search was still running could show categories such as
  "Artists" or "TIDAL" as if they were tracks.
- **Block tracks already in the queue** no longer blocks a cover of a queued track.
- Pages open in English when the browser names no language.
- Long scrolling names no longer appear enlarged on phones.
- Accessibility fixes for the guest page and party screen.
- Screen readers hear what the party screen's QR codes are, instead of their caption twice.
- The guest page no longer flashes "Scan the code again" while it loads.
- An old or closed join link shows a readable page in the guest's language, instead of a
  line of tiny English text.
- Pages, settings and docs say **tracks** rather than songs, since a track may be a poem or
  a speech.

## 1.0.3

- A guest's track gets the music going again: if the party zone is paused, or the queue has
  run out, adding a track presses play.
- The party zone is found as soon as you choose it, instead of when Roon next reports a
  change.

## 1.0.2

- Guest requests count toward the chosen **Roon profile for guest requests**, so party
  tracks stay out of your own history and recommendations.
- Quieter logs. Set `ROON_EXTENSION_PARTY_MODE_DEBUG` for the detail.
- Settings from the environment (for Docker) are named `ROON_EXTENSION_PARTY_MODE_<SETTING>`.
  The old names still work.
- The README is now a guide for running a party, with developer notes in their own file.

## 1.0.1

The first release.

- **Guests pick the music**: they scan a QR code, search your Roon library and streaming
  services, and add tracks to the party zone's queue from their phone.
- **Party screen** for a TV or tablet: the QR code, what's playing, who asked for it, and
  what's up next. Roon's Extensions list links to it.
- **Guest page**: search with a clear button, the queue, the tracks already played, and a
  name for their requests.
- **Allowances**: how many tracks each guest can add, play next or skip, and how many
  minutes until they get another. Skipping is off unless you turn it on.
- **Block tracks already in the queue**, so the same recording isn't added twice.
- **Roon Radio** labels on tracks no guest added while Radio is on.
- **Roon profile for guest requests**, to keep party tracks off your own profile.
- **Party name**, which defaults to the zone's name. The zone picker says when a speaker
  is part of a group.
- Long track and artist names scroll when they don't fit.
- Pages in English, French, German, Spanish and Dutch, following the browser's language.
- Works on a Roon Core in another language: Roon's menus are found automatically, with
  overrides under **Advanced** if needed.
- Runs on port 8338, and picks the next free port if that one is busy. Changing the port
  in the settings takes effect without a restart.
- Docker image for PCs, NAS boxes and every Raspberry Pi, including the Pi Zero and Pi 1,
  running as an ordinary user.
