# ROTAGAL — Catálogo React

Catálogo responsive con 566 productos, búsqueda, filtros, paginación, carrito persistente y preparación de pedidos.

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

El frontend hará un `POST` JSON y vaciará el carrito solamente después de recibir una respuesta HTTP exitosa. Las claves privadas deben permanecer en el backend, nunca en variables `VITE_*`.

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
