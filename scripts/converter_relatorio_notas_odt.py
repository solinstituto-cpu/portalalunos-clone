#!/usr/bin/env python3
# -*- coding: utf-8 -*-
r"""
Converte relatório de notas exportado do LibreOffice / BrOffice (*.odt)
para o CSV usado na importação do portal.

Formato de saída (igual importNotasService.ts):
  aluno;disciplina;turma;curso;nota;tipo

  Cada aluno com as duas avaliações gera **duas linhas** no CSV:
  tipo = prova (AV teórica) e tipo = pratica (AV prática).

  tipo = prova   → AV / nota teórica
  tipo = pratica → nota prática

Curso: se não vier explícito no ODT, usa o texto antes do primeiro " - " da turma.

Metadados (Disciplina / Turma): lê parágrafos, texto plano do XML (spans), tabelas de
cabeçalho e, por fim, o nome do arquivo (ex.: "... - nota Massagem Ayurvédica.docx.odt").

Uso:
  python converter_relatorio_notas_odt.py "C:\caminho\relatorio.odt"
  python converter_relatorio_notas_odt.py "C:\caminho\relatorio.odt" "C:\saida"
  python converter_relatorio_notas_odt.py "C:\pasta_com_odt" "C:\saida"

Requisitos: só biblioteca padrão (zipfile + xml).
"""

from __future__ import annotations

import csv
import re
import sys
import zipfile
from pathlib import Path
import xml.etree.ElementTree as ET

TABLE_NS = "{urn:oasis:names:tc:opendocument:xmlns:table:1.0}"


def local_tag(tag: str) -> str:
    if not tag:
        return ""
    return tag.split("}")[-1] if "}" in tag else tag


def limpar_texto(txt: str) -> str:
    return re.sub(r"\s+", " ", (txt or "")).strip()


def sanear_campo_cabecalho(s: str) -> str:
    """Remove sufixos comuns de relatório (estado da turma, traços longos)."""
    if not s:
        return ""
    t = limpar_texto(s)
    t = re.sub(r"\s*[–—]\s*Encerrada.*$", "", t, flags=re.IGNORECASE)
    t = re.sub(r"(?:[,._\s-]){4,}$", "", t)
    return limpar_texto(t)


def cell_text(cell_el: ET.Element) -> str:
    partes: list[str] = []
    for el in cell_el.iter():
        if local_tag(el.tag) == "p":
            partes.append("".join(el.itertext()))
    return limpar_texto(" ".join(partes))


def colunas_repetidas(cell_el: ET.Element) -> int:
    v = cell_el.get(TABLE_NS + "number-columns-repeated")
    try:
        n = int(v) if v else 1
    except ValueError:
        n = 1
    return max(1, n)


def linha_para_lista(row_el: ET.Element) -> list[str]:
    """Uma linha da tabela ODF → lista de textos de célula (expande number-columns-repeated)."""
    out: list[str] = []
    for child in row_el:
        if local_tag(child.tag) != "table-cell":
            continue
        txt = cell_text(child)
        rep = colunas_repetidas(child)
        for _ in range(rep):
            out.append(txt)
    return out


def tabela_para_matriz(table_el: ET.Element) -> list[list[str]]:
    rows: list[list[str]] = []
    for row in table_el:
        if local_tag(row.tag) != "table-row":
            continue
        rows.append(linha_para_lista(row))
    return rows


def todas_tabelas(root: ET.Element) -> list[ET.Element]:
    return [el for el in root.iter() if local_tag(el.tag) == "table"]


def coletar_paragrafos(root: ET.Element) -> list[str]:
    out: list[str] = []
    for el in root.iter():
        if local_tag(el.tag) == "p":
            t = limpar_texto("".join(el.itertext()))
            if t:
                out.append(t)
    return out


def texto_plano_de_xml(xml_bytes: bytes) -> str:
    """Remove tags do content.xml para localizar rótulos mesmo com <text:span> no meio."""
    try:
        raw = xml_bytes.decode("utf-8", errors="replace")
    except Exception:
        raw = str(xml_bytes)
    raw = re.sub(r"<[^>]+>", " ", raw)
    return limpar_texto(re.sub(r"\s+", " ", raw))


def extrair_campos_regex_texto_plano(texto: str) -> tuple[str, str, str]:
    """Disciplina / Turma / Professor via regex no texto linearizado do ODT."""
    disc, turma, prof = "", "", ""
    if not texto:
        return disc, turma, prof

    m = re.search(
        r"(?i)disciplina\s*[:\uFF1A–-]?\s*(.+?)(?=\s+(?:turma|nome\s+do\s+professor|professor|turno|unidade|per[ií]odo)\s*[:\uFF1A–-]|\s{3,}|$)",
        texto,
    )
    if m:
        disc = sanear_campo_cabecalho(m.group(1))

    m = re.search(
        r"(?i)turma\s*[:\uFF1A–-]?\s*(.+?)(?=\s+(?:disciplina|nome\s+do\s+professor|professor|turno|unidade|per[ií]odo)\s*[:\uFF1A–-]|\s{3,}|$)",
        texto,
    )
    if m:
        turma = sanear_campo_cabecalho(m.group(1))

    m = re.search(
        r"(?i)(?:nome\s+do\s+)?professor\s*[:\uFF1A–-]?\s*(.+?)(?=\s+(?:disciplina|turma|turno|unidade)\s*[:\uFF1A–-]|$)",
        texto,
    )
    if m:
        prof = sanear_campo_cabecalho(m.group(1))

    return disc, turma, prof


def extrair_de_tabelas_cabecalho(matrizes: list[list[list[str]]]) -> tuple[str, str, str]:
    """Cabeçalho às vezes vem em tabela (rótulo | valor ou 'Disciplina: X' numa célula)."""
    disc, turma, prof = "", "", ""
    for m in matrizes[:5]:
        for row in m[:20]:
            if not row:
                continue
            for j, cell in enumerate(row):
                cl = cell.strip().lower()
                if not cl:
                    continue
                if cl.startswith("disciplina") and ":" in cell:
                    disc = disc or sanear_campo_cabecalho(cell.split(":", 1)[-1])
                elif cl in ("disciplina", "disciplina:") and j + 1 < len(row) and row[j + 1].strip():
                    disc = disc or sanear_campo_cabecalho(row[j + 1])
                if cl.startswith("turma") and ":" in cell:
                    turma = turma or sanear_campo_cabecalho(cell.split(":", 1)[-1])
                elif cl in ("turma", "turma:") and j + 1 < len(row) and row[j + 1].strip():
                    turma = turma or sanear_campo_cabecalho(row[j + 1])
                if ("professor" in cl or "nome do professor" in cl) and ":" in cell:
                    prof = prof or sanear_campo_cabecalho(cell.split(":", 1)[-1])
                elif re.match(r"(?i)^(nome\s+do\s+)?professor$", cl) and j + 1 < len(row) and row[j + 1].strip():
                    prof = prof or sanear_campo_cabecalho(row[j + 1])
    return disc, turma, prof


def extrair_de_rotulos(paragrafos: list[str]) -> tuple[str, str, str]:
    """Parágrafos; aceita rótulo e valor no mesmo bloco ou em parágrafos consecutivos."""
    disc = ""
    turma = ""
    prof = ""
    for i, t in enumerate(paragrafos):
        tl = t.lower().strip()
        if re.match(r"(?i)^disciplina\s*[:：\uFF1A–-]?\s*", t) and len(t) > 12:
            rest = re.sub(r"(?i)^disciplina\s*[:：\uFF1A–-]?\s*", "", t).strip()
            if rest:
                disc = sanear_campo_cabecalho(rest)
        elif tl in ("disciplina", "disciplina:", "disciplina：") and i + 1 < len(paragrafos):
            disc = sanear_campo_cabecalho(paragrafos[i + 1])

        if re.match(r"(?i)^turma\s*[:：\uFF1A–-]?\s*", t) and len(t) > 8:
            rest = re.sub(r"(?i)^turma\s*[:：\uFF1A–-]?\s*", "", t).strip()
            if rest:
                turma = sanear_campo_cabecalho(rest)
        elif tl in ("turma", "turma:", "turma：") and i + 1 < len(paragrafos):
            turma = sanear_campo_cabecalho(paragrafos[i + 1])

        if re.match(r"(?i)^(nome\s+do\s+)?professor\s*[:：\uFF1A–-]?\s*", t) and len(t) > 12:
            rest = re.sub(r"(?i)^(nome\s+do\s+)?professor\s*[:：\uFF1A–-]?\s*", "", t).strip()
            if rest:
                prof = sanear_campo_cabecalho(rest)
        elif re.match(r"(?i)^(nome\s+do\s+)?professor$", tl) and i + 1 < len(paragrafos):
            prof = sanear_campo_cabecalho(paragrafos[i + 1])
    return disc, turma, prof


def disciplina_turma_do_nome_arquivo(path: Path) -> tuple[str, str]:
    """
    Fallback pelo nome do ficheiro, ex.:
    Massoterapia oriental - 2ºF - nota Massagem Ayurvédica.docx.odt
    """
    stem = path.stem
    if stem.lower().endswith(".docx"):
        stem = stem[:-5]
    disc = ""
    turma = ""
    m = re.search(r"(?i)\bnota\s+(.+)$", stem)
    if m:
        disc = sanear_campo_cabecalho(m.group(1))
    m2 = re.search(r"(?i)^(.+?)\s*-\s*nota\s+", stem)
    if m2:
        turma = sanear_campo_cabecalho(m2.group(1))
    return disc, turma


def reunir_metadata(
    paragrafos: list[str],
    xml_bytes: bytes,
    matrizes: list[list[list[str]]],
    path: Path,
) -> tuple[str, str, str]:
    d1, t1, p1 = extrair_de_rotulos(paragrafos)
    d2, t2, p2 = extrair_campos_regex_texto_plano(texto_plano_de_xml(xml_bytes))
    d3, t3, p3 = extrair_de_tabelas_cabecalho(matrizes)
    d4, t4 = disciplina_turma_do_nome_arquivo(path)

    disc = d1 or d2 or d3 or d4
    turma = t1 or t2 or t3 or t4
    prof = p1 or p2 or p3
    return disc, turma, prof


def curso_da_turma(turma: str) -> str:
    if not turma:
        return ""
    return turma.split(" - ")[0].strip()


def parse_nota_br(s: str) -> float | None:
    """Nota 0–10. Valores > 10 (ex.: frequência 100) não são notas."""
    s = (s or "").strip()
    if not s or s in ("-", "—", "–"):
        return None
    s = s.replace(",", ".")
    try:
        v = float(s)
    except ValueError:
        return None
    if v < 0 or v > 10:
        return None
    return v


def _celula_eh_coluna_soma(c: str) -> bool:
    """SOMA / média final — não é coluna de nota teórica nem prática isolada."""
    cl = c.lower()
    return "soma" in cl or "média" in cl or "media" in cl


def indices_teoria_pratica(linhas_header: list[list[str]]) -> tuple[int | None, int | None, int | None]:
    """
    A partir de uma ou duas linhas de cabeçalho, encontra índices das colunas
    AV TEÓRICA (prova) e AV PRÁTICA (pratica) e coluna NOME.
    Exige colunas distintas; ignora cabeçalhos tipo SOMA DAS AVALIAÇÕES.
    """
    idx_nome: int | None = None
    cols_t: list[int] = []
    cols_p: list[int] = []

    for row in linhas_header:
        for j, c in enumerate(row):
            cl = c.lower().strip()
            if cl == "nome":
                idx_nome = j
            elif idx_nome is None and "nome" in cl and len(cl) < 28:
                idx_nome = j

            if _celula_eh_coluna_soma(c):
                continue

            tem_t = "teór" in cl or "teor" in cl
            tem_p = "prát" in cl or "prat" in cl
            # Uma célula só com "AV TEÓRICA" não deve ser contada como prática e vice-versa
            if tem_t and not tem_p:
                cols_t.append(j)
            if tem_p and not tem_t:
                cols_p.append(j)

    if idx_nome is None:
        idx_nome = 0

    # Preferir última linha de cabeçalho (subtítulos sob "Nota")
    idx_t = cols_t[-1] if cols_t else None
    idx_p = cols_p[-1] if cols_p else None

    if idx_t is not None and idx_p is not None and idx_t == idx_p:
        idx_p = None

    return idx_nome, idx_t, idx_p


def refinar_indices_por_linhas_dados(
    matriz: list[list[str]],
    inicio: int,
    idx_n: int,
    idx_t: int | None,
    idx_p: int | None,
) -> tuple[int | None, int | None]:
    """
    Garante duas colunas distintas para teórica e prática.
    - Corrige cabeçalho ambíguo ou coluna SOMA entre as notas.
    - Prioriza colunas com nota em formato BR (vírgula decimal), pegando as duas primeiras após NOME.
    """
    if inicio >= len(matriz):
        return idx_t, idx_p

    amostras = [matriz[k] for k in range(inicio, min(inicio + 8, len(matriz))) if matriz[k]]
    if not amostras:
        return idx_t, idx_p

    def coluna_nota_valida(j: int) -> bool:
        ok = 0
        for r in amostras:
            if j >= len(r):
                continue
            if parse_nota_br(r[j]) is not None:
                ok += 1
        return ok >= max(1, (len(amostras) + 1) // 2)

    precisa_inferir = (
        idx_t is None
        or idx_p is None
        or idx_t == idx_p
        or not coluna_nota_valida(idx_t)
        or not coluna_nota_valida(idx_p)
    )

    if not precisa_inferir:
        return idx_t, idx_p

    start = idx_n + 1
    ref = amostras[0]
    # 1) Duas primeiras colunas após NOME com vírgula decimal e nota 0–10 (evita SOMA inteira sem vírgula em alguns exports)
    com_virgula: list[int] = []
    for j in range(start, min(len(ref), start + 16)):
        cell = ref[j].strip()
        if "," not in cell:
            continue
        if parse_nota_br(cell) is None:
            continue
        if j not in com_virgula:
            com_virgula.append(j)
        if len(com_virgula) >= 2:
            return com_virgula[0], com_virgula[1]

    # 2) Qualquer duas primeiras colunas com nota 0–10 válida
    quais: list[int] = []
    for j in range(start, min(len(ref), start + 16)):
        if parse_nota_br(ref[j]) is None:
            continue
        if coluna_nota_valida(j) and j not in quais:
            quais.append(j)
        if len(quais) >= 2:
            return quais[0], quais[1]

    # 3) Cabeçalho apontou a mesma coluna: tenta coluna seguinte
    if idx_t is not None and idx_p is not None and idx_t == idx_p:
        j = idx_t + 1
        if j < len(ref) and parse_nota_br(ref[j]) is not None:
            return idx_t, j

    return idx_t, idx_p


def avancar_inicio_dados(matriz: list[list[str]], start: int, idx_n: int | None) -> int:
    """Pula linhas vazias ou que ainda são cabeçalho após a(s) linha(s) de título."""
    if idx_n is None:
        idx_n = 0
    while start < len(matriz):
        r = matriz[start]
        if not r or not any(c.strip() for c in r):
            start += 1
            continue
        nome = r[idx_n].strip() if idx_n < len(r) else ""
        nl = nome.lower()
        if nl in ("nome", "total", "média", "media", ""):
            start += 1
            continue
        if len(nome) < 40 and any(
            k in nl for k in ("teór", "teor", "prát", "prat", "aulas realiz", "presen", "faltas", "frequ")
        ):
            start += 1
            continue
        break
    return start


def encontrar_bloco_tabela_notas(matriz: list[list[str]]) -> tuple[int, int, int | None, int | None, int | None] | None:
    """
    Retorna (inicio_linhas_dados, fim_exclusivo, idx_nome, idx_teorica, idx_pratica)
    ou None.
    """
    if not matriz:
        return None

    for i, row in enumerate(matriz[:25]):
        idx_n, idx_t, idx_p = indices_teoria_pratica([row])
        if idx_t is not None and idx_p is not None:
            ini = avancar_inicio_dados(matriz, i + 1, idx_n)
            return ini, len(matriz), idx_n, idx_t, idx_p

    for i in range(min(24, len(matriz) - 1)):
        row_a, row_b = matriz[i], matriz[i + 1]
        joined = " ".join(row_a + row_b).lower()
        if "nome" not in joined:
            continue
        if ("teór" not in joined and "teor" not in joined) or ("prát" not in joined and "prat" not in joined):
            continue
        idx_n, idx_t, idx_p = indices_teoria_pratica([row_a, row_b])
        if idx_t is None or idx_p is None:
            continue
        ini = avancar_inicio_dados(matriz, i + 2, idx_n)
        return ini, len(matriz), idx_n, idx_t, idx_p

    return None


def escolher_matriz_principal(matrizes: list[list[list[str]]]) -> list[list[str]]:
    """Prefere a tabela com mais linhas que parecem dados (nome + notas)."""
    best: list[list[str]] | None = None
    best_score = -1
    for m in matrizes:
        bloco = encontrar_bloco_tabela_notas(m)
        if not bloco:
            continue
        inicio, fim, idx_n, _, _ = bloco
        score = 0
        for r in m[inicio:fim]:
            nome = (r[idx_n].strip() if idx_n is not None and idx_n < len(r) else "")
            if len(nome) >= 6 and re.search(r"[a-zA-ZÀ-ÿ]", nome):
                score += 1
        if score > best_score:
            best_score = score
            best = m
    if best is not None:
        return best
    return max(matrizes, key=lambda m: len(m)) if matrizes else []


def converter_relatorio_notas_odt(caminho_odt: str, pasta_saida: str | None = None) -> str:
    path = Path(caminho_odt)
    if path.suffix.lower() != ".odt":
        raise ValueError("O arquivo precisa ser .odt")

    with zipfile.ZipFile(path, "r") as zf:
        try:
            xml_bytes = zf.read("content.xml")
        except KeyError as e:
            raise ValueError("ODT inválido: falta content.xml") from e

    root = ET.fromstring(xml_bytes)
    paragrafos = coletar_paragrafos(root)

    matrizes = [tabela_para_matriz(t) for t in todas_tabelas(root)]
    if not matrizes:
        raise ValueError("Nenhuma tabela encontrada no ODT.")

    disc, turma, _prof = reunir_metadata(paragrafos, xml_bytes, matrizes, path)

    matriz = escolher_matriz_principal(matrizes)
    bloco = encontrar_bloco_tabela_notas(matriz)
    if not bloco:
        raise ValueError(
            "Não encontrei tabela de notas com colunas NOME + AV TEÓRICA + AV PRÁTICA. "
            "Confira se o relatório é o modelo 'RELATÓRIO DE NOTAS POR DISCIPLINA'."
        )

    inicio, fim, idx_n, idx_t, idx_p = bloco
    if idx_n is None or idx_t is None or idx_p is None:
        raise ValueError("Não foi possível localizar colunas de teórica/prática.")

    idx_t, idx_p = refinar_indices_por_linhas_dados(matriz, inicio, idx_n, idx_t, idx_p)
    if idx_t is None or idx_p is None or idx_t == idx_p:
        raise ValueError(
            "Não foi possível obter duas colunas distintas para AV TEÓRICA e AV PRÁTICA. "
            "Cada aluno deve aparecer em duas linhas no CSV (prova + pratica) quando as duas notas existem no relatório."
        )

    if not disc or not turma:
        for row in matriz[:5]:
            texto = " | ".join(row)
            d2, t2, _ = extrair_de_rotulos(re.split(r"\s*\|\s*", texto))
            if not disc and d2:
                disc = d2
            if not turma and t2:
                turma = t2

    if not disc:
        raise ValueError(
            "Não encontrei o nome da disciplina (parágrafo 'Disciplina:', tabela de cabeçalho "
            "ou padrão '... - nota NomeDaDisciplina' no nome do arquivo)."
        )
    if not turma:
        raise ValueError(
            "Não encontrei o nome da turma (parágrafo 'Turma:', tabela de cabeçalho "
            "ou texto antes de '- nota' no nome do arquivo)."
        )

    curso = curso_da_turma(turma)
    registros: list[dict[str, str]] = []

    for r in matriz[inicio:fim]:
        if idx_n >= len(r):
            continue
        nome = limpar_texto(r[idx_n])
        if not nome or len(nome) < 3:
            continue
        if nome.lower() in ("nome", "total", "média", "media"):
            continue

        nt = parse_nota_br(r[idx_t]) if idx_t < len(r) else None
        np = parse_nota_br(r[idx_p]) if idx_p < len(r) else None

        if nt is None and np is None:
            continue

        if nt is not None:
            registros.append(
                {
                    "aluno": nome,
                    "disciplina": disc,
                    "turma": turma,
                    "curso": curso,
                    "nota": f"{nt:.1f}".replace(".", ","),
                    "tipo": "prova",
                }
            )
        if np is not None:
            registros.append(
                {
                    "aluno": nome,
                    "disciplina": disc,
                    "turma": turma,
                    "curso": curso,
                    "nota": f"{np:.1f}".replace(".", ","),
                    "tipo": "pratica",
                }
            )

    if not registros:
        raise ValueError("Nenhuma linha de aluno com nota teórica e/ou prática foi encontrada.")

    nome_saida = path.stem + "_notas_convertido.csv"
    if pasta_saida:
        dest_dir = Path(pasta_saida)
        dest_dir.mkdir(parents=True, exist_ok=True)
        saida = dest_dir / nome_saida
    else:
        saida = path.with_name(nome_saida)

    with open(saida, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(
            f,
            fieldnames=["aluno", "disciplina", "turma", "curso", "nota", "tipo"],
            delimiter=";",
        )
        w.writeheader()
        w.writerows(registros)

    return str(saida)


def converter_pasta_odt(pasta_entrada: str, pasta_saida: str | None = None) -> None:
    pasta = Path(pasta_entrada)
    arquivos = sorted(pasta.glob("*.odt"))
    if not arquivos:
        print("Nenhum arquivo .odt encontrado na pasta.")
        return
    for arq in arquivos:
        try:
            out = converter_relatorio_notas_odt(str(arq), pasta_saida)
            print(f"OK: {arq.name} -> {out}")
        except Exception as e:
            print(f"ERRO em {arq.name}: {e}")


def main() -> None:
    argv = [a for a in sys.argv[1:] if a]
    if len(argv) == 1:
        print(converter_relatorio_notas_odt(argv[0]))
    elif len(argv) == 2:
        primeiro = Path(argv[0])
        if primeiro.is_dir():
            converter_pasta_odt(argv[0], argv[1])
        else:
            print(converter_relatorio_notas_odt(argv[0], argv[1]))
    else:
        print(
            "Uso:\n"
            "  python converter_relatorio_notas_odt.py <arquivo.odt> [pasta_saida]\n"
            "  python converter_relatorio_notas_odt.py <pasta_com_odt> <pasta_saida>\n",
            file=sys.stderr,
        )
        sys.exit(1)


if __name__ == "__main__":
    main()
