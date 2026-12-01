"""Measure the HB100 signal level at the Phaser, without the GUI.

Keep it in its own folder on the Pi (e.g. ~/phaser_tests) and run:
    python hb100_check.py          (Pluto IF 2.0 GHz, like phaser_find_hb100.py)
    python hb100_check.py 2.2      (Pluto IF 2.2 GHz, like the GUI / minimal example)
It only reads from ~/pyadi-iio/examples/phaser (helper code and the saved
HB100 frequency); it writes nothing there. Stop the live readout with Ctrl+C.
"""
import os
import sys
import time

import numpy as np

import adi

EXAMPLES = os.path.expanduser("~/pyadi-iio/examples/phaser")
sys.path.insert(0, EXAMPLES)
from phaser_functions import load_hb100_cal  # noqa: E402

RX_GAIN = 30  # dB, Pluto receive gain (ADI examples use 0)
N = 4096  # samples per capture
IF_OFFSET = 1e6  # put the tone 1 MHz away from DC
RX_LO = float(sys.argv[1]) * 1e9 if len(sys.argv) > 1 else 2.0e9  # Pluto IF, Hz

phaser = adi.CN0566(uri="ip:localhost")
sdr = adi.ad9361(uri="ip:192.168.2.1")
print("Connected to Phaser and Pluto.")

sdr._ctrl.debug_attrs["adi,frequency-division-duplex-mode-enable"].value = "1"
sdr._ctrl.debug_attrs["adi,ensm-enable-txnrx-control-enable"].value = "0"
sdr._ctrl.debug_attrs["initialize"].value = "1"
sdr.rx_enabled_channels = [0, 1]
sdr.sample_rate = int(30e6)
sdr.rx_buffer_size = N
sdr.rx_rf_bandwidth = int(10e6)
sdr.gain_control_mode_chan0 = "manual"
sdr.gain_control_mode_chan1 = "manual"
sdr.rx_hardwaregain_chan0 = RX_GAIN
sdr.rx_hardwaregain_chan1 = RX_GAIN
sdr.tx_hardwaregain_chan0 = -80
sdr.tx_hardwaregain_chan1 = -80
sdr.rx_lo = int(RX_LO)

for i in range(8):
    phaser.set_chan_gain(i, 127, apply_cal=False)  # all elements at full gain
phaser.set_beam_phase_diff(0.0)  # beam straight ahead

here = os.getcwd()
os.chdir(EXAMPLES)  # load_hb100_cal reads its file from the current folder
try:
    f0 = load_hb100_cal()
    print("Saved HB100 frequency: %.4f GHz" % (f0 / 1e9))
except Exception:
    f0 = 10.525e9
    print("No saved HB100 frequency, using 10.525 GHz")
os.chdir(here)

win = np.blackman(N)
freqs = np.fft.fftshift(np.fft.fftfreq(N, 1 / 30e6)) / 1e6


def measure(rf):
    """Tune to rf, return (tone offset MHz, peak dBFS, peak above floor dB, max ADC counts)."""
    phaser.lo = int(rf + sdr.rx_lo - IF_OFFSET)
    time.sleep(0.05)
    for _ in range(6):
        sdr.rx()  # discard buffers captured before the retune
    d = sdr.rx()
    s = d[0] + d[1]
    spec = np.fft.fftshift(np.abs(np.fft.fft(s * win)))
    db = 20 * np.log10(spec / (np.sum(win) * 2**12) + 1e-12)
    db[N // 2 - 3 : N // 2 + 4] = -200  # ignore DC / LO leakage
    k = int(np.argmax(db))
    return freqs[k], db[k], db[k] - np.median(db), int(np.max(np.abs(np.real(d[0]))))


print("\nSearching +/-60 MHz around the saved frequency (Rx gain %d dB, IF %.1f GHz)..."
      % (RX_GAIN, RX_LO / 1e9))
print("   RF (GHz)   Phaser LO (GHz)   peak dBFS   above floor   max ADC counts")
best = None
for rf in np.arange(f0 - 60e6, f0 + 60e6 + 1, 8e6):
    off, pk, snr, cnt = measure(rf)
    print("   %.4f     %.4f           %7.1f      %5.1f dB       %5d"
          % (rf / 1e9, (rf + RX_LO - IF_OFFSET) / 1e9, pk, snr, cnt))
    if best is None or snr > best[1]:
        best = (rf, snr)

print("\nStrongest at %.4f GHz, %.1f dB above the noise floor." % (best[0] / 1e9, best[1]))
print("Pure noise reads about 12-16 dB here. A real tone reads well over 20 dB")
print("AND stays at the same 'tone at' frequency in the live readout.")
print("\nLive readout at that frequency. Move / rotate the HB100 and watch. Ctrl+C to stop.\n")
try:
    while True:
        off, pk, snr, cnt = measure(best[0])
        print("peak %7.1f dBFS   %5.1f dB above floor   max counts %5d   tone at %+.2f MHz"
              % (pk, snr, cnt, off))
        time.sleep(0.3)
except KeyboardInterrupt:
    print("\nStopped.")
del sdr, phaser  # close the connections cleanly, as the ADI examples do
