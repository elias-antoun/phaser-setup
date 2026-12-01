#!/bin/bash
# Start the Phaser GUI with the 2.0 GHz IF override (~/phaser_tests/config_custom.py).
cd "$HOME/pyadi-iio/examples/phaser" || exit 1
PYTHONPATH="$HOME/phaser_tests" python3 phaser_gui.py
echo
read -r -p "GUI closed. Press Enter to close this window..."
