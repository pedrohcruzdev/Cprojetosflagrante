#!/usr/bin/env python3
"""Verificação final do relatório: estrutura, tabelas, imagens e resíduos."""
import re
import sys

from docx import Document

DOC = "/home/z/my-project/download/Relatorio_Tecnico_Funcional_Flagrante.docx"
doc = Document(DOC)

heads = [(p.style.name, p.text) for p in doc.paragraphs if p.style.name.startswith("Heading")]
print("== TÍTULOS ==")
for s, t in heads:
    print(f"  {s}: {t}")

print(f"\nTabelas no corpo: {len(doc.tables)} (1 é a wrapper da capa)")
for i, tb in enumerate(doc.tables[1:], start=1):
    first = tb.rows[0].cells[0].text[:38]
    print(f"  Tabela {i}: {len(tb.rows)} linhas x {len(tb.columns)} colunas | cabeçalho: {first}")

imgs = len(re.findall(r"<pic:pic[ >]", doc.element.xml))
print(f"\nImagens embutidas: {imgs}")

full = "\n".join(p.text for p in doc.paragraphs)
for tb in doc.tables:
    for row in tb.rows:
        for c in row.cells:
            full += "\n" + c.text

residuos = ["XXX", "TODO", "undefined", "NaN", "【", "____", "|---", "**", "a ser preenchido", "TBD"]
found = [r for r in residuos if r in full]
print(f"Resíduos encontrados: {found if found else 'nenhum'}")

palavras = len(re.findall(r"\S+", full))
print(f"Palavras no documento: {palavras}")
sys.exit(0 if not found else 1)
