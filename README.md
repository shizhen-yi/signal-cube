# Signal Cube

[中文说明](README.zh-CN.md)

**Two arcs, 22 points apart. Can you show the difference in one image?**

[Compare the two captures](https://shizhen-yi.github.io/shizhen-yi/signal-cube/en.html#SC2-eyJ2IjoxLCJwaW5zIjp7IkEiOnsiY2hhcmFjdGVyIjoicGlsb3QiLCJmcmFtZSI6MTgxLCJtaXJyb3IiOmZhbHNlfSwiQiI6eyJjaGFyYWN0ZXIiOiJwaWxvdCIsImZyYW1lIjo0NDAsIm1pcnJvciI6ZmFsc2V9fX0)*) · [Get the offline viewer](https://github.com/shizhen-yi/signal-cube/releases/latest)

Use **Save pair PNG**. The first picture shows a simulated quality score of 77. The second scores 55. Both have two reception arcs. The color changes, and the strip at the bottom gives you the difference.

[![A simulated pilot display at frames 181 and 440. Quality falls by 22 while reception stays at two arcs.](docs/pair-en.png)](https://shizhen-yi.github.io/shizhen-yi/signal-cube/en.html#SC2-eyJ2IjoxLCJwaW5zIjp7IkEiOnsiY2hhcmFjdGVyIjoicGlsb3QiLCJmcmFtZSI6MTgxLCJtaXJyb3IiOmZhbHNlfSwiQiI6eyJjaGFyYWN0ZXIiOiJwaWxvdCIsImZyYW1lIjo0NDAsIm1pcnJvciI6ZmFsc2V9fX0)*)

## Put a reproducible example in a bug report

1. Try **No arcs**. Frame 361 is still probing. At frame 634 a blue slash marks the offline state.
2. Choose **Save pair PNG** to get both 240 × 240 views at their original pixel size, with times, frame numbers and scores. Use **Copy pair link** so someone else can inspect the surrounding frames.
3. For a custom pair, pin A, change the frame or character and pin B. **Save pinned PNG** uses those two pins. **Download compare JSON** adds the source samples. On a phone use **1:1 size** to inspect the examples.

Everything is simulated. The viewer runs on recorded host frames and never reads the state of your network.

<details>
<summary>Restore the pair offline with this code</summary>

Unzip the [source](https://github.com/shizhen-yi/signal-cube/archive/refs/heads/main.zip), open `index.html` and paste this into **A/B frame pins**. Choose **Restore**.

```text
SC2-eyJ2IjoxLCJwaW5zIjp7IkEiOnsiY2hhcmFjdGVyIjoicGlsb3QiLCJmcmFtZSI6MTgxLCJtaXJyb3IiOmZhbHNlfSwiQiI6eyJjaGFyYWN0ZXIiOiJwaWxvdCIsImZyYW1lIjo0NDAsIm1pcnJvciI6ZmFsc2V9fX0
```

</details>

## Reproduce a frame

1. Use the **Idle / Signal / Wave** scene keys below the screen to jump to representative frames, then try **No arcs**. A blank icon can mean probing. A blue slash means offline.
2. Pin one frame to A. Switch to the ginger cat, mirror it and pin B. Both captures appear below the player.
3. Copy the `SC2-` comparison code. Clear the pins and restore it in the same viewer version. The code holds only character, frame and mirror settings. Decoding re-reads the local pixels.
4. Export the single-frame PNG or the pair's JSON. RGB565 samples describe the encoded source, before mirroring. The mean of packed words is a diagnostic value, not a brightness measurement.

For one frame, enter `SC1-cat-634-M` or use [a direct frame link](https://shizhen-yi.github.io/shizhen-yi/signal-cube/?lang=en#character=cat&frame=634&mirror=1). Frame numbers start at 1.

## What was captured

The firmware 0.3.0 **host renderer** produced two RGB565 little-endian streams at 40 ms intervals. The pilot has 1,600 frames (64 seconds) and the cat 800 (32 seconds). `captures.js` contains losslessly compressed one-second chunks, SHA-256 digests and camera traces. The included data is enough to run every demo. The optional `tools/pack.py` accepts matching raw streams and CSV traces.

The connection states repeat every 32 seconds and are simulated. No Wi-Fi scan, device connection or firmware flashing takes place. The sampling rate says nothing about physical frame rate or prism visibility. [Physical checks remain open](docs/device-check.md). A browser with `DecompressionStream` is required.

## Run it locally

Open `index.html` directly in a current desktop browser or get the single-file `Signal-Cube.html` on the [release](https://github.com/shizhen-yi/signal-cube/releases/latest). The viewer runs without a server, an account or a network connection.

With Node.js 22 and Python 3.9+ you can check the included data and build the single-file edition.

```sh
node --test tests/*.test.cjs
python3 tools/standalone.py ../Signal-Cube.html
```

For optional browser checks, install Playwright locally.

```sh
npm install --no-save --package-lock=false playwright-core
npx playwright-core install chromium webkit
for engine in chromium webkit; do
  node tests/browser.cjs "$engine"
  node tests/replay.cjs "$engine"
  node tests/pins.cjs "$engine"
done
```

[Share a trial](https://shizhen-yi.github.io/shizhen-yi/feedback/?project=P08&task=pair&lang=en). Which step surprised you? Use fictional examples only.
