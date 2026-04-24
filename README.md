# Sistema Asimétrico de Gestión de Crisis - Backend

Este repositorio contiene el código fuente del "Cerebro" (Backend) para el Sistema Asimétrico de Gestión de Crisis, desarrollado en Node.js con Express y Socket.io.

## Información de Entrega

* **Integrantes:** Vanya Catalina Portilla Sanchez, Andres Alirio Burbano Solarte, Franklind Sneider Cordoba Santa Cruz
* **Temática Elegida:** 1. Gestión de Data Center (Infraestructura Cloud)

## Requisitos Previos

- [Node.js](https://nodejs.org/) v14 o superior.

## Instalación

1. Clona este repositorio o descarga los archivos.
2. Abre una terminal en la carpeta del proyecto.
3. Instala las dependencias ejecutando:
   ```bash
   npm install
   ```

## Ejecución

Para iniciar el servidor, ejecuta:
```bash
npm start
```
El servidor se iniciará en `http://localhost:3000`.

## Documentación API (Swagger)

Puedes acceder a la documentación de las rutas REST y probarlas directamente usando Swagger UI:
* **URL:** [http://localhost:3000/api-docs](http://localhost:3000/api-docs)

## Pruebas de WebSockets (Socket.io)

Puedes probar los eventos en tiempo real utilizando herramientas como Postman (en su modo Socket.io).

1. Conéctate a `ws://localhost:3000`.
2. Primero, crea una sala usando el endpoint `POST /api/rooms` en Swagger. Esto te dará un `roomId` y un `code`.
3. Emite el evento `join-room` con el parámetro: `"TU_ROOM_ID"`.
4. Escucha el evento `update-state` para ver cómo las métricas (temperatura, ancho de banda, DDoS) empeoran cada segundo.
5. Emite el evento `action` enviando un objeto JSON (asegúrate de configurarlo como JSON en Postman o tu cliente de pruebas) con los datos:
   ```json
   {
     "roomId": "TU_ROOM_ID",
     "code": "EL_CODIGO_ACTUAL",
     "actionType": "cool_down" 
   }
   ```
   *Acciones disponibles: `cool_down`, `reboot_server`, `activate_firewall`.*

El servidor validará el código. Si es correcto, ejecutará la acción (ej. bajando la temperatura) y generará un nuevo código de validación, enviando a todos en la sala el evento `new-code` y el nuevo estado mediante `update-state`.
