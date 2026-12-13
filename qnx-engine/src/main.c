/*
 * QNX RoboGuard Native Safety Engine TCP/JSON Server
 * Target: QNX SDP 8.0 (Neutrino RTOS)
 * Protocol: Newline-delimited JSON over TCP (default port 9100)
 */
#define _POSIX_C_SOURCE 200809L
#include "safety_engine.h"

#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifdef _WIN32
#include <winsock2.h>
#include <ws2tcpip.h>
typedef SOCKET rg_sock_t;
#define RG_INVALID_SOCK INVALID_SOCKET
#define rg_close_sock(s) closesocket(s)
#else
#include <arpa/inet.h>
#include <netinet/in.h>
#include <signal.h>
#include <sys/socket.h>
#include <unistd.h>
typedef int rg_sock_t;
#define RG_INVALID_SOCK (-1)
#define rg_close_sock(s) close(s)
#endif

#define DEFAULT_PORT 9100
#define BUF_SIZE 1024

static int extract_json_string(const char *json, const char *key, char *out, size_t out_len) {
    char pattern[64];
    snprintf(pattern, sizeof(pattern), "\"%s\"", key);
    const char *p = strstr(json, pattern);
    if (!p) return 0;
    p = strchr(p + strlen(pattern), ':');
    if (!p) return 0;
    p = strchr(p, '"');
    if (!p) return 0;
    p++;
    const char *end = strchr(p, '"');
    if (!end) return 0;
    size_t len = (size_t)(end - p);
    if (len >= out_len) len = out_len - 1;
    memcpy(out, p, len);
    out[len] = '\0';
    return 1;
}

static int extract_json_double(const char *json, const char *key, double *out) {
    char pattern[64];
    snprintf(pattern, sizeof(pattern), "\"%s\"", key);
    const char *p = strstr(json, pattern);
    if (!p) return 0;
    p = strchr(p + strlen(pattern), ':');
    if (!p) return 0;
    p++;
    while (*p == ' ' || *p == '\t') p++;
    char *endptr = NULL;
    double val = strtod(p, &endptr);
    if (endptr == p) return 0;
    *out = val;
    return 1;
}

static void handle_client(rg_sock_t client_fd) {
    char buf[BUF_SIZE];
#ifdef _WIN32
    int n = recv(client_fd, buf, (int)(sizeof(buf) - 1), 0);
#else
    ssize_t n = recv(client_fd, buf, sizeof(buf) - 1, 0);
#endif
    if (n <= 0) {
        rg_close_sock(client_fd);
        return;
    }
    buf[n] = '\0';

    char version[96];
    rg_get_runtime_version(version, sizeof(version));

    char cmd[32] = {0};
    extract_json_string(buf, "command", cmd, sizeof(cmd));

    char reply[1024];
    if (strcmp(cmd, "PING") == 0) {
        snprintf(reply, sizeof(reply),
                 "{\"status\":\"OK\",\"qnxVersion\":\"%s\"}\n",
                 version);
    } else if (strcmp(cmd, "EVALUATE_SAFETY") == 0) {
        rg_sensor_event_t ev;
        memset(&ev, 0, sizeof(ev));
        int has_id = extract_json_string(buf, "motorId", ev.motor_id, sizeof(ev.motor_id));
        int has_vib = extract_json_double(buf, "vibration", &ev.vibration);
        int has_temp = extract_json_double(buf, "temperature", &ev.temperature);
        int has_spd = extract_json_double(buf, "speed", &ev.speed);
        int has_curr = extract_json_double(buf, "current", &ev.current);

        if (!has_id || !has_vib || !has_temp || !has_spd || !has_curr) {
            /* Force validation failure -> fail-safe EMERGENCY_STOP */
            ev.motor_id[0] = '\0';
        }

        rg_safety_result_t res = rg_evaluate_safety(&ev);
        snprintf(reply, sizeof(reply),
                 "{\"motorId\":\"%s\",\"decision\":\"%s\",\"reason\":\"%s\","
                 "\"processingLatencyMs\":%.4f,\"qnxVersion\":\"%s\"}\n",
                 ev.motor_id, res.decision_str, res.reason,
                 res.processing_latency_ms, version);
    } else {
        snprintf(reply, sizeof(reply),
                 "{\"error\":\"Unknown command\",\"qnxVersion\":\"%s\"}\n",
                 version);
    }

#ifdef _WIN32
    send(client_fd, reply, (int)strlen(reply), 0);
#else
    send(client_fd, reply, strlen(reply), 0);
#endif
    rg_close_sock(client_fd);
}

int main(int argc, char *argv[]) {
#ifdef _WIN32
    WSADATA wsa;
    if (WSAStartup(MAKEWORD(2, 2), &wsa) != 0) {
        fprintf(stderr, "WSAStartup failed\n");
        return 1;
    }
#else
    signal(SIGPIPE, SIG_IGN);
#endif

    int port = (argc > 1) ? atoi(argv[1]) : DEFAULT_PORT;

    rg_sock_t server_fd = socket(AF_INET, SOCK_STREAM, 0);
    if (server_fd == RG_INVALID_SOCK) {
        perror("socket");
#ifdef _WIN32
        WSACleanup();
#endif
        return 1;
    }

    int opt = 1;
    setsockopt(server_fd, SOL_SOCKET, SO_REUSEADDR, (const char *)&opt, sizeof(opt));

    struct sockaddr_in addr;
    memset(&addr, 0, sizeof(addr));
    addr.sin_family = AF_INET;
    addr.sin_addr.s_addr = INADDR_ANY;
    addr.sin_port = htons((uint16_t)port);

    if (bind(server_fd, (struct sockaddr *)&addr, sizeof(addr)) < 0) {
        perror("bind");
        rg_close_sock(server_fd);
#ifdef _WIN32
        WSACleanup();
#endif
        return 1;
    }

    if (listen(server_fd, 16) < 0) {
        perror("listen");
        rg_close_sock(server_fd);
#ifdef _WIN32
        WSACleanup();
#endif
        return 1;
    }

    char version[96];
    rg_get_runtime_version(version, sizeof(version));
    printf("[QNX RoboGuard Engine] Listening on port %d (%s)\n", port, version);

    while (1) {
        rg_sock_t client_fd = accept(server_fd, NULL, NULL);
        if (client_fd != RG_INVALID_SOCK) {
            handle_client(client_fd);
        }
    }

    rg_close_sock(server_fd);
#ifdef _WIN32
    WSACleanup();
#endif
    return 0;
}
