### ZEPHYR's feedback on EVCC's and the app's plan
OPDRACHT-zephyr-api-consumer-feedback §2 (ZEPHYR feature `plan_feedback`).
- For a charger EVCC or the car's app steers, the panel snapshot has `conflicts`: where its plan and the house go over the grid limit, from ZEPHYR's event `zephyr_plan_feedback` and, after a restart, from `get_plan`. Kinds Control does not know are left out; null with a ZEPHYR without the feature.
