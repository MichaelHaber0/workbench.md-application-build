#!/bin/sh
# Starts the Windows program through Wine for the tests. The test tool wants to start a file, and Wine wants the program as its first word.
exec "$WB_WINE" "$WB_EXE" "$@"
