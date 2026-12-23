"""Páginas e atalhos do controle remoto do estudo no PhoneBox (v3.0).

Gera celular/phonebox-controle-remoto.json só com o que ESTE recurso adiciona (3 páginas e 17 atalhos "pp-*").
Não lê nem grava nada no PhoneBox (a configuração dele tem seus dados pessoais, por isso não é copiada para cá).
Para aplicar: PhoneBox > Configurações > Avançado: junte "shortcuts" e "pages" deste arquivo aos seus, "Apply JSON", Salvar.
Rodar de novo troca os "pp-*" antigos sem duplicar. Com --icones, depois de aplicar, sobe os ícones ao PhoneBox.
"""

import json
from pathlib import Path

PORTA_APP = 47823
SAIDA = Path(__file__).with_name("phonebox-controle-remoto.json")


def _curl(ordem):
    # conhost --headless: o curl roda sem abrir (e fechar) uma janela de console a cada toque
    return {"cmd": "conhost.exe", "args": f"--headless curl.exe -s -m 2 http://127.0.0.1:{PORTA_APP}/celular/{ordem}"}


# Ícones próprios (traço branco sobre a cor do botão). Sem eles o PhoneBox mostra o ícone do curl.exe.
def _tr(largura=8):
    return f'fill="none" stroke="#fff" stroke-width="{largura}" stroke-linecap="round" stroke-linejoin="round"'


_TR = _tr()
_PREENCHIDO = 'fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"'
_LIVRO = f'<path d="M48 28 C40 22 28 22 18 26 V70 C28 66 40 66 48 72 C56 66 68 66 78 70 V26 C68 22 56 22 48 28 Z M48 28 V72" {_TR}/>'
_BALAO = f'<path d="M34 16h28M42 16v22L22 68c-3 7 1 12 8 12h36c7 0 11-5 8-12L54 38V16" {_TR}/>'
ICONES = {
    "iniciar": f'<path d="M32 18 L78 48 L32 78 Z" {_PREENCHIDO}/>',
    "pausar": f'<rect x="26" y="20" width="14" height="56" rx="3" {_PREENCHIDO}/><rect x="56" y="20" width="14" height="56" rx="3" {_PREENCHIDO}/>',
    "encerrar": f'<rect x="24" y="24" width="48" height="48" rx="8" {_PREENCHIDO}/>',
    "quimica": _BALAO,
    "fisica": f'<circle cx="48" cy="48" r="6" {_PREENCHIDO}/><ellipse cx="48" cy="48" rx="34" ry="13" {_TR}/>'
              f'<ellipse cx="48" cy="48" rx="34" ry="13" transform="rotate(60 48 48)" {_TR}/>'
              f'<ellipse cx="48" cy="48" rx="34" ry="13" transform="rotate(120 48 48)" {_TR}/>',
    "matematica": f'<path d="M26 30h24M38 18v24M58 72h24M26 72l20-20M46 72L26 52" {_TR}/><path d="M58 30h24" {_TR}/>',
    "portugues": _LIVRO,
    "acerto": f'<path d="M20 50 L40 70 L78 26" {_tr(12)}/>',
    "erro": f'<path d="M24 24 L72 72 M72 24 L24 72" {_tr(12)}/>',
    "duvida": f'<path d="M32 36 C32 20 64 20 64 38 C64 50 48 52 48 64" {_tr(10)}/><circle cx="48" cy="80" r="6" {_PREENCHIDO}/>',
    "desfazer": f'<path d="M34 34 H58 C72 34 80 44 80 56 C80 68 72 78 58 78 H34" {_TR}/><path d="M42 18 L24 34 L42 50" {_TR}/>',
    "m-base": _LIVRO,
    "m-conta": f'<path d="M22 32h24M34 20v24M56 32h20M22 70h24M56 62l20 20M76 62L56 82" {_TR}/>',
    "m-distracao": f'<path d="M54 12 L28 54 H46 L40 84 L68 40 H50 Z" {_PREENCHIDO}/>',
    "m-branco": f'<circle cx="48" cy="48" r="28" {_TR} stroke-dasharray="3 14"/>',
    "bloco": f'<path d="M24 18 L66 48 L24 78 Z" {_PREENCHIDO}/><path d="M80 18V78" {_TR}/>',
    "pular": f'<path d="M20 22 L52 48 L20 74 Z" {_PREENCHIDO}/><path d="M50 22 L82 48 L50 74 Z" {_PREENCHIDO}/>',
}


def svg(nome):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96">{ICONES[nome]}</svg>'


def enviar_icones(base="http://127.0.0.1:8765"):
    """Sobe os ícones para o PhoneBox (a mesma rota que a tela de configurações dele usa). Os atalhos precisam existir."""
    import urllib.request
    versao = json.load(urllib.request.urlopen(f"{base}/api/config", timeout=5))["version"]
    for id_, *_ in ATALHOS:
        req = urllib.request.Request(f"{base}/api/settings/shortcut-icon?id={id_}", data=svg(id_[3:]).encode(),
                                     headers={"Content-Type": "image/svg+xml", "X-Config-Version": str(versao)})
        versao = json.load(urllib.request.urlopen(req, timeout=5)).get("version", versao)
    print(f"{len(ATALHOS)} ícones enviados")


# id, rótulo, ícone, cor, ordem
ATALHOS = [
    ("pp-iniciar", "Iniciar", "▶️", "#16a34a", "iniciar"),
    ("pp-pausar", "Pausar", "⏸️", "#f59e0b", "pausar"),
    ("pp-encerrar", "Encerrar", "⏹️", "#64748b", "encerrar"),
    ("pp-quimica", "Química", "🧪", "#0ea5e9", "materia/Qu%C3%ADmica"),
    ("pp-fisica", "Física", "⚛️", "#6366f1", "materia/F%C3%ADsica"),
    ("pp-matematica", "Matemática", "📐", "#8b5cf6", "materia/Matem%C3%A1tica"),
    ("pp-portugues", "Português", "📖", "#ec4899", "materia/Portugu%C3%AAs"),
    ("pp-acerto", "Acertei", "✅", "#16a34a", "acerto"),
    ("pp-erro", "Errei", "❌", "#dc2626", "erro"),
    ("pp-duvida", "Dúvida", "❓", "#0ea5e9", "duvida"),
    ("pp-desfazer", "Desfazer", "↩️", "#64748b", "desfazer"),
    ("pp-m-base", "Não sabia", "📚", "#475569", "motivo/base"),
    ("pp-m-conta", "Conta", "🧮", "#475569", "motivo/conta"),
    ("pp-m-distracao", "Distração", "💭", "#475569", "motivo/distracao"),
    ("pp-m-branco", "Branco", "🫥", "#475569", "motivo/branco"),
    ("pp-bloco", "Começar bloco", "🚀", "#16a34a", "bloco"),
    ("pp-pular", "Pular", "⏭️", "#64748b", "pular"),
]


def _botao(id_, x, y, w, h):
    return {"id": f"{id_}-w", "type": "button", "x": x, "y": y, "w": w, "h": h, "options": {"id": id_, "showLabel": True}}


def _valor(id_, chave, x, y, w, h, titulo, vazio="App fechado", estilo="big"):
    return {"id": id_, "type": "push", "x": x, "y": y, "w": w, "h": h,
            "options": {"key": chave, "title": titulo, "initialValue": vazio, "style": estilo, "unit": "", "min": 0, "max": 100}}


# Tela do celular na horizontal: 12 colunas x 6 linhas. Todo botão tem altura 2 (com 1 o rótulo é cortado).
PAGINAS = [
    {"id": "pp-estudo", "title": "Cronômetro", "icon": "⏱️", "enabled": True, "widgets": [
        _valor("pp-v-boss", "boss", 0, 0, 12, 2, "Cronômetro"),
        _botao("pp-iniciar", 0, 2, 4, 2), _botao("pp-pausar", 4, 2, 4, 2), _botao("pp-encerrar", 8, 2, 4, 2),
        _botao("pp-quimica", 0, 4, 3, 2), _botao("pp-fisica", 3, 4, 3, 2),
        _botao("pp-matematica", 6, 4, 3, 2), _botao("pp-portugues", 9, 4, 3, 2)]},
    {"id": "pp-questoes", "title": "Questões", "icon": "🎯", "enabled": True, "widgets": [
        _valor("pp-v-qlive", "qlive", 0, 0, 4, 2, "Questões"),
        _botao("pp-acerto", 4, 0, 4, 2), _botao("pp-erro", 8, 0, 4, 2),
        _botao("pp-duvida", 0, 2, 6, 2), _botao("pp-desfazer", 6, 2, 6, 2),
        _botao("pp-m-base", 0, 4, 3, 2), _botao("pp-m-conta", 3, 4, 3, 2),
        _botao("pp-m-distracao", 6, 4, 3, 2), _botao("pp-m-branco", 9, 4, 3, 2)]},
    {"id": "pp-plano", "title": "Plano", "icon": "🗓️", "enabled": True, "widgets": [
        _valor("pp-v-bloco", "bloco", 0, 0, 7, 2, "Próximo bloco"),
        _botao("pp-bloco", 0, 2, 7, 2), _botao("pp-pular", 0, 4, 7, 2),
        _valor("pp-v-cron", "cronograma", 7, 0, 5, 6, "Hoje", "", "list")]},
]


def montar(config):
    ids = {a[0] for a in ATALHOS}
    atalhos = [s for s in (config.get("shortcuts") or []) if s.get("id") not in ids]
    atalhos += [{"id": i, "label": r, "icon": ic, "color": cor, "toggle": False, "subPageHold": False, **_curl(o)}
                for i, r, ic, cor, o in ATALHOS]
    paginas = [p for p in (config.get("pages") or []) if not str(p.get("id", "")).startswith("pp-")] + PAGINAS
    return {**config, "shortcuts": atalhos, "pages": paginas}


if __name__ == "__main__":
    novo = montar({"shortcuts": [], "pages": []})
    SAIDA.write_text(json.dumps(novo, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Gravado: {SAIDA} ({len(novo['pages'])} páginas, {len(novo['shortcuts'])} atalhos)")
    import sys
    if "--icones" in sys.argv:
        enviar_icones()
