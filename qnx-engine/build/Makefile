# QNX SDP 8.0 & Host Test Build Configuration
# Usage on QNX SDP 8.0 (after sourcing qnxsdp-env.sh):
#   make qnx
# Usage on POSIX host for unit testing the rule engine:
#   make host-test

CC_QNX ?= qcc
QNX_ARCH ?= gcc_ntox86_64
CFLAGS = -Wall -Wextra -O2 -I../include

BIN_DIR = bin

.PHONY: all qnx host-test clean

all: qnx

$(BIN_DIR):
	mkdir -p $(BIN_DIR)

qnx: $(BIN_DIR)
	$(CC_QNX) -V$(QNX_ARCH) $(CFLAGS) ../src/safety_engine.c ../src/main.c -lsocket -o $(BIN_DIR)/roboguard_qnx_engine

host-test: $(BIN_DIR)
	gcc $(CFLAGS) ../src/safety_engine.c ../tests/test_safety_engine.c -o $(BIN_DIR)/test_safety_engine
	./$(BIN_DIR)/test_safety_engine

clean:
	rm -rf $(BIN_DIR)
