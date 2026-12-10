### EV charger: ZEPHYR plans the charger again
Fix.
- The request to ZEPHYR (`plan_flexible`) carried fields meant for the panel (`cloud`, `phases`, `solar_surplus_w`, `soc`, `soc_target`); ZEPHYR refuses unknown fields, so the charger got no plan since 0.1.19. The request has only ZEPHYR's fields again; the tests check them against ZEPHYR's contract.
