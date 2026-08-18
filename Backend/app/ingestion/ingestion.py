"""
ingestion.py

Single-file replacement for:
    - pdf_extractor.py
    - test_docling.py
    - structure_detector.py
    - hierarchy.py
    - chunker.py

Pipeline:
    PDF -> (GPU) Docling extraction -> in-memory structuring into
    sections -> parent/child chunking -> sample_pdf_chunks.json

Output format is IDENTICAL to the old chunker.py output, so
embedding.py and chroma_store.py require NO changes.
"""

import json
import os
import time
from contextlib import contextmanager
from pathlib import Path


@contextmanager
def stage_timer(label: str):
    """Prints how long each pipeline stage actually takes.

    Run this once before touching anything else — it tells you whether
    the 3-4 min is model loading, OCR/table extraction, or chunking,
    so you optimize the actual bottleneck instead of guessing.
    """
    start = time.perf_counter()
    yield
    elapsed = time.perf_counter() - start
    print(f"[TIMER] {label}: {elapsed:.1f}s")

# Must be set BEFORE importing torch. Prevents torch.compile/torchinductor
# from trying to JIT-compile a C extension with MSVC at runtime, which
# fails on machines without a properly configured x64 build toolchain.
os.environ["TORCH_COMPILE_DISABLE"] = "1"
os.environ["TORCHDYNAMO_DISABLE"] = "1"

import torch

# Hard kill-switch: some libraries (Docling's internal layout model)
# call torch.compile(...) directly in their own code, which can ignore
# the env vars above on certain torch/Windows combinations. Monkeypatch
# torch.compile to a no-op BEFORE docling is imported, so any internal
# @torch.compile usage just returns the original model unchanged and
# never touches the MSVC/torchinductor build path.
def _noop_compile(*args, **kwargs):
    if args and callable(args[0]) and not kwargs:
        return args[0]

    def _wrapper(fn):
        return fn

    return _wrapper


torch.compile = _noop_compile

try:
    torch._dynamo.config.disable = True
except Exception:
    pass

from transformers import AutoTokenizer

from docling.document_converter import (
    DocumentConverter,
    PdfFormatOption,
)
from docling.datamodel.base_models import InputFormat
from docling.datamodel.pipeline_options import (
    PdfPipelineOptions,
    TableFormerMode,
)
from docling.datamodel.accelerator_options import (
    AcceleratorOptions,
    AcceleratorDevice,
)
from docling.backend.pypdfium2_backend import PyPdfiumDocumentBackend


# ============================================================
# CONFIG
# ============================================================

PDF_PATH = "data/documents/sample_pdf.pdf"
OUTPUT_CHUNKS_FILE = "data/structured/sample_pdf_chunks.json"

CHILD_SIZE = 500
PARENT_SIZE = 1500
OVERLAP = 50

# ---- performance knobs ----
# TableFormerMode.ACCURATE is ~2-4x slower than FAST on table-heavy PDFs.
# Keep ACCURATE if table fidelity matters most; switch to FAST if you need
# speed and your tables are simple (few merged cells).
TABLE_MODE = TableFormerMode.ACCURATE

# Resolution multiplier for extracted picture crops. 2.0 (docling default)
# renders/encodes every picture at high-res even for a thumbnail-sized
# figure. 1.0 is still perfectly usable for downstream image processing
# / VLM captioning and is noticeably faster + smaller output.
IMAGES_SCALE = 1.0

# Only run OCR on regions Docling's layout model thinks are actually
# bitmap/scanned content, not every text-like element. Skips OCR entirely
# on pages that are already digitally-native text (the common case).
OCR_BITMAP_AREA_THRESHOLD = 0.05

# Cap CPU threads to what's actually available instead of a fixed 8,
# which under-utilizes bigger machines and over-subscribes small ones.
NUM_THREADS = min(8, os.cpu_count() or 4)


# ============================================================
# STAGE 1: PDF EXTRACTION (GPU-accelerated Docling)
# ============================================================

_CONVERTER_CACHE = None


class PDFExtractor:

    def __init__(self):

        pipeline_options = PdfPipelineOptions()

        device = (
            AcceleratorDevice.CUDA
            if torch.cuda.is_available()
            else AcceleratorDevice.CPU
        )

        pipeline_options.accelerator_options = AcceleratorOptions(
            num_threads=NUM_THREADS,
            device=device,
        )

        # Only OCR pages that actually need it, and within a page only OCR
        # regions the layout model flags as bitmap content — this avoids
        # running OCR over native selectable text, which is the single
        # biggest time sink on mostly-digital financial PDFs.
        pipeline_options.do_ocr = True
        pipeline_options.ocr_options.force_full_page_ocr = False

        # bitmap_area_threshold lives in different places across Docling
        # versions (PdfPipelineOptions vs ocr_options), and some older
        # versions don't expose it at all. Set it wherever it exists;
        # skip silently otherwise so this never breaks the pipeline.
        for target in (pipeline_options, pipeline_options.ocr_options):
            if hasattr(target, "bitmap_area_threshold"):
                target.bitmap_area_threshold = OCR_BITMAP_AREA_THRESHOLD
                break

        # Table structure detection mode (see TABLE_MODE knob above)
        pipeline_options.table_structure_options.mode = TABLE_MODE

        # Keep extracted picture images, but don't render them at full res
        pipeline_options.generate_picture_images = True
        if hasattr(pipeline_options, "images_scale"):
            pipeline_options.images_scale = IMAGES_SCALE

        global _CONVERTER_CACHE

        if _CONVERTER_CACHE is None:
            with stage_timer("Model load (layout + OCR + table-former)"):
                _CONVERTER_CACHE = DocumentConverter(
                    format_options={
                        InputFormat.PDF: PdfFormatOption(
                            pipeline_options=pipeline_options,
                            backend=PyPdfiumDocumentBackend,
                        )
                    }
                )

        self.converter = _CONVERTER_CACHE

    def extract(self, pdf_path: str) -> dict:

        pdf_path = Path(pdf_path)

        if not pdf_path.exists():
            raise FileNotFoundError(f"PDF file not found: {pdf_path}")

        print(f"Processing PDF: {pdf_path}")
        if torch.cuda.is_available():
            print("Using GPU:", torch.cuda.get_device_name(0))
        else:
            print("GPU not available, using CPU")

        # inference_mode skips autograd bookkeeping torch would otherwise
        # do for every layout/table-former forward pass. Docling doesn't
        # train here, so this is pure overhead we can drop.
        with torch.inference_mode():
            with stage_timer("Docling convert() — layout+OCR+table extraction"):
                result = self.converter.convert(pdf_path)

        print("PDF extraction completed.")

        return result.document.export_to_dict()


# ============================================================
# STAGE 2: STRUCTURE + HIERARCHY (merged, in-memory)
# ============================================================

class DocumentStructurer:
    """
    Walks the raw Docling dict directly (no intermediate JSON files)
    and groups elements into sections keyed by section headers.
    Logic ported 1:1 from the old structure_detector.py + hierarchy.py.
    """

    def __init__(self, docling_data: dict):

        self.docling_data = docling_data

        self.element_map = {}

        for collection in [
            "texts", "groups", "tables", "pictures", "key_value_items"
        ]:
            for element in docling_data.get(collection, []):
                ref = element.get("self_ref")
                if ref:
                    self.element_map[ref] = element

    def resolve_reference(self, ref):
        return self.element_map.get(ref)

    def get_page(self, content):
        prov = content.get("prov", [])
        return prov[0].get("page_no") if prov else None

    def get_body_elements(self):

        body = self.docling_data.get("body", {})
        children = body.get("children", [])

        elements = []

        for child in children:
            ref = child.get("$ref")
            if not ref:
                continue
            element = self.resolve_reference(ref)
            if element is None:
                continue
            elements.append({
                "ref": ref,
                "type": ref.split("/")[1],
                "content": element,
            })

        return elements

    def extract_list_items(self, content):

        items = []

        for child in content.get("children", []):
            ref = child.get("$ref")
            if not ref:
                continue
            child_content = self.resolve_reference(ref)
            if not child_content:
                continue
            text = child_content.get("text", "").strip()
            if text:
                items.append({
                    "text": text,
                    "page": self.get_page(child_content),
                    "source_ref": ref,
                })

        return items

    def extract_table(self, content):

        cells = content.get("data", {}).get("table_cells", [])

        return [
            {
                "text": cell.get("text", "").strip(),
                "row": cell.get("start_row_offset_idx"),
                "column": cell.get("start_col_offset_idx"),
                "row_span": cell.get("row_span", 1),
                "col_span": cell.get("col_span", 1),
                "column_header": cell.get("column_header", False),
                "row_header": cell.get("row_header", False),
            }
            for cell in cells
        ]

    def build(self):

        sections = []
        current_section = None

        def ensure_section(content):
            nonlocal current_section
            if current_section is None:
                current_section = {
                    "section_id": "section_0000",
                    "title": "Document Introduction",
                    "page_start": self.get_page(content),
                    "elements": [],
                }
                sections.append(current_section)
            return current_section

        for item in self.get_body_elements():

            content = item["content"]
            label = content.get("label", item["type"])

            if label == "section_header":
                title = content.get("text", "").strip()
                if not title:
                    continue
                current_section = {
                    "section_id": f"section_{len(sections) + 1:04d}",
                    "title": title,
                    "page_start": self.get_page(content),
                    "elements": [],
                }
                sections.append(current_section)
                continue

            if label == "text":
                text = content.get("text", "").strip()
                if not text:
                    continue
                sec = ensure_section(content)
                sec["elements"].append({
                    "type": "text",
                    "text": text,
                    "page": self.get_page(content),
                })
                continue

            if label == "list":
                items = self.extract_list_items(content)
                if items:
                    sec = ensure_section(content)
                    sec["elements"].append({
                        "type": "list",
                        "items": items,
                        "page": items[0].get("page"),
                    })
                continue

            if item["type"] == "tables":
                sec = ensure_section(content)
                sec["elements"].append({
                    "type": "table",
                    "label": content.get("label"),
                    "page": self.get_page(content),
                    "cells": self.extract_table(content),
                })

        return sections


# ============================================================
# STAGE 3: PARENT/CHILD CHUNKING (ported from chunker.py)
# ============================================================

_TOKENIZER_CACHE = None


def _get_tokenizer():
    global _TOKENIZER_CACHE
    if _TOKENIZER_CACHE is None:
        with stage_timer("Tokenizer load"):
            _TOKENIZER_CACHE = AutoTokenizer.from_pretrained(
                "BAAI/bge-base-en-v1.5"
            )
    return _TOKENIZER_CACHE


class Chunker:

    def __init__(
        self,
        sections,
        source_name: str,
        document_id: str = "",
        child_size: int = CHILD_SIZE,
        parent_size: int = PARENT_SIZE,
        overlap: int = OVERLAP,
    ):

        self.sections = sections
        self.source_name = source_name
        self.document_id = document_id

        self.child_size = child_size
        self.parent_size = parent_size
        self.overlap = overlap

        self.tokenizer = _get_tokenizer()

    # ---------------- tokenization ----------------

    def tokenize(self, text):
        return self.tokenizer.encode(text, add_special_tokens=False)

    def count_tokens(self, text):
        return len(self.tokenize(text))

    def decode(self, tokens):
        return self.tokenizer.decode(tokens, skip_special_tokens=True)

    # ---------------- recursive splitting ----------------

    def recursive_split(self, text, max_tokens):

        text = text.strip()

        if not text:
            return []

        if self.count_tokens(text) <= max_tokens:
            return [text]

        separators = ["\n\n", "\n", ". ", "? ", "! ", "; ", ", ", " "]

        for separator in separators:

            parts = text.split(separator)

            if len(parts) <= 1:
                continue

            chunks = []
            current = ""

            for part in parts:

                part = part.strip()
                if not part:
                    continue

                candidate = f"{current}{separator}{part}" if current else part

                if self.count_tokens(candidate) <= max_tokens:
                    current = candidate
                else:
                    if current:
                        chunks.append(current.strip())
                    current = part

            if current:
                chunks.append(current.strip())

            final_chunks = []

            for chunk in chunks:
                if self.count_tokens(chunk) <= max_tokens:
                    final_chunks.append(chunk)
                else:
                    final_chunks.extend(
                        self.recursive_split(chunk, max_tokens)
                    )

            if len(final_chunks) > 1:
                return final_chunks

        # Hard fallback: token-level split with overlap
        tokens = self.tokenize(text)
        chunks = []
        start = 0

        while start < len(tokens):
            end = min(start + max_tokens, len(tokens))
            chunks.append(self.decode(tokens[start:end]))
            start = end - self.overlap
            if start <= 0:
                start = end

        return chunks

    # ---------------- element/table text ----------------

    def element_to_text(self, element):

        element_type = element.get("type")

        if element_type == "text":
            return element.get("text", "").strip()

        if element_type == "list":
            list_text = []
            for item in element.get("items", []):
                text = item.get("text", "").strip()
                if text:
                    list_text.append(f"- {text}")
            return "\n".join(list_text)

        if element_type == "table":
            return self.table_to_text(element)

        return ""

    def table_to_text(self, element):

        cells = element.get("cells", [])
        if not cells:
            return ""

        rows = {}

        for cell in cells:
            row = cell.get("row", 0)
            column = cell.get("column", 0)
            text = cell.get("text", "").strip()
            rows.setdefault(row, {})
            rows[row][column] = text

        output = []

        for row_index in sorted(rows):
            columns = rows[row_index]
            row_text = " | ".join(
                columns[c] for c in sorted(columns) if columns[c]
            )
            if row_text:
                output.append(row_text)

        return "\n".join(output)

    def build_section_text(self, section):

        title = section.get("title", "").strip()
        elements = section.get("elements", [])

        parts = []
        if title:
            parts.append(title)

        for element in elements:
            text = self.element_to_text(element)
            if text:
                parts.append(text)

        return "\n\n".join(parts)

    # ---------------- parent chunks ----------------

    def create_parent_chunks(self):

        parents = []
        parent_counter = 1

        for section in self.sections:

            section_text = self.build_section_text(section)
            if not section_text:
                continue

            section_title = section.get("title", "Unknown Section")
            page = section.get("page_start")

            for part in self.recursive_split(section_text, self.parent_size):

                parent_id = f"P{parent_counter:04d}"

                parents.append({
                    "parent_id": parent_id,
                    "text": part,
                    "token_count": self.count_tokens(part),
                    "metadata": {
                        "section": section_title,
                        "page": page,
                        "source": self.source_name,
                        "parent_id": parent_id,
                        "document_id": self.document_id, # Added for Task 6
                    },
                })

                parent_counter += 1

        return parents

    # ---------------- child chunks ----------------

    def create_child_chunks(self, parents):

        children = []
        child_counter = 1

        for parent in parents:

            for child_text in self.recursive_split(
                parent["text"], self.child_size
            ):

                child_id = f"C{child_counter:04d}"

                children.append({
                    "chunk_id": child_id,
                    "parent_id": parent["parent_id"],
                    "text": child_text,
                    "token_count": self.count_tokens(child_text),
                    "metadata": {
                        "section": parent["metadata"]["section"],
                        "page": parent["metadata"]["page"],
                        "source": parent["metadata"]["source"],
                        "chunk_id": child_id,
                        "parent_id": parent["parent_id"],
                    },
                })

                child_counter += 1

        return children

    def create_chunks(self):

        print("Creating parent chunks...")
        parents = self.create_parent_chunks()
        print(f"Parent chunks: {len(parents)}")

        print("Creating child chunks...")
        children = self.create_child_chunks(parents)
        print(f"Child chunks: {len(children)}")

        return {"parents": parents, "children": children}


# ============================================================
# PIPELINE ENTRY POINT
# ============================================================

def run_ingestion(pdf_path: str = PDF_PATH, output_path: str = OUTPUT_CHUNKS_FILE, document_id: str = ""):

    pipeline_start = time.perf_counter()

    # Stage 1: extract (this is almost always where the 3-4 min goes —
    # model load + OCR + table-former inference. See [TIMER] lines.)
    with stage_timer("STAGE 1 total: PDF extraction"):
        extractor = PDFExtractor()
        docling_dict = extractor.extract(pdf_path)

    # Stage 2: structure into sections (in memory, no intermediate files)
    with stage_timer("STAGE 2 total: structuring"):
        structurer = DocumentStructurer(docling_dict)
        sections = structurer.build()
        print(f"Sections found: {len(sections)}")

    # Stage 3: chunk
    with stage_timer("STAGE 3 total: chunking"):
        chunker = Chunker(sections, source_name=str(Path(pdf_path)), document_id=document_id)
        chunks = chunker.create_chunks()

    # Save — same shape the old chunker.py produced
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(chunks, f, ensure_ascii=False, indent=2)

    print(f"\nChunks saved to: {output_path}")
    print(f"[TIMER] TOTAL pipeline time: {time.perf_counter() - pipeline_start:.1f}s")

    return chunks


if __name__ == "__main__":
    run_ingestion()