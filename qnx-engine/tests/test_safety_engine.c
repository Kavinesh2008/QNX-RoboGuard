#include "../include/safety_engine.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>

int main(void) {
    char version[96];
    rg_get_runtime_version(version, sizeof(version));
    assert(strlen(version) > 0);

    /* 1. Nominal operating envelope */
    rg_sensor_event_t nominal = {"MTR-101", 1.4, 48.0, 1480.0, 12.2};
    rg_safety_result_t r1 = rg_evaluate_safety(&nominal);
    assert(r1.valid == 1);
    assert(r1.decision == RG_DECISION_CONTINUE);

    /* 2. Warning boundary (vibration == 3.8, speed < 900) */
    rg_sensor_event_t warn_vib = {"MTR-102", 3.8, 55.0, 1450.0, 14.0};
    rg_safety_result_t r2 = rg_evaluate_safety(&warn_vib);
    assert(r2.valid == 1);
    assert(r2.decision == RG_DECISION_WARNING);

    rg_sensor_event_t warn_spd = {"MTR-102", 1.5, 50.0, 899.0, 12.0};
    rg_safety_result_t r2b = rg_evaluate_safety(&warn_spd);
    assert(r2b.valid == 1);
    assert(r2b.decision == RG_DECISION_WARNING);

    /* 3. Reduce Load boundary (vibration == 5.0, temp == 80.0, current == 22.0) */
    rg_sensor_event_t reduce = {"MTR-103", 5.0, 80.0, 1350.0, 22.0};
    rg_safety_result_t r3 = rg_evaluate_safety(&reduce);
    assert(r3.valid == 1);
    assert(r3.decision == RG_DECISION_REDUCE_LOAD);

    /* 4. Emergency Stop boundaries */
    rg_sensor_event_t estop_vib = {"MTR-105", 7.0, 60.0, 1400.0, 15.0};
    assert(rg_evaluate_safety(&estop_vib).decision == RG_DECISION_EMERGENCY_STOP);

    rg_sensor_event_t estop_temp = {"MTR-105", 2.0, 90.0, 1400.0, 15.0};
    assert(rg_evaluate_safety(&estop_temp).decision == RG_DECISION_EMERGENCY_STOP);

    rg_sensor_event_t estop_curr = {"MTR-105", 2.0, 55.0, 1400.0, 26.0};
    assert(rg_evaluate_safety(&estop_curr).decision == RG_DECISION_EMERGENCY_STOP);

    rg_sensor_event_t estop_spd = {"MTR-105", 2.0, 55.0, 2101.0, 15.0};
    assert(rg_evaluate_safety(&estop_spd).decision == RG_DECISION_EMERGENCY_STOP);

    /* 5. Invalid inputs trigger fail-safe EMERGENCY_STOP */
    rg_sensor_event_t invalid_empty_id = {"", 1.0, 40.0, 1000.0, 10.0};
    rg_safety_result_t r5a = rg_evaluate_safety(&invalid_empty_id);
    assert(r5a.valid == 0);
    assert(r5a.decision == RG_DECISION_EMERGENCY_STOP);

    rg_sensor_event_t invalid_neg = {"MTR-105", -1.0, 40.0, 1000.0, 10.0};
    rg_safety_result_t r5b = rg_evaluate_safety(&invalid_neg);
    assert(r5b.valid == 0);
    assert(r5b.decision == RG_DECISION_EMERGENCY_STOP);

    printf("[QNX Safety Engine Tests] All 10 boundary & fail-safe assertions passed.\n");
    return 0;
}
