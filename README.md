# PulseERG

Controller versions and recorded ride decisions: [CONTROLLERS.md](CONTROLLERS.md)
and [CONTROLLER_HISTORY.md](CONTROLLER_HISTORY.md). **PI v3.2 (confirmed recovery)**
is the latest default in Settings → Heart-rate controller. On the first launch
of this release, older saved controller selections migrate to V3.2 while other
settings are preserved. V3.2 adds a gradual support release and confirmation
after support ends; real-ride validation is pending. Older controllers remain
available for explicit comparisons.

**Heart-rate-driven ERG control for smart trainers — right in your browser.**

PulseERG connects to your Bluetooth smart trainer and heart-rate strap and adjusts trainer power so your heart rate settles at the target you choose. It also runs Zwift `.zwo` workouts, gives you a cadence metronome and a one-tap "stand up" break, counts calories and exports your ride as a `.fit` file.

It is a single HTML file: no install, no account, no server. Your data never leaves your device.

🇹🇷 [Türkçe README](README.tr.md)

<!-- Add a screenshot: docs/screenshot.png -->

**Live demo:** <https://emreturker-cmyk.github.io/PulseERG/>

> **Status:** early release. Built around an Elite Direto XR; other trainers that support Bluetooth FTMS should work but are untested. Compatibility reports are very welcome — please open an issue.

## Features

- **Follow heart rate** – the trainer holds the power that keeps you at your target bpm. Great for base training and steady Zone 2 rides.
- **Manual power** – fixed ERG power, adjusted digit by digit.
- **Workouts (`.zwo`)** – load Zwift workout files, see the profile, skip or go back a step, and resume with the *Resume* button of the summary screen.
- **Stand-up break** – one button sets, for example, 180 W at 60 rpm with a metronome; press again (or set a timer) to return to exactly where you were.
- **Cadence metronome** – target rpm, one beat per pedal turn or per leg, compares it with your measured cadence.
- **Calories** – computed from measured power (no weight, age or sex needed).
- **Auto laps** – a lap timer restarts whenever your target changes (target heart rate, target power, workout step, stand-up break, metronome cadence), so you always see how long you have been at the current level, with the lap's average power and heart rate. A *New lap* button adds a manual lap.
- **Training load** – normalized power, intensity factor and TSS (shown live next to calories), time in power and heart-rate zones, and a summary screen when you finish.
- **Crash-safe** – the ride is autosaved every 10 seconds; after an accidental reload or crash you can resume or export it. If Bluetooth drops, the app reconnects automatically and the workout continues.
- **Export** – `.fit` (Garmin Connect, Strava, intervals.icu, …) and `.csv`.
- **English and Turkish** – English by default; switch in *Settings → Language*.
- Works without a heart-rate strap (falls back to manual power).

## Quick start

1. Open the app in **Chrome or Edge** (desktop or Android). On iPhone/iPad use a Web Bluetooth browser such as **Bluefy** — Safari and Chrome on iOS do not support Web Bluetooth.
2. Scroll to **Connections**, tap **Connect trainer** (and optionally **Connect heart-rate strap**). Make sure no other app (Zwift, your trainer's own app, …) is connected to the trainer.
3. Pick a mode, set the target with the **+ / −** digits, press **Start**.

## How the heart-rate mode works

1. **Warm-up:** power stays at *Start power* for the warm-up time.
2. Every *Adjust interval* seconds the app compares your 8-second average heart rate with the target.
3. If you are outside the *dead band*, power changes by `gain × error` (W per bpm), limited to *Max step* and kept between *Min* and *Max power*.
4. **Safety:** at or above the *safety heart-rate limit* power drops to *Min power*. If the heart-rate signal is lost for more than 10 s, power is held.

Heart rate lags behind effort by a minute or more, so the defaults are deliberately slow. If it oscillates, lower the gain or lengthen the interval.

## Workouts (`.zwo`)

Power in `.zwo` files is a fraction of FTP, so set your **FTP** in *Settings* first.

| Supported | Notes |
|---|---|
| `Warmup`, `Cooldown`, `Ramp` | linear ramp from `PowerLow` to `PowerHigh` |
| `SteadyState` | |
| `IntervalsT` | expanded into on/off blocks |
| `FreeRide`, `MaxEffort` | no fixed target – the previous power is kept, adjust with + / − |

Text events, cadence targets and other tags are ignored. The **+ / −** digits add a power offset to the whole workout. While you stand up (stand-up break) the workout clock keeps running.

## Settings

| Setting | Default | Meaning |
|---|---|---|
| Language | English | UI language, remembered |
| Safety heart-rate limit | 170 bpm | power drops to minimum at or above this |
| Max heart rate | 185 bpm | basis for the heart-rate zones in the summary (separate from the safety limit) |
| Start power | 100 W | power during warm-up |
| Min / Max power | 60 / 250 W | limits for the heart-rate controller |
| Warm-up | 5 min | fixed power before control starts |
| Adjust interval | 10 s | how often power is adjusted |
| Gain | 1 W/bpm | power change per bpm of error |
| Max step | 5 W | largest single change |
| Dead band | ±1 bpm | no change inside this band |
| Stand-up power / cadence | 180 W / 60 rpm | used by the stand-up button |
| Auto return | 0 s | 0 = return manually, otherwise after N seconds |
| Calorie efficiency | 24 % | gross efficiency used for calories |
| FTP | 200 W | for `.zwo` workouts, TSS and power zones |

Settings are stored in your browser (`localStorage`).

## Laps

The lap bar under the numbers shows the current lap and the time spent in it. A new lap starts when the **target** changes and stays changed for 3 seconds: the target heart rate (heart-rate mode), the target power (manual mode), the workout step or power offset (workout mode), starting or ending a stand-up break, or the metronome's target cadence. Power steps made automatically by the heart-rate controller do **not** start laps — your target is what counts. Tap **New lap** to start one yourself.

All laps (duration, target, average power / heart rate / cadence) are listed in the summary, written as lap messages into the `.fit` file and numbered in a `lap` column in the `.csv`.

## Training load and summary

Press **Stop** (or finish a workout) to get a summary: duration, calories, TSS, normalized power, intensity factor, average power, average/max heart rate, cadence, distance, and the time spent in each power and heart-rate zone. From there you can download the `.fit` / `.csv` or resume the ride.

- **Normalized power (NP):** 30-second rolling average of power, raised to the 4th power, averaged, then the 4th root. For rides shorter than 30 s it falls back to average power.
- **Intensity factor (IF)** = NP / FTP. **TSS** = duration × NP × IF / (FTP × 3600) × 100. Set your **FTP** in *Settings* for meaningful values.
- **Power zones:** 7 zones as % of FTP (<55, 55–75, 75–90, 90–105, 105–120, 120–150, >150). **Heart-rate zones:** 5 zones as % of your max heart rate (<60, 60–70, 70–80, 80–90, >90) — set *Max heart rate* in Settings.

## Compatibility

| | Works | Does not work |
|---|---|---|
| **Browsers** | Chrome / Edge (desktop, Android), Bluefy (iOS) | Safari, Firefox, Chrome on iOS |
| **Trainers** | Bluetooth **FTMS** with target-power (ERG) control | ANT+ only trainers; trainers with proprietary Bluetooth protocols |
| **Heart-rate straps** | Any Bluetooth LE strap or watch broadcasting standard heart rate | ANT+-only straps |

If your trainer connects but ignores target power, the status line shows "Trainer rejected the command".

## Using it next to Zwift (ANT+)

*Untested idea.* Zwift can read power and cadence while PulseERG controls resistance:

1. In Zwift's pairing screen pair the trainer as **Power Source** and **Cadence** only — leave **Controllable** empty so Zwift sends no resistance commands.
2. Connect Zwift over **ANT+** and PulseERG over **Bluetooth**, so the two never compete for the same Bluetooth connection.

Zwift calculates in-game speed from your power. Zwift's own ERG workouts will not work in this setup — run the `.zwo` in PulseERG instead.

## Privacy

Everything runs locally in your browser. There is no backend, no analytics and no account. Heart-rate and power data stay on your device unless you download a file yourself. The autosaved ride is kept in your browser's local storage until you start the next ride or discard it.

## Limitations

- The page must stay in the foreground with the screen on. iOS (and some Android) browsers freeze background pages, which pauses control. The app requests a screen wake lock while running.
- Rides are autosaved in your browser storage, but still download your `.fit` after each ride — clearing site data or using a private window loses them. After a reload the Bluetooth connections must be made again (one tap each); then press *Resume*.
- One Bluetooth controller at a time: close other apps that control the trainer.
- Only a subset of the `.zwo` format is supported (see above).
- On iPhone the metronome can be muted by the silent switch or stop when the screen locks.

## Safety

ERG mode changes resistance automatically. Set sensible minimum, maximum and heart-rate limits, and stop if you feel unwell. PulseERG is a training aid, not a medical device, and comes with no warranty.

## Run it yourself

It is one static file (`index.html`).

- **GitHub Pages:** push `index.html` to a repository → *Settings → Pages → Deploy from a branch → main / root*.
- **Locally:** `python3 -m http.server` in the folder, then open `http://localhost:8000` in Chrome. Web Bluetooth needs HTTPS or `localhost`.

## Related projects

PulseERG focuses on heart-rate-driven ERG and comfort features. For fuller training apps see, for example, [Flux](https://github.com/dvmarinoff/Flux), [Dundring](https://github.com/dundring/trainer) and [workin](https://github.com/jsmolka/workin) — also open-source, browser-based smart-trainer apps.

## Contributing

Issues and pull requests are welcome — especially compatibility reports (trainer model, browser, what worked). Keep it dependency-free and single-file if you can.

## License

[MIT](LICENSE)

*PulseERG is not affiliated with Zwift, Elite, Garmin, Strava or any trainer manufacturer. Product names are used only to describe compatibility and belong to their owners.*
