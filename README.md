# ZEPHYR Control

Starts your appliances and drives your EV charger at the moments [ZEPHYR](https://github.com/cardinal808/ZEPHYR) plans for them.

**ZEPHYR plans, ZEPHYR Control carries out.** ZEPHYR knows the prices, the solar forecast, your batteries and your grid limits, and plans the batteries and your appliances in one calculation. ZEPHYR Control talks to the brands — washers, dryers, dishwashers, EV chargers, heat pumps — and starts or drives them at the planned moments.

> **Status:** the first release only checks the link with ZEPHYR. Appliances follow; then the EV charger, solar surplus and the heat pump.

## Requirements
- Home Assistant 2026.1 or newer.
- [ZEPHYR](https://github.com/cardinal808/ZEPHYR), with its contract for other integrations (`zephyr.get_api`, see ZEPHYR's `docs/API.md`).

## Installation
1. HACS → three dots → *Custom repositories* → `https://github.com/cardinal808/zephyr-control`, category *Integration*.
2. Install *ZEPHYR Control*, restart Home Assistant.
3. *Settings → Devices & services → Add integration → ZEPHYR Control*.

The diagnostic sensor *ZEPHYR link* shows whether ZEPHYR is found and fits. If not, a repair says what to do.

## How it talks to ZEPHYR
Only through ZEPHYR's contract: actions, events and entities, with a version number. Both can be updated on their own; when they do not fit, ZEPHYR Control says which one to update.
