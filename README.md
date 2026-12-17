# 🥁 Drum Machine

A playable drum machine and 16-step beat sequencer, built with plain HTML, CSS and JavaScript.

## Features

- **8 drum pads** (kick, snare, hi-hat, open hat, clap, two toms, cowbell) that you can click or tap
- **Keyboard play**: `Q W E R` / `A S D F` trigger the pads
- **16-step sequencer**: click the grid to program a beat, then press **Play** (or `Space`)
- **Tempo** (60–180 BPM) and **volume** controls
- **Presets**: Rock, Hip-hop, Afrobeat and House patterns
- A retro LCD display that shows what's happening

## How it works

There are **no audio files**. Every sound is synthesized live with the **Web Audio API**:

- Kick and toms are sine waves with a fast pitch drop
- Snare, hats and clap use filtered white noise
- Cowbell is two detuned square waves

The sequencer uses a **look-ahead scheduler**: it books sounds a fraction of a second ahead on the audio clock rather than relying on `setInterval` timing, so the beat stays tight.

## What I practised

- Event listeners for pointer and keyboard input
- Web Audio API: oscillators, gain envelopes, biquad filters and noise buffers
- Generating DOM from data and using event delegation
- Accurate timing with the audio clock

## Run it

Open `index.html` in any modern browser and click a pad. Browsers only allow sound after you interact with the page.
