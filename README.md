# ROTAGAL — Catálogo React

Catálogo responsive con 566 productos, búsqueda, filtros, paginación, carrito persistente y preparación de pedidos.

El proyecto final también incluye el portal operativo de carga en `/carga`, con autenticación, CSV, fotografías, seguimiento y almacenamiento en Firebase. Sin variables de Firebase, el portal bloquea el acceso para evitar publicaciones simuladas.

## Desarrollo

```bash
npm install
npm run dev
```

Comandos de control de calidad:

```bash
npm run format:check
npm run lint
npm run test
npm run build
```

## Checkout

Sin configuración adicional, el checkout prepara el pedido en WhatsApp. El carrito se conserva hasta que el usuario confirma que envió el mensaje.

Para enviar los pedidos automáticamente, copiá `.env.example` como `.env` y configurá:

```env
VITE_ORDER_API_URL=https://tu-api.com/pedidos
```

Para activar el portal de carga, completá también las variables `VITE_FIREBASE_*` incluidas en `.env.example`. En Firebase deben estar habilitados Authentication (Email/Password), Firestore y Storage.

El CSV de inventario se publica desde `/carga` en la colección `productos`. Las fotografías son opcionales y se asocian por nombre de archivo: por ejemplo, `001.jpg` corresponde al producto con `Clave` `001`. El catálogo público lee los productos activos desde Firebase y conserva los datos locales como respaldo si la conexión no está configurada o falla.

El portal valida el archivo completo antes de publicar. El CSV debe ser UTF-8, estar separado por comas y contener estas columnas (puede incluir otras adicionales):

```text
Clave,Unidad,Nombre del producto,Cantidad,Precio de Venta,Categoría
```

No se publican archivos con claves vacías o repetidas, nombres vacíos, stock negativo ni precios inválidos. Una categoría vacía se publica como `VARIOS`.

El frontend hará un `POST` JSON y vaciará el carrito solamente después de recibir una respuesta HTTP exitosa. Las claves privadas deben permanecer en el backend, nunca en variables `VITE_*`.

## Seguimiento

El catálogo registra eventos anónimos de navegación en `eventos`: visitas, búsquedas, vistas de producto, agregados al carrito, inicio del checkout y apertura de WhatsApp. No se guardan IPs ni datos del cliente en estos eventos.

Cuando una persona confirma que envió su pedido por WhatsApp, se guarda una copia inmutable en `pedidos`. El nombre y el teléfono sólo pueden ser leídos por la cuenta administradora configurada en las reglas de Firestore.

La sección **Seguimiento** de `/carga` muestra métricas de uso, pedidos, productos consultados, búsquedas sin resultado e historial detallado de publicaciones. Las estadísticas comienzan a acumularse desde la activación de esta funcionalidad; no reconstruyen actividad anterior.

## Imágenes

Las imágenes se leen desde `public/products/<referencia>.jpg`. Las tarjetas y el modal usan `object-fit: contain`, centrado y un marco proporcional fijo para mostrar siempre la fotografía completa, sin zoom ni recorte.

El producto `096` no tiene una imagen asignada y muestra el placeholder previsto.

## Estructura

```text
src/
  components/   Componentes de catálogo, carrito y modales
  hooks/        Estado y persistencia del carrito
  utils/        Búsqueda, moneda, pedidos y validación
  App.jsx       Composición de la aplicación
  catalog.js    Adaptador del catálogo histórico
  data.js       Datos originales de productos
```
