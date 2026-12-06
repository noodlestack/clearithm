"""Source-grounded invoice field extraction using Google LangExtract."""

from __future__ import annotations

import os
from typing import Any

import langextract as lx


def _bridge_api_key() -> str | None:
    key = os.getenv("LANGEXTRACT_API_KEY") or os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    if key and not os.getenv("LANGEXTRACT_API_KEY"):
        os.environ["LANGEXTRACT_API_KEY"] = key
    return key


INVOICE_PROMPT = (
    "Extract vendorName, invoiceNumber, invoiceDate, dueDate, subtotal, "
    "taxAmount, totalAmount, and lineItem descriptions with exact text spans."
)

EXAMPLES = [
    lx.data.ExampleData(
        text="Vendor: Acme Cloud\nInvoice #: ACM-101\nSubtotal: $100.00\nTax: $8.00\nTotal: $108.00",
        extractions=[
            lx.data.Extraction(extraction_class="vendorName", extraction_text="Acme Cloud"),
            lx.data.Extraction(extraction_class="invoiceNumber", extraction_text="ACM-101"),
            lx.data.Extraction(extraction_class="subtotal", extraction_text="$100.00"),
            lx.data.Extraction(extraction_class="taxAmount", extraction_text="$8.00"),
            lx.data.Extraction(extraction_class="totalAmount", extraction_text="$108.00"),
        ],
    )
]


def extract_invoice_provenance(document_text: str, model_id: str | None = None) -> dict[str, Any]:
    """Extract source-grounded invoice spans via LangExtract."""
    if not _bridge_api_key():
        raise RuntimeError(
            "Missing GEMINI_API_KEY / LANGEXTRACT_API_KEY. Set one in .env to run live LangExtract."
        )

    selected_model = model_id or os.getenv("CLEARITHM_GEMINI_MODEL", "gemini-4-hydrogen")
    result = lx.extract(
        text_or_documents=document_text,
        prompt_description=INVOICE_PROMPT,
        examples=EXAMPLES,
        model_id=selected_model,
    )
    extractions = [
        {
            "class": item.extraction_class,
            "text": item.extraction_text,
            "char_interval": getattr(item, "char_interval", None),
        }
        for item in getattr(result, "extractions", [])
    ]
    return {"model": selected_model, "extractions": extractions}


if __name__ == "__main__":
    sample = (
        "Vendor: Vertex Cloud Platform\nInvoice #: VCP-2026-4100\n"
        "Subtotal: $1,030.00\nTax: $82.40\nTotal: $1,112.40"
    )
    print(extract_invoice_provenance(sample))
