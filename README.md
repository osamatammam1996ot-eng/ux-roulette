# UX Roulette – live team game

A live design game show. Everyone opens one link, types their name, and plays together. No sign-in for players.
The host (you) gets a private host link with the controls.

Files:
- `index.html` – the game page
- `app.js` – the game logic
- `config.js` – your Firebase settings (you edit this)
- `database.rules.json` – security rules to paste into Firebase

---

## Part 1 – Firebase (about 10 minutes, once)

1. Go to https://console.firebase.google.com and click **Create a project**. Name it `ux-roulette`. You can turn Google Analytics off.
2. **Turn on anonymous sign-in** (this is invisible to players, it just gives each browser an id):
   Build → **Authentication** → Get started → Sign-in method → **Anonymous** → Enable → Save.
3. **Create the live database:**
   Build → **Realtime Database** → Create database → pick a location (Belgium `europe-west1` is closest to Cairo) → **Start in locked mode** → Enable.
4. **Paste the rules:** in Realtime Database open the **Rules** tab, delete everything, paste the whole content of `database.rules.json`.
   Replace `CHANGE-ME-HOST-CODE` with your own secret host code, for example `osama-hosts-2026`. Click **Publish**.
5. **Get your settings:** Project settings (gear icon) → General → Your apps → click the **</>** (Web) icon → name it `ux-roulette` → Register.
   Firebase shows a `firebaseConfig = { ... }` block. Copy the values into `config.js`, replacing every `PASTE...` value.
   Make sure `databaseURL` is there (if it's missing, copy it from the top of the Realtime Database Data tab).

The Firebase settings in `config.js` are safe to publish. Firebase protects the data with the rules from step 4.

## Part 2 – GitHub Pages (about 5 minutes)

1. On https://github.com click **New repository**, name it `ux-roulette`, set it to **Public**, and create it.
2. Click **uploading an existing file**, drag in `index.html`, `app.js`, `config.js` (and this README if you like), then **Commit changes**.
3. Go to **Settings → Pages**. Under "Build and deployment" choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
4. Wait a minute. Your game is live at `https://YOUR-GITHUB-NAME.github.io/ux-roulette/`.
5. Back in Firebase: Authentication → Settings → **Authorized domains** → Add domain → `YOUR-GITHUB-NAME.github.io`.

## Your two links

- **Host link (only you):** `https://YOUR-GITHUB-NAME.github.io/ux-roulette/?host=YOUR-HOST-CODE`
- **Team link (share in Teams):** `https://YOUR-GITHUB-NAME.github.io/ux-roulette/`
  (Once you're in as host, the **🔗 Copy invite link** button copies it for you.)

Open the host link first, type your name, and you're contestant #1 with the 👑.

## How a game runs

1. **Lobby** – everyone types their name and hits *I'm ready*. The order is the order they join; the host is always first.
2. **Spin** – one at a time. Only the person whose turn it is can spin; everyone watches the wheel live.
3. **Ready** – when everyone has spun, each person hits *I'm ready*. You move everyone to the sketch round.
4. **Sketch** – you start the 6-minute timer. Everyone sees it on their screen with their own task. You can pause, add a minute, or reset.
5. **Share** – no timer. Everyone sees who is on stage and their task while they talk on Teams. You click *Next contestant*.
6. **Awards** – everyone gives 3 shout-outs from their own screen (no self-votes). You reveal winners one by one.

Host-only: changing rounds, the timer, removing a player (✕), and **🔄 New round** (keeps players, clears spins and votes).

## Test before the meeting

Open the host link in your browser and the team link in a private/incognito window (or ask one teammate), join with both, and spin once. If both screens update, you're ready.

## Changing the cards

The three rings live at the top of `app.js` in `RINGS` (user, problem, screen). Edit the text there and upload `app.js` again.
