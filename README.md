# TecsupShop — Semana 14

Componentes de una aplicación de comercio electrónico
Desarrollo de Aplicaciones Empresariales · 4-C24-A

Continuación del proyecto de la semana 13. Lo que añade esta semana:
pedidos, ingreso con token y carrito compartido.

## Estructura

```
backend/            API REST con Django 5.2 y Django REST Framework
  accounts/         identidad: serializadores, login, logout y /me
  catalog/          categorías y productos (semana 13)
  orders/           Order y OrderItem, creación de pedidos y descuento de stock
  config/           settings y rutas del proyecto
frontend/           cliente con React 19 y Vite
  src/context/      AuthContext y CartContext: el estado compartido
  src/pages/        catálogo, detalle, carrito, ingreso y mis pedidos
  src/services/     única capa que habla con la API
  src/components/   cabecera, tarjeta de producto, ruta protegida
```

## Cómo ejecutarlo

Con los dos `.bat` de la raíz, en dos ventanas:

1. `iniciar-backend.bat` — crea el entorno, migra, carga el catálogo y los
   usuarios de prueba, y levanta la API en `http://127.0.0.1:8001/`.
2. `iniciar-frontend.bat` — instala dependencias y levanta el cliente en
   `http://localhost:5173/`.

Opcional: `crear-admin.bat` crea el superusuario para entrar al administrador
de Django en `http://127.0.0.1:8001/admin/`.

En desarrollo el cliente llama a `/api` sobre su propio origen y Vite lo
reenvía a Django (ver `vite.config.js`), así que el navegador solo habla con
un puerto.

## Puntos de la API

| Método | Ruta | Identidad | Qué hace |
|---|---|---|---|
| POST | `/api/auth/login/` | no | Devuelve el token y la identidad |
| POST | `/api/auth/logout/` | sí | Borra el token en el servidor |
| GET | `/api/auth/me/` | sí | Quién está detrás del token |
| GET | `/api/products/` | no | Catálogo público |
| GET | `/api/orders/` | sí | Solo los pedidos del usuario |
| POST | `/api/orders/` | sí | Crea el pedido y descuenta existencias |

El token viaja en la cabecera `Authorization: Token <clave>`.

## Decisiones que conviene conocer

- **El total lo calcula el servidor.** El cliente envía producto y cantidad,
  nada más. El total que muestra el carrito es provisional y así se le dice al
  usuario.
- **El precio se congela en la línea.** `OrderItem` guarda su propio
  `unit_price`; si mañana sube el precio, los pedidos viejos siguen mostrando
  lo que se pagó.
- **El stock se descuenta al crear el pedido**, dentro de una transacción y con
  `select_for_update`, de modo que dos pedidos por la última unidad no puedan
  pasar los dos.
- **El carrito vive en un contexto de React** y se guarda en `localStorage`. No
  se envía al servidor hasta que se confirma: un carrito no es un pedido.

## Pruebas

```
cd backend
venv\Scripts\activate
python manage.py test orders
```

Siete pruebas, incluida la de la última unidad.
