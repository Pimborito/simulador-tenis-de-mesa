"""Lo propio de cada golpe: un golpe nuevo es un lazo capturado y una entrada en esta lista.

lazo: el archivo de laboratorio/trabajo/. cara: con qué lado de la hoja pega (1 el de derecha, -1 el de revés).
antes: muestras entre el toque y el evento que marca el lazo. lugar: dónde queda el toque, en metros (x desde el medio de la mesa,
z desde el borde: positivo es afuera). alto: a qué altura toca, en metros, si copiar las direcciones del brazo lo deja mal: los brazos de
la miniatura son más largos que los de una persona.
"""

GOLPES = {
    # el evento es cuando la mano sube más rápido; con brazos cortos, si toca antes queda bajo la mesa
    "derecha": dict(lazo="lazo.npz", cara=1, antes=0.6, lugar=(0.25, 0.60)),
    # el evento ya es el toque
    "reves": dict(lazo="lazo-reves.npz", cara=-1, antes=0.0, lugar=(-0.30, 0.20), alto=0.92),
}
