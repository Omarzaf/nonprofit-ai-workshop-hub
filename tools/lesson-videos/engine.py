"""Fernway lesson-video renderer.

One visual system for every lesson: the stop's trail blaze in the header, a thin progress line,
a serif headline per scene and one simple visual. Elements enter on the word the narrator says them,
using a single easing curve and a few durations. The bottom of the frame is kept clear for captions.
"""
import math, re, subprocess, sys, json
import cairocffi as cairo

W, H, FPS = 1280, 720, 24
X0, X1 = 96, W - 96          # content edges
Y0, Y1 = 132, 584            # content band; below Y1 stays clear for captions


def hx(s):
    s = s.lstrip('#'); return tuple(int(s[i:i + 2], 16) / 255 for i in (0, 2, 4))

C = {k: hx(v) for k, v in dict(
    bg='f1f4ef', surface='fbfcfa', sunk='e7ece5', ink='142019', ink2='364740', muted='5a6a61',
    forest='1d6a46', forest2='2f8a5f', moss='e0ede4', trail='a8cfba', blaze='e8a53b', blazeink='3a2604',
    blazesoft='f8ecd6', red='b93a2f', redsoft='f9e5e2', blue='3866b8', bluesoft='e3ebf7', purple='6447b3',
    teal='1d6d76', slate='52615a', white='ffffff', mint='9fd9bd').items()}
LINE = (*C['ink'], .11)
LINE2 = (*C['ink'], .2)
SERIF, SANS, SANS_M, SANS_S = 'FW Serif', 'FW Sans', 'FW Sans Medium', 'FW Sans Semi'

# ---------- timing ----------
def ease(p):        # ease-out cubic, the one curve used for entrances
    p = max(0.0, min(1.0, p)); return 1 - (1 - p) ** 3

def ease_io(p):     # for things that travel between two places
    p = max(0.0, min(1.0, p)); return 4 * p ** 3 if p < .5 else 1 - (-2 * p + 2) ** 3 / 2

def prog(t, t0, dur=0.55):
    return ease((t - t0) / dur) if t0 is not None else 1.0


# ---------- captions → word timing ----------
def tsec(s):
    h, m, x = s.split(':'); return int(h) * 3600 + int(m) * 60 + float(x)

def load_cues(vtt):
    txt = open(vtt, encoding='utf-8').read()
    out = []
    for a, b, body in re.findall(r'(\d\d:\d\d:\d\d\.\d+) --> (\d\d:\d\d:\d\d\.\d+)[^\n]*\n(.*?)(?:\n\s*\n|\Z)', txt, re.S):
        out.append((tsec(a), tsec(b), ' '.join(re.sub(r'<[^>]+>', '', body).split())))
    return out

class Script:
    """Finds the moment a phrase is spoken, by its position inside its caption cue."""
    def __init__(self, cues):
        self.cues = cues
        self.flat, self.map = '', []
        for i, (a, b, t) in enumerate(cues):
            start = len(self.flat)
            self.flat += t.lower() + ' '
            self.map.append((start, start + len(t), a, b))
        self.cursor = 0

    def at(self, phrase, after=None):
        p = ' '.join(phrase.lower().split())
        i = self.flat.find(p, self.cursor if after is None else after)
        if i < 0:
            i = self.flat.find(p)
        if i < 0:
            raise ValueError('phrase not in script: ' + phrase)
        self.cursor = i
        for s, e, a, b in self.map:
            if s <= i <= e:
                return a + (b - a) * (i - s) / max(1, e - s)
        return self.map[-1][3]


# ---------- drawing helpers ----------
def font(ctx, face, size):
    ctx.select_font_face(face); ctx.set_font_size(size)

def rgba(ctx, c, a=1.0):
    if len(c) == 4:
        ctx.set_source_rgba(c[0], c[1], c[2], c[3] * a)
    else:
        ctx.set_source_rgba(c[0], c[1], c[2], a)

def rrect(ctx, x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    ctx.new_path()
    ctx.arc(x + w - r, y + r, r, -math.pi / 2, 0); ctx.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    ctx.arc(x + r, y + h - r, r, math.pi / 2, math.pi); ctx.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
    ctx.close_path()

def wrap(ctx, text, maxw):
    words, lines, cur = text.split(' '), [], ''
    for w in words:
        trial = (cur + ' ' + w).strip()
        if cur and ctx.text_extents(trial)[4] > maxw:
            lines.append(cur); cur = w
        else:
            cur = trial
    if cur: lines.append(cur)
    return lines

def text(ctx, s, x, y, face, size, color, maxw=None, lh=1.3, a=1.0, align='left'):
    """Draws wrapped text with its first baseline at y + size. Returns the block height."""
    font(ctx, face, size)
    lines = wrap(ctx, s, maxw) if maxw else [s]
    rgba(ctx, color, a)
    for i, ln in enumerate(lines):
        w = ctx.text_extents(ln)[4]
        dx = 0 if align == 'left' else (-w / 2 if align == 'center' else -w)
        ctx.move_to(x + dx, y + size + i * size * lh); ctx.show_text(ln)
    ctx.new_path()
    return size + (len(lines) - 1) * size * lh

def measure(ctx, s, face, size, maxw=None, lh=1.3):
    font(ctx, face, size)
    lines = wrap(ctx, s, maxw) if maxw else [s]
    return size + (len(lines) - 1) * size * lh, max(ctx.text_extents(l)[4] for l in lines)

def appear(ctx, p, draw, dy=16):
    """Fade and rise in. p is eased progress 0..1."""
    if p <= 0: return
    ctx.save(); ctx.translate(0, (1 - p) * dy)
    if p < 1:
        ctx.push_group(); draw(); ctx.pop_group_to_source(); ctx.paint_with_alpha(p)
    else:
        draw()
    ctx.restore()

def blaze(ctx, x, y, n, w=22, h=28):
    rrect(ctx, x, y, w, h, 3); rgba(ctx, C['blaze']); ctx.fill()
    rgba(ctx, (0, 0, 0), .12); ctx.rectangle(x, y + h - 2, w, 2); ctx.fill()
    text(ctx, str(n), x + w / 2, y + h / 2 - 9, SANS_S, 15, C['blazeink'], align='center')

def check_mark(ctx, cx, cy, s, p, color, width=3.0):
    """A tick drawn as a stroke, p = how much of it is drawn."""
    pts = [(-0.42, 0.02), (-0.12, 0.32), (0.44, -0.3)]
    seg1 = math.dist(pts[0], pts[1]); seg2 = math.dist(pts[1], pts[2]); L = (seg1 + seg2) * p
    ctx.move_to(cx + pts[0][0] * s, cy + pts[0][1] * s)
    if L <= seg1:
        k = L / seg1; ctx.line_to(cx + (pts[0][0] + (pts[1][0] - pts[0][0]) * k) * s, cy + (pts[0][1] + (pts[1][1] - pts[0][1]) * k) * s)
    else:
        ctx.line_to(cx + pts[1][0] * s, cy + pts[1][1] * s)
        k = (L - seg1) / seg2; ctx.line_to(cx + (pts[1][0] + (pts[2][0] - pts[1][0]) * k) * s, cy + (pts[1][1] + (pts[2][1] - pts[1][1]) * k) * s)
    rgba(ctx, color); ctx.set_line_width(width); ctx.set_line_cap(cairo.LINE_CAP_ROUND); ctx.set_line_join(cairo.LINE_JOIN_ROUND); ctx.stroke()

def file_icon(ctx, x, y, color, label, s=1.0):
    w, h = 34 * s, 42 * s
    rrect(ctx, x, y, w, h, 4 * s); rgba(ctx, color); ctx.fill()
    ctx.move_to(x + w - 11 * s, y); ctx.line_to(x + w, y + 11 * s); ctx.line_to(x + w, y); ctx.close_path(); rgba(ctx, C['surface']); ctx.fill()
    ctx.move_to(x + w - 11 * s, y); ctx.line_to(x + w, y + 11 * s); ctx.line_to(x + w - 11 * s, y + 11 * s); ctx.close_path(); rgba(ctx, (1, 1, 1), .45); ctx.fill()
    if label:
        ink = C['blazeink'] if color == C['blaze'] else C['white']
        text(ctx, label, x + w / 2, y + h - 17 * s, SANS_S, 9.5 * s, ink, align='center')

def card(ctx, x, y, w, h, r=12, fill='surface', border=True, shadow=True):
    if shadow:
        for i, a in ((6, .035), (3, .04)):
            rrect(ctx, x, y + i, w, h, r); rgba(ctx, C['ink'], a); ctx.fill()
    rrect(ctx, x, y, w, h, r); rgba(ctx, C[fill] if isinstance(fill, str) else fill); ctx.fill()
    if border:
        rrect(ctx, x + .5, y + .5, w - 1, h - 1, r); rgba(ctx, LINE); ctx.set_line_width(1); ctx.stroke()


# ---------- characters ----------
def avatar(ctx, who, cx, cy, r=28, t=0.0):
    if who == 'Pip':   # the AI intern: a small rounded robot with a leaf antenna
        bob = math.sin(t * 5) * 1.2
        ctx.save(); ctx.translate(0, bob)
        rgba(ctx, C['forest']); ctx.set_line_width(2.5)
        ctx.move_to(cx, cy - r * .78); ctx.line_to(cx, cy - r * 1.0); ctx.stroke()
        ctx.save(); ctx.translate(cx + 1, cy - r * 1.05); ctx.rotate(-.6); ctx.scale(1, .55); ctx.new_sub_path(); ctx.arc(0, 0, 7, 0, 2 * math.pi); ctx.restore(); rgba(ctx, C['forest2']); ctx.fill()
        rrect(ctx, cx - r * .82, cy - r * .8, r * 1.64, r * 1.6, r * .5); rgba(ctx, C['mint']); ctx.fill()
        rrect(ctx, cx - r * .82, cy - r * .8, r * 1.64, r * 1.6, r * .5); rgba(ctx, C['forest']); ctx.set_line_width(2.5); ctx.stroke()
        blink = 0.15 if (t % 3.2) < 0.12 else 1.0
        for ex in (-.3, .3):
            ctx.save(); ctx.translate(cx + ex * r, cy - r * .05); ctx.scale(1, blink); ctx.new_sub_path(); ctx.arc(0, 0, r * .12, 0, 2 * math.pi); ctx.restore(); rgba(ctx, C['ink']); ctx.fill()
        ctx.new_sub_path(); ctx.arc(cx, cy + r * .28, r * .18, .15 * math.pi, .85 * math.pi); rgba(ctx, C['ink']); ctx.set_line_width(2); ctx.stroke()
        ctx.restore(); return
    color = {'Marisol': C['forest'], 'Walt': C['blue']}.get(who, C['slate'])
    ctx.new_sub_path(); ctx.arc(cx, cy, r, 0, 2 * math.pi); rgba(ctx, color); ctx.fill()
    text(ctx, who[0], cx, cy - r * .62, SERIF, r * 1.05, C['white'], align='center')

ROLES = {'Marisol': 'Executive director', 'Walt': 'Board treasurer', 'Pip': 'AI intern'}

def speaker(ctx, who, line, t, t0, t1):
    """A speech card in the upper right while a character speaks."""
    p_in = prog(t, t0, .45); p_out = 1 - prog(t, t1, .35)
    p = min(p_in, p_out)
    if p <= 0: return
    font(ctx, SANS, 22)
    bw = 440; lines = wrap(ctx, line, bw - 112)
    bh = max(96, 58 + len(lines) * 29)
    x, y = W - 64 - bw, 92
    def draw():
        card(ctx, x, y, bw, bh, 16)
        avatar(ctx, who, x + 52, y + 50, 26, t)
        text(ctx, who, x + 96, y + 16, SANS_S, 17, C['ink'])
        font(ctx, SANS_S, 17); nw = ctx.text_extents(who)[4]
        text(ctx, ROLES.get(who, ''), x + 104 + nw, y + 16, SANS, 17, C['muted'])
        for i, ln in enumerate(lines):
            text(ctx, ln, x + 96, y + 44 + i * 29, SANS, 22, C['ink2'])
    appear(ctx, p, draw, dy=10)


def fern_avatar(ctx, cx, cy, r):
    ctx.new_sub_path(); ctx.arc(cx, cy, r, 0, 2 * math.pi); rgba(ctx, C['forest']); ctx.fill()
    rgba(ctx, C['white']); ctx.set_line_width(max(1.6, r * .08)); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.move_to(cx, cy + r * .58); ctx.line_to(cx, cy - r * .62); ctx.stroke()
    for k, yy in enumerate((-.38, -.08, .22)):
        w = r * (.26 + .1 * k)
        for sg in (-1, 1):
            ctx.move_to(cx, cy + yy * r); ctx.curve_to(cx + sg * w * .45, cy + yy * r - r * .14, cx + sg * w * .9, cy + yy * r - r * .12, cx + sg * w * 1.12, cy + yy * r - r * .02); ctx.stroke()
    ctx.new_path()

NARR_FS, NARR_LH, NARR_PAD, NARR_AV, NARR_BOTTOM, NARR_MAXW = 25, 34, 20, 24, 694, 760
def narr_blocks(ncues):
    """Narrator lines that follow each other closely share one card, whose text changes line by line."""
    blocks = []
    for a, b, lines in ncues:
        if blocks and a - blocks[-1][1] < .9: blocks[-1][1] = b; blocks[-1][2].append([a, b, lines])
        else: blocks.append([a, b, [[a, b, lines]]])
    return blocks

def narrator(ctx, t, blocks):
    """The narrator's speech card, along the bottom, below the content band."""
    for bs, be, cs in blocks:
        if not (bs - .2 <= t <= be + .55): continue
        p = min(prog(t, bs - .2, .35), 1 - prog(t, be + .2, .3))
        if p <= 0: return
        i = max([k for k, c in enumerate(cs) if c[0] - .08 <= t] or [0])
        def lines_of(c):
            if len(c) < 4: font(ctx, SANS, NARR_FS); c.append(wrap(ctx, c[2], NARR_MAXW))
            return c[3]
        def size(c):
            ls = lines_of(c); font(ctx, SANS, NARR_FS); tw = max(ctx.text_extents(l)[4] for l in ls)
            return tw + NARR_PAD * 2 + NARR_AV * 2 + 18, NARR_PAD * 2 + len(ls) * NARR_LH
        w1, h1 = size(cs[i])
        if i > 0:
            w0, h0 = size(cs[i - 1]); k = ease(prog(t, cs[i][0] - .08, .28))
            w, h = w0 + (w1 - w0) * k, h0 + (h1 - h0) * k
        else: w, h = w1, h1
        tp = ease(prog(t, cs[i][0] - .08, .22)) if i > 0 else 1.0
        def draw():
            x, y = (W - w) / 2, NARR_BOTTOM - h
            card(ctx, x, y, w, h, 16)
            fern_avatar(ctx, x + NARR_PAD + NARR_AV, y + h / 2, NARR_AV)
            ctx.push_group()
            for j, ln in enumerate(lines_of(cs[i])):
                text(ctx, ln, x + NARR_PAD + NARR_AV * 2 + 18, y + NARR_PAD + j * NARR_LH + (1 - tp) * 6, SANS, NARR_FS, C['ink2'])
            ctx.pop_group_to_source(); ctx.paint_with_alpha(tp)
        appear(ctx, p, draw, dy=10)
        return


# ---------- scene layouts ----------
def headline(ctx, s, t, sc, y=Y0, size=50, maxw=880):
    p = prog(t, sc['t0'] + .05)
    h = [0]
    def d(): h[0] = text(ctx, s, X0, y, SERIF, size, C['ink'], maxw=maxw, lh=1.12)
    appear(ctx, p, d)
    if p <= 0: h[0] = measure(ctx, s, SERIF, size, maxw, 1.12)[0]
    return h[0]

def scene_title(ctx, t, sc):
    p = prog(t, sc.get('at', sc['t0'] + .1), .7)
    def d():
        hh = text(ctx, sc['title'], X0, 238, SERIF, 72, C['ink'], maxw=900, lh=1.06)
        if sc.get('sub'):
            text(ctx, sc['sub'], X0, 238 + hh + 40, SANS, 28, C['muted'], maxw=820, lh=1.35)
    appear(ctx, p, d, dy=20)

def scene_quote(ctx, t, sc):
    p = prog(t, sc.get('at', sc['t0'] + .1), .7)
    def d():
        rgba(ctx, C['blaze']); ctx.rectangle(X0, 214, 5, 150); ctx.fill()
        hh = text(ctx, sc['text'], X0 + 40, 206, SERIF, sc.get('size', 54), C['ink'], maxw=940, lh=1.14)
        if sc.get('by'):
            text(ctx, sc['by'], X0 + 40, 206 + hh + 28, SANS_M, 24, C['muted'])
    appear(ctx, p, d, dy=20)

def scene_bullets(ctx, t, sc):
    hh = headline(ctx, sc['title'], t, sc)
    y = Y0 + hh + 48
    items = sc['items']; numbered = sc.get('numbered')
    shown = [it for it in items if t >= it['t']]
    latest = shown[-1] if shown else None
    for i, it in enumerate(items):
        p = prog(t, it['t'])
        size = sc.get('size', 32)
        def d(it=it, i=i, y=y):
            focus = (it is latest) or not sc.get('focus', True)
            col = C['ink'] if focus else C['muted']
            if numbered:
                rrect(ctx, X0, y + 2, 34, 34, 8); rgba(ctx, C['forest'] if focus else C['sunk']); ctx.fill()
                text(ctx, str(i + 1), X0 + 17, y + 6, SANS_S, 18, C['white'] if focus else C['muted'], align='center')
            else:
                ctx.new_sub_path(); ctx.arc(X0 + 9, y + size * .62 + 2, 6, 0, 2 * math.pi)
                rgba(ctx, C['red'] if sc.get('warn') else (C['forest'] if focus else C['trail'])); ctx.fill()
            text(ctx, it['text'], X0 + 56, y, SANS if not focus else SANS_M, size, col, maxw=sc.get('maxw', 900), lh=1.25)
        appear(ctx, p, d, dy=12)
        hgt = measure(ctx, it['text'], SANS_M, size, sc.get('maxw', 900), 1.25)[0]
        y += hgt + sc.get('gap', 28)

def scene_cards(ctx, t, sc):
    hh = headline(ctx, sc['title'], t, sc)
    cols = sc.get('cols', 3); gap = 20
    cw = (X1 - X0 - gap * (cols - 1)) / cols; ch = sc.get('h', 104)
    y0 = Y0 + hh + 44
    for i, it in enumerate(sc['items']):
        r, c = divmod(i, cols)
        x, y = X0 + c * (cw + gap), y0 + r * (ch + gap)
        p = prog(t, it['t'])
        def d(it=it, x=x, y=y):
            hl = it.get('hl') and t >= it['hl']
            card(ctx, x, y, cw, ch, 12, fill=('moss' if hl else 'surface'))
            if it.get('icon'):
                file_icon(ctx, x + 20, y + (ch - 42) / 2, it['icon'][0], it['icon'][1])
                tx = x + 74
            else:
                tx = x + 22
            th = measure(ctx, it['title'], SANS_S, 22, cw - (tx - x) - 18, 1.2)[0]
            sh = measure(ctx, it['sub'], SANS, 17, cw - (tx - x) - 18, 1.25)[0] if it.get('sub') else 0
            ty = y + (ch - th - (sh + 6 if sh else 0)) / 2 - 2
            text(ctx, it['title'], tx, ty, SANS_S, 22, C['ink'], maxw=cw - (tx - x) - 18, lh=1.2)
            if it.get('sub'):
                text(ctx, it['sub'], tx, ty + th + 6, SANS, 17, C['muted'], maxw=cw - (tx - x) - 18, lh=1.25)
        appear(ctx, p, d, dy=18)

def scene_columns(ctx, t, sc):
    hh = headline(ctx, sc['title'], t, sc)
    n = len(sc['cols']); gap = 24
    cw = (X1 - X0 - gap * (n - 1)) / n
    y0 = Y0 + hh + 40; ch = Y1 - y0
    for i, col in enumerate(sc['cols']):
        x = X0 + i * (cw + gap)
        p = prog(t, col['t'])
        def d(col=col, x=x, i=i):
            active = col.get('hl') is not None and t >= col['hl']
            rrect(ctx, x + 1, y0 + 1, cw - 2, ch - 2, 16)
            rgba(ctx, C['moss'] if active else C['surface']); ctx.fill_preserve()
            rgba(ctx, C['forest'] if active else LINE2); ctx.set_dash([7, 6] if not active else []); ctx.set_line_width(2); ctx.stroke(); ctx.set_dash([])
            if col.get('icon'):
                col['icon'](ctx, x + cw / 2, y0 + 46)
            text(ctx, col['name'], x + cw / 2, y0 + 82, SANS_S, 24, C['ink'], align='center')
            text(ctx, col['sub'], x + cw / 2, y0 + 116, SANS, 18, C['muted'], align='center', maxw=cw - 32)
        appear(ctx, p, d, dy=14)
    # chips drop into their column
    counts = [0] * n
    for chip in sc.get('chips', []):
        ci = chip['col']; k = counts[ci]; counts[ci] += 1
        x = X0 + ci * (cw + gap) + 16; y = y0 + 160 + k * 62
        p = prog(t, chip['t'], .6)
        if p <= 0: continue
        def d(chip=chip, x=x, y=y):
            card(ctx, x, y, cw - 32, 50, 10, shadow=False)
            text(ctx, chip['text'], x + 16, y + 13, SANS_M, 18, C['ink'], maxw=cw - 64)
        appear(ctx, p, d, dy=-26)

def scene_stat(ctx, t, sc):
    hh = headline(ctx, sc['title'], t, sc) if sc.get('title') else 0
    n = len(sc['stats']); gap = 32
    cw = (X1 - X0 - gap * (n - 1)) / n
    y = Y0 + hh + (70 if hh else 120)
    for i, st in enumerate(sc['stats']):
        x = X0 + i * (cw + gap)
        p = prog(t, st['t'], .6)
        k = ease((t - st['t']) / 1.1) if t >= st['t'] else 0
        def d(st=st, x=x, k=k):
            v = st['value']; shown = st.get('fmt', '{:,.0f}').format(v * k) if isinstance(v, (int, float)) else v
            color = C[st.get('color', 'forest')]
            text(ctx, st.get('prefix', '') + shown + st.get('suffix', ''), x, y, SERIF, st.get('size', 108), color)
            if st.get('strike') and t >= st['strike']:
                q = ease((t - st['strike']) / .5)
                font(ctx, SERIF, st.get('size', 108)); wv = ctx.text_extents(st.get('prefix', '') + shown + st.get('suffix', ''))[4]
                rgba(ctx, C['red']); ctx.set_line_width(6); ctx.move_to(x - 6, y + st.get('size', 108) * .62); ctx.line_to(x - 6 + (wv + 12) * q, y + st.get('size', 108) * .62); ctx.stroke()
            text(ctx, st['label'], x, y + st.get('size', 108) + 30, SANS_M, 26, C['ink2'], maxw=cw - 10)
        appear(ctx, p, d)

def scene_prompt(ctx, t, sc):
    hh = headline(ctx, sc['title'], t, sc)
    y = Y0 + hh + 40; x = X0; w = X1 - X0 - (0 if not sc.get('side') else 360)
    body = sc['prompt']; size = 25
    font(ctx, SANS, size); lines = wrap(ctx, body, w - 64)
    h = 76 + len(lines) * size * 1.42
    p = prog(t, sc['tp'])
    total = len(body); typed = int(total * max(0, min(1, (t - sc['tp'] - .3) / sc.get('typing', 2.4))))
    def d():
        card(ctx, x, y, w, h, 16)
        text(ctx, sc.get('label', 'Prompt'), x + 32, y + 22, SANS_M, 18, C['muted'])
        font(ctx, SANS, size); shown = 0
        for i, ln in enumerate(lines):
            if shown >= typed: break
            part = ln[:max(0, typed - shown)]; shown += len(ln) + 1
            bx = x + 32; by = y + 58 + i * size * 1.42 + size
            for seg in re.split(r'(\[[^\]]*\]?)', part):
                if not seg: continue
                if seg.startswith('['):
                    sw = ctx.text_extents(seg)[4]
                    rrect(ctx, bx - 3, by - size + 2, sw + 6, size + 8, 4); rgba(ctx, C['blazesoft']); ctx.fill()
                    rgba(ctx, C['blaze']); ctx.rectangle(bx - 3, by + 8, sw + 6, 2); ctx.fill()
                    rgba(ctx, (.51, .33, .04))
                else:
                    rgba(ctx, C['ink'])
                ctx.move_to(bx, by); ctx.show_text(seg); bx += ctx.text_extents(seg)[4]
            last_bx, last_by = bx, by
        if 0 < typed < total and int(t * 2) % 2 == 0:
            rgba(ctx, C['forest']); ctx.rectangle(last_bx + 2, last_by - size + 3, 2.5, size + 2); ctx.fill()
    appear(ctx, p, d)
    if sc.get('side'):
        side_list(ctx, t, sc['side'], X1 - 320, y)

def side_list(ctx, t, items, x, y):
    for it in items:
        p = prog(t, it['t'])
        def d(it=it, y=y):
            if it.get('warn'):
                ctx.new_sub_path(); ctx.arc(x + 14, y + 14, 14, 0, 2 * math.pi); rgba(ctx, C['redsoft']); ctx.fill()
                text(ctx, '!', x + 14, y + 2, SANS_S, 19, C['red'], align='center')
            else:
                ctx.new_sub_path(); ctx.arc(x + 14, y + 14, 14, 0, 2 * math.pi); rgba(ctx, C['moss']); ctx.fill()
                check_mark(ctx, x + 14, y + 14, 16, ease((t - it['t'] - .15) / .4), C['forest'], 2.6)
            text(ctx, it['text'], x + 42, y + 1, SANS_M, 20, C['ink'], maxw=280, lh=1.25)
        appear(ctx, p, d, dy=10)
        y += measure(ctx, it['text'], SANS_M, 20, 280, 1.25)[0] + 22

def scene_checks(ctx, t, sc):
    hh = headline(ctx, sc['title'], t, sc)
    y = Y0 + hh + 52
    for it in sc['items']:
        p = prog(t, it['t'])
        def d(it=it, y=y):
            k = ease((t - it['t'] - .1) / .45)
            ctx.new_sub_path(); ctx.arc(X0 + 20, y + 20, 20, 0, 2 * math.pi); rgba(ctx, C['forest']); ctx.set_line_width(2.5); ctx.stroke_preserve()
            rgba(ctx, C['forest'], k); ctx.fill()
            check_mark(ctx, X0 + 20, y + 20, 22, ease((t - it['t'] - .3) / .4), C['white'], 3)
            text(ctx, it['text'], X0 + 64, y + 2, SANS_M, 30, C['ink'], maxw=920, lh=1.22)
        appear(ctx, p, d, dy=12)
        y += measure(ctx, it['text'], SANS_M, 30, 920, 1.22)[0] + 30

def scene_compare(ctx, t, sc):
    hh = headline(ctx, sc['title'], t, sc)
    gap = 28; cw = (X1 - X0 - gap) / 2; y = Y0 + hh + 40
    def pane_h(pane): return 80 + sum(measure(ctx, l['text'], SANS, 24, cw - 56, 1.3)[0] + 18 for l in pane.get('lines', [])) + 18
    ch = max(180, max(pane_h(pn) for pn in sc['panes']))
    for i, pane in enumerate(sc['panes']):
        x = X0 + i * (cw + gap)
        p = prog(t, pane['t'])
        def d(pane=pane, x=x):
            good = pane.get('good') is not None and t >= pane['good']
            bad = pane.get('bad') is not None and t >= pane['bad']
            card(ctx, x, y, cw, ch, 16, fill=('moss' if good else ('redsoft' if bad else 'surface')))
            if pane.get('draw'):
                pane['draw'](ctx, x, y, cw, ch, t)
            text(ctx, pane['name'], x + 28, y + 28, SANS_S, 26, C['ink'])
            yy = y + 74
            for ln in pane.get('lines', []):
                q = prog(t, ln['t'])
                def dd(ln=ln, yy=yy):
                    text(ctx, ln['text'], x + 28, yy, SANS, 24, C['ink2'], maxw=cw - 56, lh=1.3)
                appear(ctx, q, dd, dy=8)
                yy += measure(ctx, ln['text'], SANS, 24, cw - 56, 1.3)[0] + 18
            if good or bad:
                k = ease((t - (pane['good'] if good else pane['bad'])) / .45)
                cx, cy = x + cw - 40, y + 40
                ctx.new_sub_path(); ctx.arc(cx, cy, 18 * (0.6 + .4 * k), 0, 2 * math.pi); rgba(ctx, C['forest'] if good else C['red'], k); ctx.fill()
                if good: check_mark(ctx, cx, cy, 18, k, C['white'], 3)
                else:
                    rgba(ctx, C['white'], k); ctx.set_line_width(3); ctx.move_to(cx - 6, cy - 6); ctx.line_to(cx + 6, cy + 6); ctx.move_to(cx + 6, cy - 6); ctx.line_to(cx - 6, cy + 6); ctx.stroke()
        appear(ctx, p, d)

def scene_table(ctx, t, sc):
    hh = headline(ctx, sc['title'], t, sc)
    y = Y0 + hh + 40; cols = sc['cols']; widths = sc['widths']
    p = prog(t, sc['t_head'])
    def head():
        x = X0
        for c, w in zip(cols, widths):
            text(ctx, c, x, y, SANS_M, 18, C['muted']); x += w
        rgba(ctx, LINE2); ctx.rectangle(X0, y + 34, sum(widths), 1); ctx.fill()
    appear(ctx, p, head, dy=6)
    yy = y + 48
    for row in sc['rows']:
        q = prog(t, row['t'])
        def d(row=row, yy=yy):
            x = X0
            for i, (v, w) in enumerate(zip(row['cells'], widths)):
                col = C['ink'] if i == 0 else C['ink2']
                if v.startswith('!'):
                    v = v[1:]; font(ctx, SANS_M, 16); vw = ctx.text_extents(v)[4]
                    rrect(ctx, x - 2, yy + 1, vw + 20, 30, 6); rgba(ctx, C['blazesoft']); ctx.fill()
                    text(ctx, v, x + 8, yy + 6, SANS_M, 16, (.51, .33, .04))
                else:
                    text(ctx, v, x, yy + 4, SANS_M if i == 0 else SANS, 20, col)
                x += w
            rgba(ctx, LINE); ctx.rectangle(X0, yy + 46, sum(widths), 1); ctx.fill()
        appear(ctx, q, d, dy=10)
        yy += 56

def scene_venn(ctx, t, sc):
    hh = headline(ctx, sc['title'], t, sc, maxw=560, size=46)
    # left: the legs, as they are named
    y = Y0 + hh + 44
    for leg in sc.get('legs', []):
        p = prog(t, leg['t'])
        def d(leg=leg, y=y):
            ctx.new_sub_path(); ctx.arc(X0 + 12, y + 14, 10, 0, 2 * math.pi); rgba(ctx, leg['color']); ctx.fill()
            text(ctx, leg['name'], X0 + 36, y, SANS_S, 26, C['ink'])
            text(ctx, leg['sub'], X0 + 36, y + 36, SANS, 20, C['muted'], maxw=480)
        appear(ctx, p, d, dy=10)
        y += 96
    # right: the circles slide together when each leg is named
    cx, cy, R = 900, 372, 108
    homes = [(cx, cy - 62), (cx - 70, cy + 52), (cx + 70, cy + 52)]
    aways = [(cx, cy - 150), (cx - 190, cy + 120), (cx + 190, cy + 120)]
    for i, leg in enumerate(sc.get('legs', [])):
        k = ease_io((t - leg['t']) / 1.0) if t >= leg['t'] else 0
        on_a = .18 + .66 * k
        hx_, hy = homes[i]; ax, ay = aways[i]
        x = ax + (hx_ - ax) * k; y_ = ay + (hy - ay) * k; r = R * (.75 + .25 * k)
        guarded = i == 2 and sc.get('gate') and t >= sc['gate']
        ctx.new_sub_path(); ctx.arc(x, y_, r, 0, 2 * math.pi); rgba(ctx, leg['color'], on_a * (.45 if guarded else 1)); ctx.fill()
        if guarded:
            ctx.new_sub_path(); ctx.arc(x, y_, r, 0, 2 * math.pi); rgba(ctx, C['forest2']); ctx.set_dash([10, 8]); ctx.set_line_width(4); ctx.stroke(); ctx.set_dash([])
        if k > .5:
            txt_col = C['blazeink'] if leg['color'] == C['blaze'] else C['white']
            lx = x + (0 if i == 0 else (-r * .35 if i == 1 else r * .35)); ly = y_ + (-r * .35 if i == 0 else r * .2)
            text(ctx, leg['short'], lx, ly - 10, SANS_S, 19, txt_col, align='center', a=ease((k - .5) * 2))
    danger = sc.get('danger')
    if danger and t >= danger:
        gate = sc.get('gate'); gated = gate and t >= gate
        k = ease((t - danger) / .4); pulse = 1 + .5 * math.exp(-(t - danger) * 3) * abs(math.sin((t - danger) * 6))
        ctx.new_sub_path(); ctx.arc(cx, cy + 14, 11 * pulse * k, 0, 2 * math.pi); rgba(ctx, C['red'] if not gated else C['muted']); ctx.fill()
        for j in range(5):   # data leaving, or stopping at the person who approves
            ph = ((t - danger) * .42 + j / 5) % 1
            if gated:
                q = min(ph / .6, 1); a = 0 if ph > .75 else (ph / .15 if ph < .15 else 1)
                px, py = cx + 150 * q, cy + 14 + 120 * q
                ctx.new_sub_path(); ctx.arc(px, py, 5, 0, 2 * math.pi); rgba(ctx, C['muted'], a * .9); ctx.fill()
            else:
                a = min(1, ph / .12) * (1 - max(0, (ph - .85) / .15))
                px, py = cx + 290 * ph, cy + 14 + 230 * ph
                ctx.new_sub_path(); ctx.arc(px, py, 5, 0, 2 * math.pi); rgba(ctx, C['red'], a); ctx.fill()
        if gated:
            k2 = ease((t - gate) / .45); bx, by = cx + 172, cy + 150
            ctx.new_sub_path(); ctx.arc(bx, by, 26 * (.6 + .4 * k2), 0, 2 * math.pi); rgba(ctx, C['forest2'], k2); ctx.fill()
            ctx.new_sub_path(); ctx.arc(bx, by - 8, 7, 0, 2 * math.pi); rgba(ctx, C['white'], k2); ctx.fill()
            ctx.new_sub_path(); ctx.arc(bx, by + 14, 13, math.pi, 2 * math.pi); ctx.fill()

LAYOUTS = dict(title=scene_title, quote=scene_quote, bullets=scene_bullets, cards=scene_cards, columns=scene_columns,
               stat=scene_stat, prompt=scene_prompt, checks=scene_checks, compare=scene_compare, table=scene_table, venn=scene_venn)


# ---------- chrome ----------
def chrome(ctx, t, dur, meta):
    rgba(ctx, C['bg']); ctx.paint()
    if meta.get('n'):
        blaze(ctx, 64, 40, meta['n']); text(ctx, meta['name'], 100, 40, SANS_M, 21, C['ink'])
    else:
        text(ctx, meta['name'], 64, 40, SERIF, 23, C['ink'])
    text(ctx, meta.get('where', ''), W - 64, 41, SANS, 19, C['muted'], align='right')
    rgba(ctx, LINE); ctx.rectangle(64, 88, W - 128, 1); ctx.fill()
    # progress along the lesson, at the very bottom
    rgba(ctx, C['trail'], .45); rrect(ctx, 0, H - 4, W, 4, 0); ctx.fill()
    rgba(ctx, C['forest']); ctx.rectangle(0, H - 4, W * min(1, t / dur), 4); ctx.fill()


def render(meta, scenes, cues, dur, out_raw_cb, fps=FPS, only=None):
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    ctx = cairo.Context(surf)
    fo = cairo.FontOptions(); fo.set_antialias(cairo.ANTIALIAS_GRAY); fo.set_hint_style(cairo.HINT_STYLE_NONE); fo.set_hint_metrics(cairo.HINT_METRICS_OFF)
    ctx.set_font_options(fo)
    for i, sc in enumerate(scenes):
        sc['t1'] = scenes[i + 1]['t0'] if i + 1 < len(scenes) else dur + 10
    for sc in scenes:
        rec = cairo.RecordingSurface(cairo.CONTENT_COLOR_ALPHA, None)
        rc = cairo.Context(rec); rc.set_font_options(fo)
        tm = sc['t1'] - .45
        if sc.get('danger'): tm = min(tm, sc['danger'] - .05)   # measure before the leaking dots fly out
        LAYOUTS[sc['type']](rc, tm, sc)
        x, y, w, h = rec.ink_extents()
        mid = (Y0 + Y1) / 2 + 6
        sc['dy'] = max(0.0, min(mid - (y + h / 2), Y1 - (y + h))) if h > 0 else 0.0
    nblocks = narr_blocks(meta.get('narr') or [])
    talks = []
    for a, b, txt in cues:
        m = re.match(r'^(Marisol|Walt|Pip): (.*)$', txt)
        if m: talks.append((m.group(1), m.group(2), a, b))
    frames = range(int(math.ceil(dur * fps))) if only is None else only
    for f in frames:
        t = f / fps
        chrome(ctx, t, dur, meta)
        sc = next((s for s in scenes if s['t0'] <= t < s['t1']), scenes[0])
        out = 1 - ease((t - (sc['t1'] - .35)) / .35) if t > sc['t1'] - .35 else 1
        ctx.save(); ctx.translate(0, sc['dy'] - (1 - out) * 10)
        if out < 1:
            ctx.push_group(); LAYOUTS[sc['type']](ctx, t, sc); ctx.pop_group_to_source(); ctx.paint_with_alpha(max(0, out))
        else:
            LAYOUTS[sc['type']](ctx, t, sc)
        ctx.restore()
        for who, line, a, b in talks:
            if a - .1 <= t <= b + .8:
                speaker(ctx, who, line, t, a - .1, b + .45)
        if nblocks: narrator(ctx, t, nblocks)
        surf.flush()
        out_raw_cb(f, surf)


def encode(meta, scenes, cues, src_mp4, out_mp4, poster=None, poster_t=None, dur=None):
    if dur is None:
        dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src_mp4]).decode())
    args = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-']
    if src_mp4 and meta.get('audio', True):
        args += ['-i', src_mp4, '-map', '0:v', '-map', '1:a', '-c:a', 'copy']
    args += ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-shortest', out_mp4]
    proc = subprocess.Popen(args, stdin=subprocess.PIPE)
    pf = int((poster_t or 0) * FPS)
    def cb(f, surf):
        proc.stdin.write(bytes(surf.get_data()))
        if poster and f == pf:
            surf.write_to_png(poster)
    render(meta, scenes, cues, dur, cb)
    proc.stdin.close(); proc.wait()
    return dur
