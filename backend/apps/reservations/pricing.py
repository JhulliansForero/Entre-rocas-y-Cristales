"""Única fuente del cálculo de precios (el frontend lo replica en utils/format.js)."""
from decimal import Decimal

# Las tarifas publicadas del hotel ya incluyen impuestos y desayuno.
# Si algún día se cobra limpieza o impuestos aparte, cambiar aquí y en format.js.
CLEANING_FEE = Decimal("0")
TAX_RATE     = Decimal("0")


def calc_total(cabin, nights, guests):
    units    = guests if cabin.price_per_person else 1
    subtotal = cabin.price_per_night * nights * units
    return subtotal + CLEANING_FEE + (subtotal * TAX_RATE)
