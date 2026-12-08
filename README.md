# ZEPHYR Control

Starts your appliances and drives your EV charger at the moments [ZEPHYR](https://github.com/cardinal808/ZEPHYR) plans for them.

**ZEPHYR plans, ZEPHYR Control carries out.** ZEPHYR knows the prices, the solar forecast, your batteries and your grid limits, and plans the batteries and your appliances in one calculation. ZEPHYR Control talks to the brands — washers, dryers, dishwashers, EV chargers, heat pumps — and starts or drives them at the planned moments.

> **Status:** ZEPHYR Control checks the link with ZEPHYR and holds the appliances you set up. Starting them follows next; then the EV charger, solar surplus and the heat pump.

## Requirements
- Home Assistant 2026.1 or newer.
- [ZEPHYR](https://github.com/cardinal808/ZEPHYR), with its contract for other integrations (`zephyr.get_api`, see ZEPHYR's `docs/API.md`).

## Installation
1. HACS → three dots → *Custom repositories* → `https://github.com/cardinal808/zephyr-control`, category *Integration*.
2. Install *ZEPHYR Control*, restart Home Assistant.
3. *Settings → Devices & services → Add integration → ZEPHYR Control*.

The diagnostic sensor *ZEPHYR link* shows whether ZEPHYR is found and fits. If not, a repair says what to do.

## Appliances
*Settings → Devices & services → ZEPHYR Control → Add appliance*, one per appliance:

| Setting | |
|---|---|
| Kind | washer, dryer or dishwasher |
| Via | Home Connect (Bosch, Siemens, Neff, Gaggenau), Miele, or a smart plug (switch + power sensor) |
| Appliance in ZEPHYR | the name of the planned appliance in ZEPHYR; plan it there as well. One Control appliance per ZEPHYR appliance |
| Device / switch / power sensor | the appliance in its brand integration, or the plug; a power sensor confirms that it really runs |
| Finished by | the goal; empty = ZEPHYR's own window |
| Mode | *Control* (start at the planned moment) or *Shadow* (only show and log what Control would do) |
| Runs above, confirm within, start at most later | when a start counts as confirmed, and how long Control keeps trying when the appliance is not ready |

Control only drives the appliances set up here and never overrules a start by you or the brand's app.

## How it talks to ZEPHYR
Only through ZEPHYR's contract: actions, events and entities, with a version number. Both can be updated on their own; when they do not fit, ZEPHYR Control says which one to update.
