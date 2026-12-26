# Phaser Guide

Student guide for the **ADALM-PHASER (CN0566)** phased array lab.

By **Elias Antoun** &mdash; Notre Dame University &ndash; Louaize.

### 👉 Students: use the guide

**<https://elias-antoun.github.io/phaser-setup/>**

---

## Connect

1. First time only: install [UltraVNC Viewer](https://uvnc.com/downloads/ultravnc.html).
2. Plug in the Phaser's USB-C power supply. Wait about 1 minute.
3. Connect your laptop to the Pi with the Ethernet cable.
4. Open UltraVNC Viewer, enter `10.42.0.1` and click **Connect**.
5. Enter the VNC password from your instructor.

## HB100

1. Connect the HB100 to the power bank with the cable from the box.
2. Put it on the stand, flat antenna side facing the array, at the same height.
3. Place it about 1.5 m straight in front of the array.

## Labs

| Lab | Start |
|---|---|
| 2–11 | Double-click **Phaser GUI** on the desktop, choose the lab at the bottom |
| 1 | `python ~/phaser_tests/phaser_minimal_example_2ghz.py` |
| 12 (FMCW) | HB100 off, then `cd ~/pyadi-iio/examples/phaser && python RADAR_FFT_Waterfall.py` |

Always use the **Phaser GUI** icon. Starting the GUI from Thonny gives empty plots.

## Shut down

1. Close the GUI with **Close Program**.
2. Desktop menu ▸ **Shutdown**. Wait for the green light on the Pi to stop.
3. Unplug the power supply, the HB100 and the Ethernet cable.

## Pi files

[`pi-files/`](pi-files) holds the files that live in `~/phaser_tests` on the Pi.
This board's LO cannot reach about 12.6 GHz, so the GUI and calibration run
with a 2.0 GHz IF instead of ADI's 2.2 GHz (`config_custom.py`). The desktop
icon (`phaser-gui.desktop`, `start_gui.sh`) applies it.

## The page

`index.html` is the whole guide, with no build step; GitHub Pages serves `main`.

`ui.js` and `ui.css` add the search (Ctrl+K), theme switch, setup diagram dots and the
Lab 2 demo on top of it: delete their two tags and the guide is plain again. They are
ported to plain JS from [ui lab](https://github.com/xevrion/ui-lab) by Yash Bavadiya (MIT,
see `LICENSES/ui-lab-MIT.txt`). The demo uses the lab manual's numbers: 8 elements, 14 mm
apart, 10.3 GHz. Press `?` on the page for the keyboard shortcuts.

**Tests.** `npm install`, `npx playwright install --with-deps chromium` once (it asks for
your password), then `npm test`. They are not counted as visits.
