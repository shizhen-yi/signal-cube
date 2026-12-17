# Signal Cube

[Try in your browser](https://shizhen-yi.github.io/shizhen-yi/signal-cube/?lang=en) · [Download the offline HTML](https://github.com/shizhen-yi/signal-cube/releases/latest) · [中文](README.zh-CN.md)

**You see two signal arcs twice. Would you expect the same connection quality?**

At 7.24 seconds the icon is teal and the score is 77. At 17.60 seconds it turns yellow and the score is 55. The arcs encode reception. The color carries a second signal. Replay either moment and see whether the difference is legible at 240 × 240.

![Pixel courier in the host capture viewer](docs/preview.png)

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

Open `index.html` directly in a current desktop browser or download `Signal-Cube.html` from the [release](https://github.com/shizhen-yi/signal-cube/releases/latest). The viewer runs without a server, an account or a network connection.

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

[Share a trial](https://shizhen-yi.github.io/shizhen-yi/feedback/?project=P08&lang=en). Which step surprised you? Use fictional examples only.
