"""Los estampados de las camisetas de los clubes, sobre el molde de `prenda.py`. Salen de las láminas que aprobó Román (`../../identidad-clubes/`).
Uso: python3 clubes.py [id…] con los escudos en s-<id>.svg (ver sacar_escudos.mjs). Deja t-<id>-frente.png y t-<id>-espalda.png. El de `tmr` está en telas.py.

El dibujo del frente está en las medidas de la lámina: `lamina` dice (centro, medio ancho, arriba, ruedo) de la camiseta en ella y con eso se lleva al molde."""
import io, sys, cairosvg
from PIL import Image, ImageFilter
HONDO = .88  # con la luz del estudio los colores suben: así quedan como en la lámina
K = 3000; ANCHO, ALTO = 2640, 2460; MEDIO, LARGO = .272, .762  # un poco más que la tela, para que lleguen a la costura
px = lambda x, y: f'{(x + .44) * K:.0f} {(.02 - y) * K:.0f}'

# Partes del lado derecho del molde; el otro lado es el espejo.
def camino(*tramos): return ' '.join(t if isinstance(t, str) else px(*t) for t in tramos)
PEGADA = camino('M', (.225, .03), 'C', (.215, -.1), (.23, -.17), (.262, -.27), 'L', (.36, -.36), 'L', (.5, -.2), 'L', (.4, .03), 'Z')
RAGLAN = camino('M', (.09, .03), 'C', (.13, -.045), (.20, -.13), (.266, -.27), 'L', (.36, -.36), 'L', (.5, -.2), 'L', (.4, .03), 'Z')
LINEA_RAGLAN = camino('M', (.086, .005), 'C', (.13, -.045), (.20, -.13), (.262, -.262))
PUNIO = camino('M', (.45, -.13), 'L', (.372, -.105), 'L', (.3, -.3), 'L', (.36, -.34), 'Z')
LINEA_PUNIO = camino('M', (.369, -.098), 'L', (.296, -.302))
COSTADO = camino('M', (.31, -.2), 'L', (.226, -.225), 'C', (.236, -.35), (.170, -.42), (.186, -.52), 'C', (.198, -.60), (.214, -.66), (.206, -.80), 'L', (.33, -.80), 'Z')
LINEA_COSTADO = camino('M', (.226, -.225), 'C', (.236, -.35), (.170, -.42), (.186, -.52), 'C', (.198, -.60), (.214, -.66), (.206, -.80))
HOMBRO = camino('M', (.10, .03), 'L', (.40, .03), 'L', (.40, -.075), 'L', (.235, -.055), 'L', (.10, -.02), 'Z')

rell = lambda d, c: f'<path d="{d}" fill="{c}"/>'
tra = lambda d, c, w: f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w * K:.1f}"/>'
espejo = lambda s: s + f'<g transform="translate({ANCHO} 0) scale(-1 1)">{s}</g>'
solo_izq = lambda s: f'<g transform="translate({ANCHO} 0) scale(-1 1)">{s}</g>'
def mangas(color, forma=PEGADA, vivo=None, w=.004): return espejo(rell(forma, color) + (tra(LINEA_RAGLAN, vivo, w) if vivo else ''))
def punios(color, vivo=None, w=.006): return espejo(rell(PUNIO, color) + (tra(LINEA_PUNIO, vivo, w) if vivo else ''))
def costados(color, vivo=None, w=.004): return espejo((rell(COSTADO, color) if color else '') + (tra(LINEA_COSTADO, vivo, w) if vivo else ''))
def trama(claro, oscuro):
    """Rayas finas tono sobre tono, para que la tela no quede plana."""
    return ''.join(f'<path d="M-50 {y}L{ANCHO + 50} {y - 900}" stroke="{oscuro if i % 2 else claro}" stroke-width="{7 + 5 * (i % 3)}" opacity=".30"/>' for i, y in enumerate(range(0, 3600, 46)))
P = lambda c, *d: ''.join(rell(x, c) for x in d)
T = lambda c, w, *d: ''.join(f'<path d="{x}" fill="none" stroke="{c}" stroke-width="{w}"/>' for x in d)

NARANJA, ORO, NOCHE = '#ff7a10', '#e6b04a', '#23262f'
CLUBES = dict(
    # la de los clubes que nacen en la partida: sin escudo, que lo pone la página encima con sus iniciales
    neutra=dict(lamina=(165, 95, 18, 414), base='#24525c', claro='#2d606b', oscuro='#183d45', remate=0xE6B04A, sin_escudo=True, dibujo='', mangas='#24525c', arriba=espejo(tra(LINEA_RAGLAN, ORO, .005)) + punios(ORO) + costados('#183d45', ORO, .004)),
    astros=dict(lamina=(156, 93, 22, 408), base='#25347a', claro='#2f4294', oscuro='#1a2559', remate=0xFF7A10, escudo=(-.125, .158), arriba=punios(NARANJA) + espejo(rell(camino('M', (.225, -.045), 'L', (.30, -.075), 'L', (.245, -.13), 'Z'), NARANJA)),
        dibujo=P('#1c2860', 'M60 180L262 96L290 60L60 130Z') + P(NARANJA, 'M264 94L176 124L128 156L190 134ZM264 95C190 135 120 185 66 236L62 272C130 200 200 140 264 95ZM264 95C190 155 110 240 60 296L52 342C110 260 190 175 264 95ZM152 242C110 290 70 340 46 414H78C95 350 120 295 152 242Z')),
    spin=dict(lamina=(151, 94, 22, 408), base='#a3182a', claro='#b52638', oscuro='#7d0f1e', remate=0xE6B04A, escudo=(-.138, .108), arriba=punios(ORO) + solo_izq(rell(camino('M', (.12, .03), 'L', (.20, .03), 'C', (.13, -.06), (.17, -.13), (.222, -.18), 'L', (.232, -.10), 'L', (.225, .03), 'Z'), NOCHE)),
        dibujo=P(NOCHE, 'M165 112C215 105 252 130 256 180C260 130 250 100 235 95ZM132 206C90 260 100 340 215 414H150C75 350 78 260 132 206Z') + P(ORO, 'M114 116C160 78 215 68 252 84V112C215 92 165 96 114 116ZM60 236C66 180 110 148 160 152C180 154 190 162 192 172C150 158 100 172 60 236ZM198 118C240 148 236 220 206 238C188 242 172 236 166 226C200 240 222 180 198 118ZM152 200C130 225 140 280 190 305L236 324L240 292C190 285 150 260 152 200ZM52 330C60 370 80 395 122 414H62Z')),
    tomodachi=dict(lamina=(141, 90, 22, 408), base='#262a33', claro='#30353f', oscuro='#191c23', remate=0x2FD3C6, escudo=(-.125, .158), arriba=punios('#19b3aa') + espejo(P('#c4152f', camino('M', (.13, .0), 'C', (.2, -.02), (.25, -.05), (.262, -.14), 'L', (.30, -.17), 'L', (.31, -.03), 'Z'))) + espejo(T('#262a33', 16, camino('M', (.12, -.015), 'C', (.2, -.04), (.25, -.08), (.27, -.16)))),
        dibujo=P('#c4152f', 'M46 278C56 205 95 165 145 168C168 172 178 185 175 200L160 226C150 215 120 215 100 232C70 258 56 300 58 345C66 375 85 398 102 414H40Z') + P('#19b3aa', 'M228 60C190 95 175 160 160 210C150 226 140 234 132 240C160 246 190 225 204 190C218 150 224 110 236 80ZM132 240C90 270 90 330 140 372C170 396 200 408 226 414L240 358C180 345 110 320 132 240Z')),
    fenix=dict(lamina=(142, 90, 22, 408), base='#451d7c', claro='#552b8f', oscuro='#321259', remate=0xD59A5E, escudo=(-.125, .158), arriba=punios('#d59a5e') + espejo(tra(camino('M', (.105, -.012), 'L', (.24, -.058)), '#d59a5e', .011)),
        dibujo=P('#5c3399', 'M60 300L240 366V384L60 322Z') + P('#d59a5e', 'M242 72L232 142L72 224L44 292L64 215ZM230 148L218 188L88 236L50 286L78 232ZM214 212L186 250L92 252L56 290L88 246ZM76 262L178 264L138 284Z')),
    river=dict(lamina=(156, 95, 18, 420), base='#b81427', claro='#c8243a', oscuro='#93101f', remate=0x17181C, dibujo=P('#17181c', 'M120 0H192V430H120Z') + T(ORO, 4.5, 'M120 0V430M192 0V430'), arriba=punios('#17181c', ORO, .007), mangas='#b81427'),
    ferro=dict(lamina=(157, 95, 18, 415), base='#1b2f6e', claro='#253c84', oscuro='#122253', remate=0xF2C211, arriba=punios('#f2c211'), dibujo=P('#5f8bd0', 'M52 40L146 212V430H164V208L78 24ZM86 20L174 200V430H191V198L104 4Z') + P('#f2c211', 'M58 96L116 214V430H134V212L58 78Z')),
    **{'jorge-newbery': dict(lamina=(157, 95, 18, 415), base='#15492f', claro='#1c5939', oscuro='#0d3421', remate=0xE6B04A, dibujo='', arriba=mangas('#b8452c', RAGLAN, ORO) + punios('#15492f', ORO) + costados(None, ORO, .0045))},
    nikkei=dict(lamina=(158, 95, 18, 415), base='#3a3d46', claro='#454954', oscuro='#2a2c33', remate=0x14A0A4, arriba=punios('#f4681e') + solo_izq(rell(PUNIO, '#14a0a4')) + solo_izq(rell(camino('M', (.13, .03), 'L', (.30, .03), 'L', (.30, -.05), 'C', (.24, -.07), (.215, -.12), (.225, -.19), 'C', (.18, -.12), (.17, -.06), (.13, .03), 'Z'), '#14a0a4')) + rell(camino('M', (.10, .03), 'L', (.30, .03), 'L', (.29, -.04), 'C', (.255, -.10), (.25, -.16), (.262, -.22), 'C', (.21, -.17), (.17, -.08), (.10, .03), 'Z'), '#f4681e'),
        dibujo=P('#14a0a4', 'M208 208C150 260 90 330 54 396L50 430H112C140 350 175 275 208 208Z') + P('#f4681e', 'M262 150C225 215 165 300 138 382L226 290L262 190ZM212 308C180 340 145 380 120 430H176C190 390 205 350 212 308Z')),
    **{'banco-nacion': dict(lamina=(167, 97, 22, 418), base='#0e4f5a', claro='#14606c', oscuro='#083a43', remate=0xCF7740, arriba=punios('#cf7740'), dibujo=P('#cf7740', 'M66 142L168 224L268 134V172L168 248L66 176ZM66 206L168 282L268 200V222L168 296L66 226Z')),
       'la-legion': dict(lamina=(166, 97, 22, 418), base='#7d1536', claro='#8f2145', oscuro='#5f0d28', remate=0xBFC2C8, arriba=punios('#bfc2c8') + solo_izq(rell(camino('M', (.10, .01), 'L', (.15, .03), 'C', (.22, -.06), (.25, -.14), (.258, -.24), 'L', (.238, -.21), 'C', (.23, -.12), (.18, -.06), (.10, .01), 'Z'), '#bfc2c8')) + solo_izq(tra(LINEA_COSTADO, '#bfc2c8', .010)),
           dibujo=P('#bfc2c8', 'M266 136L124 288L170 280L78 414L232 246L186 254L230 222L198 226Z'))},
    # la lámina tiene tres rayas en los hombros y en el centro; van dos porque tres se parece a una marca real (Román, 23/12/2026)
    atlanta=dict(lamina=(160, 95, 18, 410), base='#1c3596', claro='#2743ac', oscuro='#132675', remate=0xE6B04A, mangas='#1c3596', arriba=punios(ORO) + espejo(''.join(tra(camino('M', (.10, .012 - d), 'C', (.21, -.02 - d), (.30, -.055 - d), (.385 - d * .9, -.150 - d * .3)), ORO, .008) for d in (0, .022))), dibujo=P(ORO, 'M143 40H155V430H143ZM165 40H177V430H165Z')),
    porteno=dict(lamina=(163, 95, 18, 414), base='#34363d', claro='#3f424a', oscuro='#25272c', remate=0xF7701D, arriba=punios('#f7701d') + espejo(rell(camino('M', (.088, .03), 'L', (.36, .03), 'L', (.34, -.085), 'L', (.265, -.10), 'L', (.10, -.03), 'Z'), '#f7701d')), dibujo=''.join(f'<g transform="translate({163 * (1 - e)} 0) scale({e} 1)">{P("#f7701d", "M50 118L105 184L88 262L92 300L104 430H40L56 330L80 262L50 170Z")}</g>' for e in (1, -1))),
    **{'san-lorenzo': dict(lamina=(166, 95, 18, 414), base='#7f1531', claro='#8f2040', oscuro='#620f26', remate=0xE6B04A, dorso=True, dibujo=P('#1a2a5c', 'M166 -30H400V480H166Z'), arriba=rell(PEGADA, '#1a2a5c') + punios(ORO) + espejo(tra(camino('M', (.10, -.01), 'C', (.20, -.03), (.25, -.08), (.252, -.16)), ORO, .007)) + costados(None, ORO, .005)),
       'bar-nte': dict(lamina=(166, 95, 18, 410), base='#1236a8', claro='#1b44c2', oscuro='#0b2684', remate=0xF5BB12, dibujo='', arriba=mangas('#1236a8') + espejo(rell(camino('M', (.105, -.008), 'C', (.20, -.022), (.25, -.06), (.27, -.13), 'C', (.23, -.075), (.18, -.04), (.105, -.022), 'Z'), '#f5bb12') + rell(camino('M', (.258, -.36), 'C', (.245, -.44), (.205, -.52), (.178, -.735), 'C', (.185, -.60), (.20, -.50), (.225, -.46), 'C', (.245, -.43), (.262, -.42), (.262, -.36), 'Z'), '#f5bb12')))},
    aguero=dict(lamina=(164, 95, 18, 414), base='#b01a2f', claro='#c12a40', oscuro='#8b1123', remate=0xC4C6CC, dibujo='', arriba=costados('#2b2f3b', '#c4c6cc', .005) + espejo(rell(camino('M', (.09, .03), 'C', (.13, -.045), (.19, -.13), (.25, -.27), 'L', (.275, -.25), 'C', (.255, -.15), (.22, -.06), (.17, .03), 'Z'), '#2b2f3b') + tra(LINEA_RAGLAN, '#c4c6cc', .005) + tra(camino('M', (.165, .02), 'C', (.22, -.06), (.252, -.14), (.268, -.25)), '#c4c6cc', .004)) + punios('#c4c6cc')),
    yabrudense=dict(lamina=(165, 95, 18, 414), base='#f3b90d', claro='#fbc726', oscuro='#dba206', remate=0x33363E, dibujo='', arriba=costados('#33363e', '#f08a12', .005) + mangas('#33363e', RAGLAN, '#f08a12', .013) + punios('#f08a12')),
    alvear=dict(lamina=(183, 97, 18, 412), base='#1b4027', claro='#224d30', oscuro='#132f1c', remate=0xB85F33, dibujo=T('#d9a944', 1.6, *(f'M{x} 0V430' for x in range(83, 300, 25))), mangas='#1b4027', arriba=espejo(tra(camino('M', (.10, -.01), 'C', (.20, -.03), (.25, -.08), (.252, -.17)), '#e2ae45', .0055)) + punios('#b85f33', '#e2ae45')),
    versailles=dict(lamina=(193, 102, 14, 416), base='#17346f', claro='#1f4083', oscuro='#0f2553', remate=0xE0B25F, mangas='#17346f', arriba=solo_izq(rell(camino('M', (.09, .03), 'L', (.24, .03), 'C', (.215, -.1), (.22, -.17), (.24, -.22), 'L', (.215, -.215), 'C', (.21, -.13), (.17, -.06), (.09, .03), 'Z'), '#e2705c')) + punios('#e2705c', '#17346f', .014) + espejo(tra(camino('M', (.352, -.092), 'L', (.279, -.296)), '#cfa04c', .006)),
        dibujo='<defs><linearGradient id="va"><stop offset=".35" stop-color="#cfa04c"/><stop offset="1" stop-color="#cfa04c" stop-opacity="0"/></linearGradient></defs>' + P('url(#va)', 'M212 70L108 118L80 146V172L122 128L217 86Z') + P('#cfa04c', 'M236 304L272 334L196 430H130Z') + P('#e2705c', 'M88 128V170L252 316L290 366V300L278 248Z')),
    gtm=dict(lamina=(164, 95, 18, 405), base='#0b474a', claro='#115659', oscuro='#073436', remate=0xE6C06A, arriba=mangas('#2aa58c', RAGLAN, '#e6c06a') + punios('#0b474a', '#e6c06a'), dibujo=T('#e6c06a', 5, 'M40 284C100 246 125 280 165 286S235 262 290 238') + T('#2aa58c', 10, *(f'M40 {306 + 20 * i}C100 {268 + 20 * i} 125 {302 + 20 * i} 165 {308 + 20 * i}S235 {284 + 20 * i} 290 {260 + 20 * i}' for i in range(7)))),
    studio=dict(lamina=(196, 90, 22, 400), base='#2a1a5e', claro='#34226f', oscuro='#1d1147', remate=0xC2EE3A, arriba=mangas('#6a3fd0', RAGLAN) + espejo(rell(camino('M', (.10, .03), 'L', (.20, .03), 'C', (.22, -.03), (.25, -.07), (.268, -.12), 'C', (.21, -.06), (.16, -.03), (.10, -.012), 'Z'), '#c2ee3a')) + punios('#c2ee3a'),
        dibujo=P('#6a3fd0', 'M106 208C140 180 170 165 205 146C180 175 150 200 108 230ZM100 330L290 200V270L100 384ZM100 420L290 330V400L160 430H100Z') + P('#c2ee3a', 'M100 282L168 246L142 276L100 306ZM96 344L282 224V244L196 326L290 274V296L118 376L182 306L96 352ZM110 412L296 368V376L140 412Z')),
)
def estampar(id):
    d = CLUBES[id]; ex_escudo, alto_escudo = d.get('escudo', (.13, .158)); cx, medio, arriba, ruedo = d['lamina']; ex = MEDIO / medio * K; ey = LARGO / (ruedo - arriba) * K
    lamina = f'<g transform="matrix({ex:.4f} 0 0 {ey:.4f} {(.44 * K - cx * ex):.2f} {(.02 * K - arriba * ey):.2f})">{d["dibujo"]}</g>'
    costura = f'<path d="M{px(-.3, -.722)}L{px(.3, -.722)}M{px(-.3, -.726)}L{px(.3, -.726)}" stroke="#fff" opacity=".28" stroke-width="2.6" stroke-dasharray="8 4"/>' + espejo(f'<path d="{camino("M", (.225, -.03), "C", (.215, -.1), (.23, -.17), (.255, -.26))}" fill="none" stroke="#000" opacity=".3" stroke-width="2.6" stroke-dasharray="8 4"/>')
    for lado in ('frente', 'espalda'):
        cuerpo = f'<rect width="{ANCHO}" height="{ALTO}" fill="{d["base"]}"/>' + trama(d['claro'], d['oscuro']) + (lamina if lado == 'frente' or d.get('dorso') else '') + (mangas(d['mangas']) if d.get('mangas') else '') + d['arriba'] + costura
        im = Image.open(io.BytesIO(cairosvg.svg2png(bytestring=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {ANCHO} {ALTO}">{cuerpo}</svg>'.encode(), output_width=ANCHO))).convert('RGBA')
        if lado == 'frente' and not d.get('sin_escudo'):
            tam = int(.118 * K); e = Image.open(io.BytesIO(cairosvg.svg2png(url=f's-{id}.svg', output_width=tam))).convert('RGBA'); p = (int((.44 + ex_escudo) * K) - tam // 2, int((.02 + alto_escudo) * K))
            so = Image.new('RGBA', im.size, (0, 0, 0, 0)); so.paste((0, 0, 0, 170), (p[0] + 4, p[1] + 7), e.getchannel('A')); im.alpha_composite(so.filter(ImageFilter.GaussianBlur(5))); im.alpha_composite(e, p)
        im.convert('RGB').point(lambda v: v * HONDO).save(f't-{id}-{lado}.png')
if __name__ == '__main__':
    for id in sys.argv[1:] or CLUBES: estampar(id)
