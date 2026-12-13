#ifndef ROBOGUARD_SAFETY_ENGINE_H
#define ROBOGUARD_SAFETY_ENGINE_H

#include <stddef.h>

#ifdef __cplusplus
extern "C" {
#endif

typedef enum {
    RG_DECISION_CONTINUE = 0,
    RG_DECISION_WARNING = 1,
    RG_DECISION_REDUCE_LOAD = 2,
    RG_DECISION_EMERGENCY_STOP = 3
} rg_decision_t;

typedef struct {
    char motor_id[32];
    double vibration;
    double temperature;
    double speed;
    double current;
} rg_sensor_event_t;

typedef struct {
    rg_decision_t decision;
    char decision_str[24];
    char reason[192];
    double processing_latency_ms;
    int valid;
} rg_safety_result_t;

/**
 * Validates incoming sensor telemetry bounds.
 * Returns 1 if valid, 0 if invalid.
 */
int rg_validate_event(const rg_sensor_event_t *event);

/**
 * Evaluates deterministic safety rules and records processing latency.
 */
rg_safety_result_t rg_evaluate_safety(const rg_sensor_event_t *event);

/**
 * Returns the runtime OS/QNX version string.
 */
void rg_get_runtime_version(char *buf, size_t buf_len);

#ifdef __cplusplus
}
#endif

#endif /* ROBOGUARD_SAFETY_ENGINE_H */
