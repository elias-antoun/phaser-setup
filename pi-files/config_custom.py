"""Local override of ~/pyadi-iio/examples/phaser/config.py.

This board's LO cannot reach ~12.6 GHz, which the default 2.2 GHz IF needs
with a ~10.43 GHz HB100. A 2.0 GHz IF puts the LO at ~12.43 GHz, which works.

phaser_gui.py and phaser_examples.py try `import config_custom` before
`import config`, so keep this file in ~/phaser_tests and start them with
PYTHONPATH=~/phaser_tests. Nothing in pyadi-iio is changed.
"""
from config import *  # noqa: F401,F403  (ADI defaults, from the examples folder)

Rx_freq = int(2.0e9)  # Pluto Rx LO / IF (ADI default 2.2e9)
Tx_freq = Rx_freq
