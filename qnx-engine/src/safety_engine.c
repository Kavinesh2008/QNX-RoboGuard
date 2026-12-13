#define _POSIX_C_SOURCE 200809L
#include "safety_engine.h"

#include <math.h>
#include <stdio.h>
#include <string.h>
#include <time.h>

#ifdef __QNXNTO__
#include <sys/neutrino.h>
#include <sys/utsname.h>
#endif

static double elapsed_ms(struct timespec start, struct timespec end) {
    double sec = (double)(end.tv_sec - start.tv_sec);
    double nsec = (double)(end.tv_nsec - start.tv_nsec);
    return (sec * 1000.0) + (nsec / 1000000.0);
}

void rg_get_runtime_version(char *buf, size_t buf_len) {
#ifdef __QNXNTO__
    struct utsname uts;
    if (uname(&uts) == 0) {
        snprintf(buf, buf_len, "QNX %s (%s)", uts.release, uts.machine);
    } else {
        snprintf(buf, buf_len, "QNX Neutrino RTOS 8.0");
    }
#else
    snprintf(buf, buf_len, "POSIX Host Test Harness (Non-QNX)");
#endif
}

int rg_validate_event(const rg_sensor_event_t *event) {
    if (!event) return 0;
    if (event->motor_id[0] == '\0') return 0;
    if (!isfinite(event->vibration) || event->vibration < 0.0 || event->vibration > 100.0) return 0;
    if (!isfinite(event->temperature) || event->temperature < -40.0 || event->temperature > 250.0) return 0;
    if (!isfinite(event->speed) || event->speed < 0.0 || event->speed > 10000.0) return 0;
    if (!isfinite(event->current) || event->current < 0.0 || event->current > 500.0) return 0;
    return 1;
}

rg_safety_result_t rg_evaluate_safety(const rg_sensor_event_t *event) {
    struct timespec t_start, t_end;
    clock_gettime(CLOCK_MONOTONIC, &t_start);

    rg_safety_result_t res;
    memset(&res, 0, sizeof(res));

    if (!rg_validate_event(event)) {
        res.valid = 0;
        res.decision = RG_DECISION_EMERGENCY_STOP;
        snprintf(res.decision_str, sizeof(res.decision_str), "EMERGENCY_STOP");
        snprintf(res.reason, sizeof(res.reason),
                 "Invalid or out-of-range sensor telemetry received; fail-safe stop triggered.");
        clock_gettime(CLOCK_MONOTONIC, &t_end);
        res.processing_latency_ms = elapsed_ms(t_start, t_end);
        return res;
    }

    res.valid = 1;

    if (event->vibration >= 7.0 || event->temperature >= 90.0 ||
        event->current >= 26.0 || event->speed > 2100.0) {
        res.decision = RG_DECISION_EMERGENCY_STOP;
        snprintf(res.decision_str, sizeof(res.decision_str), "EMERGENCY_STOP");
        snprintf(res.reason, sizeof(res.reason),
                 "QNX Safety Rule: Critical envelope exceeded (vib=%.2f, temp=%.1f, curr=%.1f).",
                 event->vibration, event->temperature, event->current);
    } else if (event->vibration >= 5.0 || event->temperature >= 80.0 || event->current >= 22.0) {
        res.decision = RG_DECISION_REDUCE_LOAD;
        snprintf(res.decision_str, sizeof(res.decision_str), "REDUCE_LOAD");
        snprintf(res.reason, sizeof(res.reason),
                 "QNX Safety Rule: High mechanical/thermal load detected; derate actuator.");
    } else if (event->vibration >= 3.8 || event->temperature >= 70.0 ||
               event->current >= 18.0 || event->speed < 900.0) {
        res.decision = RG_DECISION_WARNING;
        snprintf(res.decision_str, sizeof(res.decision_str), "WARNING");
        snprintf(res.reason, sizeof(res.reason),
                 "QNX Safety Rule: Telemetry approaching upper operating threshold.");
    } else {
        res.decision = RG_DECISION_CONTINUE;
        snprintf(res.decision_str, sizeof(res.decision_str), "CONTINUE");
        snprintf(res.reason, sizeof(res.reason),
                 "QNX Safety Rule: All parameters within nominal safety envelope.");
    }

    clock_gettime(CLOCK_MONOTONIC, &t_end);
    res.processing_latency_ms = elapsed_ms(t_start, t_end);
    return res;
}
