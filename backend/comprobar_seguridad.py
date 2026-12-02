"""Comprobaciones de seguridad del laboratorio 15, contra la API en marcha."""
import json

import requests

API = "http://127.0.0.1:8001/api"
S = requests.Session()


def show(label, response):
    body = response.text
    try:
        body = json.dumps(response.json(), ensure_ascii=False)
    except Exception:
        pass
    if len(body) > 150:
        body = body[:150] + "..."
    print(f"{label}\n    -> {response.status_code} {body}\n")
    return response


print("=" * 70)
print("PASO 3 · Obtener y refrescar el token")
print("=" * 70)
r = show("POST /auth/token/   (ana / Clave12345)",
         S.post(f"{API}/auth/token/", json={"username": "ana", "password": "Clave12345"}))
ana = r.json()
access, refresh = ana["access"], ana["refresh"]

show("POST /auth/token/   (clave incorrecta)",
     S.post(f"{API}/auth/token/", json={"username": "ana", "password": "noesesta"}))

r = show("POST /auth/token/refresh/",
         S.post(f"{API}/auth/token/refresh/", json={"refresh": refresh}))
refresh = r.json().get("refresh", refresh)

print("=" * 70)
print("PASO 4 · El listado de pedidos sin token y con token")
print("=" * 70)
show("GET /orders/   sin cabecera Authorization", requests.get(f"{API}/orders/"))
auth = {"Authorization": f"Bearer {access}"}
show("GET /orders/   con Authorization: Bearer <token>", requests.get(f"{API}/orders/", headers=auth))
show("GET /orders/   con un token inventado",
     requests.get(f"{API}/orders/", headers={"Authorization": "Bearer esto.no.es-un-token"}))

print("=" * 70)
print("PASO 5 · Permisos recurso por recurso")
print("=" * 70)
show("GET  /products/   sin identificarse (catálogo público)", requests.get(f"{API}/products/"))
nuevo = {"name": "Producto de prueba", "description": "x", "price": "10.00", "stock": 1, "category_id": 1}
show("POST /products/   sin token", requests.post(f"{API}/products/", json=nuevo))
show("POST /products/   con token de ana (cliente, no es is_staff)",
     requests.post(f"{API}/products/", json=nuevo, headers=auth))

staff = requests.post(f"{API}/auth/token/", json={"username": "tienda", "password": "Clave12345"})
if staff.status_code == 200:
    sauth = {"Authorization": f"Bearer {staff.json()['access']}"}
    show("POST /products/   con token del personal (is_staff)",
         requests.post(f"{API}/products/", json=nuevo, headers=sauth))

print("=" * 70)
print("PASO 8 · El total lo calcula el servidor")
print("=" * 70)
prods = requests.get(f"{API}/products/").json()
prods = prods["results"] if isinstance(prods, dict) and "results" in prods else prods
p = prods[0]
print(f"    Producto elegido: {p['name']}, precio {p['price']}, se piden 2 unidades")
print(f"    Total honesto esperado: {float(p['price']) * 2:.2f}")
pedido = {"items": [{"product_id": p["id"], "quantity": 2}], "total": "0.01"}
print("    Se envía a propósito total = 0.01 en el cuerpo")
r = show("POST /orders/   con el total manipulado", requests.post(f"{API}/orders/", json=pedido, headers=auth))
if r.status_code == 201:
    guardado = r.json()["total"]
    print(f"    TOTAL GUARDADO POR LA API: {guardado}")
    print(f"    ¿Aceptó el total enviado? {'SÍ — hay que corregirlo' if str(guardado) == '0.01' else 'NO — lo recalculó'}\n")
    pedido_de_ana = r.json()["id"]
else:
    pedido_de_ana = None

print("=" * 70)
print("PASO 9 · Leer el pedido de otro usuario")
print("=" * 70)
otro = requests.post(f"{API}/auth/token/", json={"username": "luis", "password": "Clave12345"}).json()
lauth = {"Authorization": f"Bearer {otro['access']}"}
if pedido_de_ana:
    show(f"GET /orders/{pedido_de_ana}/   con el token de ana (es suyo)",
         requests.get(f"{API}/orders/{pedido_de_ana}/", headers=auth))
    show(f"GET /orders/{pedido_de_ana}/   con el token de luis (es ajeno)",
         requests.get(f"{API}/orders/{pedido_de_ana}/", headers=lauth))
show("GET /orders/   con el token de luis (solo ve los suyos)",
     requests.get(f"{API}/orders/", headers=lauth))
