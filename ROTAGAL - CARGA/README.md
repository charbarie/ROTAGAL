# Rotagal — Portal de carga

Aplicación React + Vite + Tailwind CSS para iniciar sesión y enviar un CSV junto con múltiples fotografías a Firebase.

## Configuración

1. Instalá las dependencias con `npm install`.
2. Copiá `.env.example` como `.env` y completá los datos de tu proyecto Firebase.
3. En Firebase Console, habilitá **Authentication > Email/Password**, **Cloud Firestore** y **Storage**.
4. Ejecutá `npm run dev`.

Sin variables de Firebase, la aplicación funciona en modo demostración: permite probar la interfaz sin enviar datos reales.

## Datos almacenados

- Los archivos se guardan en Storage bajo `cargas/{userId}/{batchId}/`.
- Firestore recibe un manifiesto en la colección `cargas` con las URLs, nombres, cantidades, usuario, fecha y estado.
- Las filas completas permanecen en el CSV de Storage para evitar el límite de 1 MiB por documento de Firestore.

El proyecto de Andrés puede consumir la colección `cargas`, filtrar documentos con `status: "pendiente"` y actualizar el estado al terminar el procesamiento.

## Estructura del documento `cargas/{id}`

```js
{
  userId: "uid-del-operador",
  userEmail: "operador@empresa.com",
  batchId: "timestamp-uid",
  csv: { name: "datos.csv", size: 12345, url: "https://..." },
  photos: [{ name: "foto-1.jpg", size: 54321, url: "https://..." }],
  photoCount: 1,
  rowCount: 25,
  status: "pendiente",
  createdAt: Timestamp
}
```

## Publicar reglas e índices

1. Instalá Firebase CLI: `npm install -g firebase-tools`.
2. Iniciá sesión: `firebase login`.
3. Copiá `.firebaserc.example` como `.firebaserc` y reemplazá `TU_PROJECT_ID`.
4. Publicá la configuración: `firebase deploy --only firestore,storage`.

El backend de Andrés debería usar Firebase Admin SDK. Admin SDK puede leer las cargas y cambiar `status` a `procesando`, `completado` o `error` sin quedar limitado por las reglas del cliente web.
