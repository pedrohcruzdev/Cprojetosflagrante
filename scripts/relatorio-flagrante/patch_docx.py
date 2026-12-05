#!/usr/bin/env python3
"""Pós-processamento do relatório: rodapé arábico com switch de formato,
remoção de pgNumType vazio e correção da duplicação da 1ª entrada do TOC."""
import re
import shutil
import sys
import zipfile

DOC = "/home/z/my-project/download/Relatorio_Tecnico_Funcional_Flagrante.docx"
TMP = "/tmp/relatorio-patch.docx"

with zipfile.ZipFile(DOC, "r") as zin:
    names = zin.namelist()
    data = {n: zin.read(n) for n in names}

changed = []

# 1. Rodapés: PAGE -> PAGE \* arabic \* MERGEFORMAT
for n in names:
    if re.match(r"word/footer\d+\.xml$", n):
        xml = data[n].decode("utf-8")
        new = re.sub(
            r"(<w:instrText[^>]*>)\s*PAGE\s*(</w:instrText>)",
            r"\1 PAGE \\* arabic \\* MERGEFORMAT \2",
            xml,
        )
        if new != xml:
            data[n] = new.encode("utf-8")
            changed.append(f"{n}: instrText PAGE -> arabic")

# 2. Remover <w:pgNumType/> vazio do document.xml
doc_xml = data["word/document.xml"].decode("utf-8")
new_doc = doc_xml.replace("<w:pgNumType/>", "")
if new_doc != doc_xml:
    changed.append("document.xml: <w:pgNumType/> vazio removido")

# 3. Corrigir duplicação da 1ª entrada do TOC: o script de placeholders insere a
#    1ª entrada como hyperlink (PAGEREF sem resultado em cache) e repete a mesma
#    entrada em texto plano logo abaixo. Solução: preencher o resultado do
#    PAGEREF com a página da duplicata e remover o parágrafo duplicado.
m_link = re.search(
    r'<w:hyperlink w:history="1" w:anchor="(_Toc\d+)">(.*?)</w:hyperlink>',
    new_doc, re.S,
)
if m_link:
    inner = m_link.group(2)
    m_txt = re.search(r'<w:t xml:space="preserve">([^<]+)</w:t>', inner)
    entry_text = m_txt.group(1) if m_txt else ""
    tail_start = m_link.end()
    window = new_doc[tail_start:tail_start + 4000]
    m_dup = re.search(
        r'<w:p><w:pPr><w:pStyle w:val="TOC1"/>(?:(?!</w:p>).)*?'
        + re.escape(entry_text)
        + r"(?:(?!</w:p>).)*?<w:t>(\d+)</w:t>(?:(?!</w:p>).)*?</w:p>",
        window, re.S,
    )
    if m_dup and entry_text:
        page_no = m_dup.group(1)
        # preenche o resultado do PAGEREF (entre separate e end) dentro do hyperlink
        inner_filled = inner.replace(
            '<w:fldChar w:fldCharType="separate"/>'
            '<w:fldChar w:fldCharType="end"/>',
            '<w:fldChar w:fldCharType="separate"/>'
            '<w:r><w:t>' + page_no + "</w:t></w:r>"
            '<w:fldChar w:fldCharType="end"/>',
        )
        if inner_filled != inner:
            new_doc = (
                new_doc[: m_link.start()]
                + '<w:hyperlink w:history="1" w:anchor="' + m_link.group(1) + '">'
                + inner_filled
                + "</w:hyperlink>"
                + new_doc[m_link.end():]
            )
            changed.append(f"TOC: PAGEREF da 1ª entrada preenchido com página {page_no}")
        # remove o parágrafo duplicado (janela recalculada após eventual edição)
        window2 = new_doc[tail_start:tail_start + 4000]
        m_dup2 = re.search(
            r'<w:p><w:pPr><w:pStyle w:val="TOC1"/>(?:(?!</w:p>).)*?'
            + re.escape(entry_text)
            + r"(?:(?!</w:p>).)*?<w:t>\d+</w:t>(?:(?!</w:p>).)*?</w:p>",
            window2, re.S,
        )
        if m_dup2:
            start = tail_start + m_dup2.start()
            end = tail_start + m_dup2.end()
            new_doc = new_doc[:start] + new_doc[end:]
            changed.append("TOC: parágrafo duplicado da 1ª entrada removido")

if new_doc != doc_xml:
    data["word/document.xml"] = new_doc.encode("utf-8")

with zipfile.ZipFile(TMP, "w", zipfile.ZIP_DEFLATED) as zout:
    for n in names:
        zout.writestr(n, data[n])

shutil.move(TMP, DOC)
print("Alterações:", changed if changed else "nenhuma necessária")
sys.exit(0)
