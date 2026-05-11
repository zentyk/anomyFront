# GeoPop (Anomy Frontend)

Este proyecto es una fachada ("Caballo de Troya"). A simple vista, es un juego web casual llamado "GeoPop", diseñado con un estilo neón minimalista. Sin embargo, contiene una interfaz oculta para una aplicación de mensajería cifrada basada en WebAssembly.

## El Gatillo Secreto
Para acceder al chat oculto:
1. Abre la aplicación (el juego de figuras).
2. En la esquina inferior derecha verás un texto muy discreto que dice `v1.0.3`.
3. Haz clic o toca ese texto **5 veces seguidas en menos de 2 segundos**.
4. La interfaz del chat se deslizará hacia arriba.

## Entorno de Desarrollo (Dev Container)
Este proyecto está configurado para ejecutarse dentro de un Dev Container (Node.js 20).

### Comandos de inicio
Una vez que el Dev Container esté en funcionamiento, las dependencias se instalarán automáticamente. Si necesitas instalarlas manualmente:
```bash
npm install
```

Para iniciar el servidor de desarrollo:
```bash
npm run dev
```

Para compilar para producción:
```bash
npm run build
```

## Integración con WebAssembly (Rust)
El proyecto está preparado con `vite-plugin-wasm` y `vite-plugin-top-level-await` para soportar módulos Wasm generados por tu backend en Rust (ej. usando `wasm-pack build --target web`).

### Dónde colocar los archivos Wasm
1. Genera tu paquete wasm desde tu proyecto de Rust.
2. Copia la carpeta `pkg` (que contiene los archivos `.js`, `.wasm` y `.d.ts`) y pégala en el directorio raíz de este proyecto (al mismo nivel que `package.json`).
3. Modifica el archivo `src/services/crypto.js`:
   - Elimina la lógica mock.
   - Descomenta la línea de importación: `import { encrypt_message, decrypt_message } from '../../pkg/libanomy';`

### Inyección de la clave
La aplicación lee el hash de la URL al cargar. Si proporcionas una URL como:
`http://localhost:5173/#match=TU_CLAVE_BASE64_AQUI`
La clave se guardará en memoria (SessionStorage) y el hash desaparecerá de la barra de direcciones para no levantar sospechas.
