"""Test setup: ZEPHYR is stood in for by its contract (the ``zephyr.*`` actions)."""

from __future__ import annotations

import pytest


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations: None) -> None:
    """Allow loading custom_components/zephyr_control."""
