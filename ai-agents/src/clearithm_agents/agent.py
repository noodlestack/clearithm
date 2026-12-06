"""Google ADK multi-agent Accounts Payable orchestrator for Clearithm."""

from __future__ import annotations

import os
from typing import Any

from google.adk.agents import Agent


def verify_invoice_math(
    line_item_amounts: list[float],
    subtotal: float,
    tax_amount: float,
    stated_total: float,
) -> dict[str, Any]:
    """Deterministically verify invoice arithmetic against line items and tax."""
    computed_sub = round(sum(line_item_amounts), 2)
    expected_total = round(subtotal + tax_amount, 2)
    sub_diff = round(abs(computed_sub - subtotal), 2)
    total_diff = round(abs(expected_total - stated_total), 2)

    return {
        "computed_subtotal": computed_sub,
        "expected_total": expected_total,
        "subtotal_matches": sub_diff <= 0.05,
        "total_matches": total_diff <= 0.05,
        "total_discrepancy": total_diff,
    }


def classify_approval_tier(total_amount: float, risk_level: str) -> dict[str, str]:
    """Route invoice to auto_ready, finance_manager, or vp_finance based on policy."""
    normalized_risk = risk_level.strip().lower()
    if total_amount >= 10000 or normalized_risk == "high":
        return {
            "approval_tier": "vp_finance",
            "reason": "Total >= $10,000 or high audit risk requires VP Finance sign-off.",
        }
    if total_amount < 1000 and normalized_risk == "low":
        return {
            "approval_tier": "auto_ready",
            "reason": "Low-risk invoice under $1,000 eligible for straight-through approval.",
        }
    return {
        "approval_tier": "finance_manager",
        "reason": "Standard $1,000-$10,000 band routed to Finance Manager.",
    }


DEFAULT_MODEL = os.getenv("CLEARITHM_AUDIT_MODEL", "gemini-4-neon")

root_agent = Agent(
    name="clearithm_ap_orchestrator",
    model=DEFAULT_MODEL,
    description=(
        "Accounts Payable verification agent that audits extracted invoice math, "
        "checks policy thresholds, and recommends approval or hold actions."
    ),
    instruction=(
        "You are Clearithm's AP Audit Agent. Always call verify_invoice_math and "
        "classify_approval_tier with exact extracted numbers before issuing a recommendation. "
        "Flag any arithmetic discrepancy, duplicate indicator, or suspicious remittance instruction."
    ),
    tools=[verify_invoice_math, classify_approval_tier],
)
