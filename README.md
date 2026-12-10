# Cocina La Abundancia V2

Nueva interfaz para el menú y pedidos por WhatsApp. Es un proyecto independiente de la página actual. GitHub Actions compila y publica la rama main en GitHub Pages.

## Desarrollo

Se requiere Node.js 22 o superior.

```sh
npm ci
npm run dev
npm run check
npm run build
```

El menú y sus precios se mantienen en `src/menu.ts`. El pedido se prepara en `src/main.tsx`, se revisa y se abre en WhatsApp; el cliente debe enviarlo manualmente. Las fotografías son ilustrativas.

## Reglas actuales

- Recipiente: $10 por pieza; pozole, pancita y birria $5; consumo local $0.
- Envío: $10 por kilómetro de distancia en línea recta, redondeada hacia arriba, si el cliente comparte su ubicación. Sin ubicación queda por confirmar; la distancia y el envío se confirman por WhatsApp.
- Recoger: sin cargo adicional de recolección.
- Carrito en el dispositivo durante 24 horas; WhatsApp admite hasta 2000 caracteres en la URL.
- Precios y horarios de referencia: los del sitio existente. La fruta, la pancita, la birria y el chocolate tienen condiciones aún pendientes de confirmación en el proyecto original.

Antes de publicar: confirmar las condiciones comerciales pendientes, revisar las fotografías, verificar la disponibilidad real, la dirección, los horarios y el pedido completo; revisar la vista previa sin indexación antes de conectarla al dominio oficial. El flujo de entrega permite seleccionar la ubicación en un mapa, compartir la ubicación actual o indicar la dirección para confirmar el envío manualmente.
