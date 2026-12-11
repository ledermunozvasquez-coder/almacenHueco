// Prueba de humo del frontend con Chrome headless (CDP) + API sin MySQL.
// Uso (desde FRONTEND): node docs/herramientas/prueba-humo-ui.js . ../backend docs/capturas
// Requiere Google Chrome instalado (ruta CHROME o la ruta por defecto de Windows) y backend con npm ci.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const [FRONT, BACK, CAPTURAS] = process.argv.slice(2).map((ruta) => path.resolve(ruta));
const PUERTO_WEB = 5510;
const PUERTO_DEBUG = 9333;
const SECRETO = 'x'.repeat(40);
const jwt = require(path.join(BACK, 'node_modules', 'jsonwebtoken'));
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg' };

const web = http.createServer((req, res) => {
  const ruta = path.join(FRONT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(ruta, (error, datos) => {
    if (error) { res.writeHead(404); res.end('no'); return; }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(ruta)] || 'application/octet-stream' });
    res.end(datos);
  });
}).listen(PUERTO_WEB);

const api = spawn(process.execPath, [path.join(__dirname, 'servidor-api-sin-bd.js'), BACK], {
  env: { ...process.env, CORS_ORIGIN: `http://localhost:${PUERTO_WEB}`, NODE_ENV: 'development' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
const perfil = path.join(require('os').tmpdir(), 'fashion-core-chrome-perfil');
const chrome = spawn(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PUERTO_DEBUG}`, `--user-data-dir=${perfil}`, '--no-first-run', '--disable-gpu', 'about:blank',
], { stdio: 'ignore' });

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
async function json(url) {
  for (let i = 0; i < 50; i += 1) {
    try { return await (await fetch(url)).json(); } catch { await esperar(200); }
  }
  throw new Error(`sin respuesta ${url}`);
}

function token(rol, secreto = SECRETO) {
  return jwt.sign({ sub: '1', rol, jti: `prueba-${rol}` }, secreto, { algorithm: 'HS256', expiresIn: '1h' });
}

async function main() {
  await json('http://localhost:3999/api/v1/health').catch(() => null); // espera a que la API escuche
  const destino = (await json(`http://127.0.0.1:${PUERTO_DEBUG}/json/list`)).find((t) => t.type === 'page');
  const ws = new WebSocket(destino.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const pendientes = new Map(); const eventos = [];
  ws.addEventListener('message', (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pendientes.has(msg.id)) { pendientes.get(msg.id)(msg); pendientes.delete(msg.id); } else eventos.push(msg);
  });
  const cdp = (method, params = {}) => new Promise((resolver) => { id += 1; pendientes.set(id, resolver); ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Log.enable');

  const escenarios = [
    { nombre: 'acceso-login', url: 'src/pages/acceso/login.html' },
    { nombre: 'acceso-login-error-servidor', url: 'src/pages/acceso/login.html', accion: 'login' },
    { nombre: 'acceso-registro', url: 'src/pages/acceso/registro.html' },
    { nombre: 'acceso-registro-validacion', url: 'src/pages/acceso/registro.html', accion: 'registro-incompleto' },
    { nombre: 'acceso-recuperar', url: 'src/pages/acceso/recuperar.html' },
    { nombre: 'acceso-restablecer', url: 'src/pages/acceso/restablecer.html?token=abc' },
    { nombre: 'sin-sesion-redirige', url: 'src/pages/usuarios/usuarios.html' },
    { nombre: 'catalogo-publico', url: 'src/pages/catalogo/catalogo.html' },
    { nombre: 'roles', url: 'src/pages/roles/roles.html', rol: 'Administrador' },
    { nombre: 'usuarios', url: 'src/pages/usuarios/usuarios.html', rol: 'Administrador' },
    { nombre: 'usuarios-403-vendedor', url: 'src/pages/usuarios/usuarios.html', rol: 'Vendedor' },
    { nombre: 'perfil', url: 'src/pages/perfil/perfil.html', rol: 'Vendedor' },
    { nombre: 'categorias', url: 'src/pages/categorias/categorias.html', rol: 'Administrador' },
    { nombre: 'productos', url: 'src/pages/productos/productos.html', rol: 'Administrador' },
    { nombre: 'proveedores', url: 'src/pages/proveedores/proveedores.html', rol: 'Vendedor' },
    { nombre: 'compras', url: 'src/pages/compras/compras.html', rol: 'Administrador' },
    { nombre: 'clientes', url: 'src/pages/clientes/clientes.html', rol: 'Vendedor' },
    { nombre: 'pedidos', url: 'src/pages/pedidos/pedidos.html', rol: 'Vendedor' },
    { nombre: 'pedidos-cliente', url: 'src/pages/pedidos/pedidos.html', rol: 'Cliente' },
    { nombre: 'creditos', url: 'src/pages/creditos/creditos.html', rol: 'Administrador' },
    { nombre: 'ventas', url: 'src/pages/ventas/ventas.html', rol: 'Vendedor' },
    { nombre: 'desempeno', url: 'src/pages/desempeno/desempeno.html', rol: 'Administrador' },
    { nombre: 'envios', url: 'src/pages/envios/envios.html?pedido=7', rol: 'Vendedor' },
    { nombre: 'envios-validacion', url: 'src/pages/envios/envios.html', rol: 'Vendedor', accion: 'cotizar-vacio' },
    { nombre: 'clientes-formulario-validacion', url: 'src/pages/clientes/clientes.html', rol: 'Vendedor', accion: 'dialogo-vacio' },
    { nombre: 'proveedores-formulario-api-422', url: 'src/pages/proveedores/proveedores.html', rol: 'Administrador', accion: 'proveedor-invalido' },
    { nombre: 'token-invalido-401', url: 'src/pages/ventas/ventas.html', rol: 'Vendedor', tokenMalo: true },
    { nombre: 'productos-movil', url: 'src/pages/productos/productos.html', rol: 'Administrador', movil: true },
    { nombre: 'catalogo-movil', url: 'src/pages/catalogo/catalogo.html', movil: true },
    { nombre: 'login-movil', url: 'src/pages/acceso/login.html', movil: true },
  ];

  let scriptId = null;
  const resumen = [];
  fs.mkdirSync(CAPTURAS, { recursive: true });
  for (const e of escenarios) {
    if (scriptId) await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: scriptId });
    const sesion = e.rol ? JSON.stringify({ token: token(e.rol, e.tokenMalo ? 'otro-secreto-'.repeat(4) : SECRETO), usuario: { id_usuario: 1, nombre: 'Usuario', apellido: 'Prueba', rol: e.rol, correo: 'prueba@local' } }) : null;
    const inicial = `window.FASHION_CORE_CONFIG = { API_URL: 'http://localhost:3999/api/v1' };
      if (location.port === '${PUERTO_WEB}') { ${sesion ? `sessionStorage.setItem('fashion-core.sesion', ${JSON.stringify(sesion)});` : "if (!sessionStorage.getItem('fashion-core.sesion-fija')) sessionStorage.removeItem('fashion-core.sesion');"} }`;
    scriptId = (await cdp('Page.addScriptToEvaluateOnNewDocument', { source: inicial })).result.identifier;
    await cdp('Emulation.setDeviceMetricsOverride', e.movil
      ? { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }
      : { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
    eventos.length = 0;
    await cdp('Page.navigate', { url: `http://localhost:${PUERTO_WEB}/${e.url}` });
    await esperar(2500);
    if (e.accion === 'login') {
      await cdp('Runtime.evaluate', { expression: `(() => { const f = document.querySelector('[data-formulario-login]'); f.correo.value = 'clara.benavidez12@gmail.com'; f.contrasena.value = 'admin123'; f.requestSubmit(); })()` });
      await esperar(1500);
    } else if (e.accion === 'registro-incompleto') {
      await cdp('Runtime.evaluate', { expression: `(() => { const f = document.querySelector('[data-formulario-registro]'); f.nombre.value = 'Ana'; f.contrasena.value = 'Clave123!'; f.confirmar_contrasena.value = 'Otra123!'; f.requestSubmit(); })()` });
      await esperar(800);
    } else if (e.accion === 'dialogo-vacio') {
      await cdp('Runtime.evaluate', { expression: `(() => { document.querySelector('[data-accion="nuevo"]').click(); })()` });
      await esperar(500);
      await cdp('Runtime.evaluate', { expression: `(() => { const f = document.querySelector('#dialogo-cliente form'); f.tipo_cliente.value = 'mayorista'; f.nombre_contacto.value = 'Ana'; f.apellido.value = 'Ruiz'; f.numero_documento.value = '123456'; f.telefono.value = '3001234567'; f.direccion.value = 'Calle 1'; f.ciudad.value = 'Medellín'; f.acepta_tratamiento_datos.checked = true; f.requestSubmit(); })()` });
      await esperar(800);
    } else if (e.accion === 'proveedor-invalido') {
      await cdp('Runtime.evaluate', { expression: `(() => { document.querySelector('[data-accion="nuevo"]').click(); const f = document.querySelector('#dialogo-proveedor form'); f.querySelectorAll('[required]').forEach((c) => c.removeAttribute('required')); f.querySelectorAll('[minlength]').forEach((c) => c.removeAttribute('minlength')); f.nit.value = '1'; f.correo.value = 'compras@proveedor.com'; f.requestSubmit(); })()` });
      await esperar(1500);
    } else if (e.accion === 'cotizar-vacio') {
      await cdp('Runtime.evaluate', { expression: `(() => { const f = document.querySelector('[data-formulario-cotizar]'); f.origen.value = 'Me'; f.destino.value = 'Calle 10 # 20-30, Envigado'; document.querySelector('[name=origen]').removeAttribute('minlength'); f.requestSubmit(); })()` });
      await esperar(1500);
    }
    const evaluado = await cdp('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => ({
        url: location.pathname + location.search,
        titulo: document.title,
        slot: document.querySelector('[data-slot="contenido"]')?.children.length ?? 0,
        estados: [...document.querySelectorAll('[data-estado]')].filter((b) => !b.hidden && b.offsetParent !== null).map((b) => b.dataset.estado + ': ' + b.textContent.trim().slice(0, 90)),
        alertas: [...document.querySelectorAll('[data-alerta], [data-alerta-global], [data-acceso-denegado]')].filter((a) => !a.hidden).map((a) => a.textContent.trim().replace(/\\s+/g, ' ').slice(0, 140)),
        tokenEnDom: document.documentElement.outerHTML.includes('eyJ'),
      }))()`,
    });
    const errores = eventos.filter((m) => m.method === 'Runtime.exceptionThrown' || (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/Failed to load resource/.test(m.params.entry.text)) || (m.method === 'Runtime.consoleAPICalled'))
      .map((m) => m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || m.params.entry?.text || JSON.stringify(m.params.args?.map((a) => a.value)));
    const captura = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    fs.writeFileSync(path.join(CAPTURAS, `${e.nombre}.png`), Buffer.from(captura.result.data, 'base64'));
    resumen.push({ escenario: e.nombre, ...evaluado.result.result.value, errores });
  }
  console.log(JSON.stringify(resumen, null, 1));
  ws.close();
}

main().catch((error) => { console.error('FALLO', error); process.exitCode = 1; }).finally(() => {
  web.close(); api.kill(); chrome.kill();
});
