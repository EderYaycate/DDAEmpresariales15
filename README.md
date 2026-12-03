# TecsupShop — Semana 15

Seguridad en una aplicación de comercio electrónico
Desarrollo de Aplicaciones Empresariales · 4-C24-A

Continuación del proyecto de la semana 14: el mismo catálogo, el mismo carrito
y los mismos pedidos. Lo que cambia esta semana es **quién puede hacer qué, y
dónde se comprueba**: autenticación con JWT, permisos por recurso, el token en
un solo lugar del cliente y las claves fuera del código.

## Qué cambió respecto a la semana 14

| | Semana 14 | Semana 15 |
|---|---|---|
| Token | Fila en `authtoken_token`, sin caducidad | JWT firmado, 10 min, con refresco y rotación |
| Cabecera | `Authorization: Token <clave>` | `Authorization: Bearer <token>` |
| Permiso por defecto | `AllowAny` | `IsAuthenticated` |
| Catálogo | Cualquiera con token podía escribirlo | Lectura pública, escritura solo `is_staff` |
| Clave secreta | Escrita en `settings.py` | Variable de entorno, `.env` fuera del repo |
| Token en el cliente | Leído en varios sitios | Solo en `services/apiClient.js` |
| Cerrar sesión | Borraba el token del servidor | Pone el token de refresco en lista negra |

## Estructura

```
backend/            API REST con Django 5.2 y Django REST Framework
  accounts/         identidad: login que emite el par de tokens, logout y /me
  catalog/          categorías y productos; pruebas de permisos
  common/           permissions.py — IsStaffOrReadOnly
  orders/           Order y OrderItem, creación de pedidos y descuento de stock
  config/           settings (JWT y variables de entorno) y rutas
  comprobar_seguridad.py   recorre a mano los casos de 401, 403, 404 y del total
frontend/           cliente con React 19 y Vite
  src/services/     apiClient.js: único lugar con los tokens y los interceptores
  src/context/      AuthContext (quién entró) y CartContext
  src/components/   ProtectedRoute (exige sesión) y StaffRoute (exige is_staff)
  src/pages/        catálogo, detalle, carrito, ingreso y mis pedidos
```

## Antes de ejecutarlo: las variables de entorno

El proyecto **no arranca sin la clave secreta**, a propósito: un valor por
defecto escondido acaba siendo un despliegue funcionando con una clave que
está publicada en el repositorio.

```
copy backend\.env.ejemplo backend\.env
```

Luego abrir `backend\.env` y poner una clave nueva en `DJANGO_SECRET_KEY`. Se
genera así:

```
python -c "from django.core.management.utils import get_random_secret_key as k; print(k())"
```

`backend/.env` está en `.gitignore` y nunca se sube. En el repositorio solo
viaja `.env.ejemplo`, con los nombres de las variables y ningún valor real.

| Variable | Para qué |
|---|---|
| `DJANGO_SECRET_KEY` | Firma de Django y de los JWT. Obligatoria |
| `DJANGO_DEBUG` | `true` en desarrollo |
| `DJANGO_ALLOWED_HOSTS` | Hosts permitidos, separados por comas |
| `DJANGO_CORS_ALLOWED_ORIGINS` | Orígenes del cliente |
| `JWT_ACCESS_MINUTES` | Vida del token de acceso (10 por defecto) |

En el cliente, `frontend/.env` solo tiene `VITE_API_URL`. Vite empaqueta las
variables dentro del código que descarga el navegador, así que ahí va una
dirección y nunca un secreto.

## Cómo ejecutarlo

Con los dos `.bat` de la raíz, en dos ventanas:

1. `iniciar-backend.bat` — crea el entorno, migra, carga el catálogo y los
   usuarios de prueba, y levanta la API en `http://127.0.0.1:8001/`.
2. `iniciar-frontend.bat` — instala dependencias y levanta el cliente.

Para probar los permisos hacen falta dos tipos de usuario: uno normal (los que
crea `seed_users`) y uno marcado como `is_staff`, que se hace desde
`http://127.0.0.1:8001/admin/` o con `manage.py shell`.

## Puntos de la API

| Método | Ruta | Identidad | Qué hace |
|---|---|---|---|
| POST | `/api/auth/login/` (= `/api/auth/token/`) | no | Devuelve `access`, `refresh` y la identidad |
| POST | `/api/auth/token/refresh/` | no | Token de acceso nuevo a partir del de refresco |
| POST | `/api/auth/logout/` | sí | Pone el token de refresco en lista negra |
| GET | `/api/auth/me/` | sí | Quién está detrás del token |
| GET | `/api/products/` | no | Catálogo público |
| POST, PUT, DELETE | `/api/products/` | `is_staff` | Solo el personal de la tienda |
| GET | `/api/orders/` | sí | Solo los pedidos del usuario |
| POST | `/api/orders/` | sí | Crea el pedido y descuenta existencias |

El token viaja en la cabecera `Authorization: Bearer <token>`.

## Decisiones que conviene conocer

- **Identidad no es permiso.** Un token prueba quién eres, no qué puedes hacer.
  Por eso crear un producto sin token responde 401 («no sé quién eres») y con
  el token de un cliente responde 403 («sé quién eres y no puedes»).
- **Cerrado por defecto.** El permiso general es `IsAuthenticated` y lo público
  se abre a propósito. Así un endpoint nuevo, añadido con prisa y sin permiso
  escrito, nace cerrado: el olvido se paga con un 401 y no con una fuga.
- **El pedido ajeno responde 404, no 403.** El filtro se aplica al conjunto, así
  que para otro usuario ese pedido no existe. Un 403 confirmaría que existe, y
  con eso se podrían ir probando números.
- **El total lo calcula el servidor.** El serializador de entrada solo acepta
  `product_id` y `quantity`; un `total` enviado en el cuerpo se descarta sin
  mirarlo.
- **El token vive en un solo módulo.** Ningún componente lo lee ni lo escribe, y
  no se imprime en la consola en ningún sitio.
- **La caducidad se resuelve una vez.** Un interceptor de respuesta detecta el
  401, renueva el token y reintenta la petición; si el refresco tampoco sirve,
  cierra la sesión y lleva a la pantalla de ingreso.
- **Esconder botones en React es orden, no seguridad.** `StaffRoute` evita
  enseñar un formulario cuyo botón respondería 403, pero el candado que cuenta
  es el que se comprueba en el servidor en cada petición.

## Lo que queda pendiente

Documentado a propósito, no olvidado:

- **HTTPS.** En desarrollo todo es HTTP y el token viaja en claro. En producción
  se sirve por HTTPS con `SECURE_SSL_REDIRECT` y cookies seguras.
- **El token en `localStorage`.** Cómodo, pero al alcance de cualquier script
  que se cuele en la página. La alternativa es una cookie `HttpOnly`, que
  obliga a tratar CSRF: es un cambio de diseño. Mientras tanto, lo que reduce
  el daño es que el token de acceso dure diez minutos.
- **Límite de intentos de ingreso.** Sin él se pueden probar contraseñas en
  serie. Se resuelve con el *throttling* de DRF sobre la ruta del token.

## Pruebas

```
cd backend
venv\Scripts\activate
python manage.py test
```

Catorce pruebas: siete de pedidos (incluida la de la última unidad, migradas a
JWT) y siete de permisos del catálogo (lectura pública, 401 sin token, 403 con
token de cliente, 201 con `is_staff`).

Para recorrer los casos a mano contra la API en marcha:

```
python backend/comprobar_seguridad.py
```
