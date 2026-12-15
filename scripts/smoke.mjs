// Casos de prueba reales de la API (GuÃ­a de planificaciÃ³n, paso 8).
// Reinicia la BD con su semilla, ejecuta los casos contra el servidor
// corriendo en localhost:3000 y guarda el registro en docs/evidencias/.
// Uso: npm run pruebas:api   (requiere db:start y npm start en otras terminales)
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import jwt from 'jsonwebtoken';
import pg from 'pg';

const BASE = `http://localhost:${process.env.PORT || 3000}`;
const resultados = [];

const evaluar = (grupo, descripcion, esperado, obtenido) => {
  const ok = String(esperado) === String(obtenido);
  resultados.push({ grupo, descripcion, esperado, obtenido, ok });
  return ok;
};

const peticion = async (metodo, ruta, { cuerpo, token, cabeceras } = {}) => {
  const encabezados = { 'Content-Type': 'application/json', ...(cabeceras || {}) };
  if (token) encabezados.Authorization = `Bearer ${token}`;
  const respuesta = await fetch(BASE + ruta, {
    method: metodo,
    headers: encabezados,
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  let datos = null;
  try {
    datos = await respuesta.json();
  } catch {
    datos = null;
  }
  return { status: respuesta.status, datos, cabeceras: respuesta.headers };
};

const reiniciarBase = async () => {
  const cliente = new pg.Client({
    host: process.env.PGHOST,
    port: Number(process.env.PGPORT),
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    database: process.env.PGDATABASE,
  });
  await cliente.connect();
  await cliente.query('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
  await cliente.query(fs.readFileSync('db/schema.sql', 'utf8'));
  await cliente.query(fs.readFileSync('db/seed.sql', 'utf8'));
  await cliente.end();
};

const main = async () => {
  console.log('[pruebas] reiniciando base con semilla...');
  await reiniciarBase();

  const doc = path.join('docs', 'openapi.yaml');
  if (!fs.existsSync(doc)) throw new Error('falta docs/openapi.yaml');

  // ---- A. DocumentaciÃ³n viva ----
  let r = await peticion('GET', '/api/docs/');
  evaluar('DocumentaciÃ³n', 'Swagger UI responde en GET /api/docs/', 200, r.status);

  // ---- B. CatÃ¡logo pÃºblico ----
  r = await peticion('GET', '/api/productos');
  evaluar('CatÃ¡logo', 'GET /api/productos lista productos', 200, r.status);
  evaluar('CatÃ¡logo', 'El catÃ¡logo sembrado tiene 51 productos', 51, r.datos?.paginacion?.total);

  r = await peticion('GET', '/api/productos?categoria=Bater%C3%ADas&limite=50');
  evaluar('CatÃ¡logo', 'Filtro por categorÃ­a devuelve 5 baterÃ­as', 5, r.datos?.productos?.length);

  r = await peticion('GET', '/api/productos?q=yamaha&limite=50');
  evaluar('CatÃ¡logo', 'BÃºsqueda por nombre/marca/modelo responde 200', 200, r.status);

  r = await peticion('GET', '/api/productos/categorias');
  evaluar('CatÃ¡logo', 'GET /api/productos/categorias devuelve 10 categorÃ­as', 10, r.datos?.categorias?.length);

  r = await peticion('GET', '/api/productos/9999');
  evaluar('CatÃ¡logo', 'Producto inexistente responde 404', 404, r.status);

  r = await peticion('GET', '/api/productos/abc');
  evaluar('CatÃ¡logo', 'Identificador no numÃ©rico responde 400', 400, r.status);

  // ---- C. Registro ----
  const cuenta = {
    nombre: 'MarÃ­a PÃ©rez',
    email: 'maria@ejemplo.cl',
    password: 'clave12345',
    telefono: '+56 9 4444 4444',
  };
  r = await peticion('POST', '/api/auth/register', { cuerpo: cuenta });
  evaluar('Registro', 'Registro vÃ¡lido responde 201', 201, r.status);
  evaluar('Registro', 'El rol asignado por el servidor es Cliente', 'Cliente', r.datos?.usuario?.rol);

  r = await peticion('POST', '/api/auth/register', { cuerpo: cuenta });
  evaluar('Registro', 'Email ya registrado responde 409', 409, r.status);

  r = await peticion('POST', '/api/auth/register', {
    cuerpo: { ...cuenta, email: 'otro@ejemplo.cl', password: '123' },
  });
  evaluar('Registro', 'ContraseÃ±a corta rechazada con 400', 400, r.status);

  // ---- D. Login y JWT ----
  r = await peticion('POST', '/api/auth/login', {
    cuerpo: { email: 'demo@sonidovivo.cl', password: 'demo123' },
  });
  evaluar('Login', 'Credenciales vÃ¡lidas responden 200 con token', 200, r.status);
  const tokenCliente = r.datos?.token;
  evaluar('Login', 'La respuesta incluye el token y su vencimiento', true, Boolean(tokenCliente && r.datos?.expiraEn));

  const rPasswordMala = await peticion('POST', '/api/auth/login', {
    cuerpo: { email: 'demo@sonidovivo.cl', password: 'incorrecta' },
  });
  evaluar('Login', 'ContraseÃ±a incorrecta responde 401', 401, rPasswordMala.status);

  const rEmailInexistente = await peticion('POST', '/api/auth/login', {
    cuerpo: { email: 'nadie@ejemplo.cl', password: 'incorrecta' },
  });
  evaluar('Login', 'Email inexistente responde 401', 401, rEmailInexistente.status);
  evaluar('Login', 'Mismo mensaje genÃ©rico no revela si el email existe', true,
    rPasswordMala.datos?.error === rEmailInexistente.datos?.error);

  r = await peticion('POST', '/api/auth/login', {
    cuerpo: { email: 'no-es-correo', password: 'demo123' },
  });
  evaluar('Login', 'Email con formato invÃ¡lido responde 400', 400, r.status);

  r = await peticion('GET', '/api/auth/me', { token: tokenCliente });
  evaluar('SesiÃ³n', 'GET /api/auth/me con token vÃ¡lido responde 200', 200, r.status);
  evaluar('SesiÃ³n', 'El usuario de la sesiÃ³n es Cliente Demo', 'demo@sonidovivo.cl', r.datos?.usuario?.email);

  r = await peticion('GET', '/api/auth/me');
  evaluar('SesiÃ³n', 'PeticiÃ³n sin token responde 401', 401, r.status);

  const tokenAlterado = tokenCliente.slice(0, -1) + (tokenCliente.slice(-1) === 'x' ? 'y' : 'x');
  r = await peticion('GET', '/api/auth/me', { token: tokenAlterado });
  evaluar('SesiÃ³n', 'Token alterado (firma invÃ¡lida) responde 401', 401, r.status);

  const tokenVencido = jwt.sign(
    { sub: '3', email: 'demo@sonidovivo.cl', nombre: 'Cliente Demo', rol: 'Cliente' },
    process.env.JWT_SECRET,
    { expiresIn: '1ms', issuer: 'sonido-vivo', audience: 'sonido-vivo-api' }
  );
  await new Promise((resolucion) => setTimeout(resolucion, 50));
  r = await peticion('GET', '/api/auth/me', { token: tokenVencido });
  evaluar('SesiÃ³n', 'Token expirado responde 401', 401, r.status);

  const datosToken = { sub: '3', email: 'demo@sonidovivo.cl', nombre: 'Cliente Demo', rol: 'Cliente' };

  const tokenEmisorIncorrecto = jwt.sign(datosToken, process.env.JWT_SECRET, {
    expiresIn: '10m',
    issuer: 'otro-emisor',
    audience: 'sonido-vivo-api',
  });
  r = await peticion('GET', '/api/auth/me', { token: tokenEmisorIncorrecto });
  evaluar('SesiÃ³n', 'Token con emisor (iss) incorrecto responde 401', 401, r.status);

  const tokenSinDestino = jwt.sign(datosToken, process.env.JWT_SECRET, {
    expiresIn: '10m',
    issuer: 'sonido-vivo',
  });
  r = await peticion('GET', '/api/auth/me', { token: tokenSinDestino });
  evaluar('SesiÃ³n', 'Token sin destinatario (aud) responde 401', 401, r.status);

  const codificar = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
  const tokenAlgoritmoNone = `${codificar({ alg: 'none', typ: 'JWT' })}.${codificar({
    ...datosToken,
    iss: 'sonido-vivo',
    aud: 'sonido-vivo-api',
  })}.`;
  r = await peticion('GET', '/api/auth/me', { token: tokenAlgoritmoNone });
  evaluar('SesiÃ³n', 'Token con algoritmo "none" rechazado con 401', 401, r.status);

  r = await peticion('POST', '/api/auth/login', {
    cuerpo: { email: 'maria@ejemplo.cl', password: 'clave12345' },
  });
  evaluar('Registro', 'La cuenta reciÃ©n creada puede iniciar sesiÃ³n', 200, r.status);

  // ---- E. Roles y stock ----
  r = await peticion('PUT', '/api/productos/1/stock', {
    cuerpo: { tipo: 'ENTRADA', cantidad: 1 },
  });
  evaluar('Stock', 'PUT stock sin token responde 401', 401, r.status);

  r = await peticion('PUT', '/api/productos/1/stock', {
    token: tokenCliente,
    cuerpo: { tipo: 'ENTRADA', cantidad: 1 },
  });
  evaluar('Stock', 'Cliente sin rol vendedor responde 403', 403, r.status);

  const rVendedor = await peticion('POST', '/api/auth/login', {
    cuerpo: { email: 'vendedor@sonidovivo.cl', password: 'demo123' },
  });
  const tokenVendedor = rVendedor.datos?.token;

  const clienteDb = new pg.Client({
    host: process.env.PGHOST,
    port: Number(process.env.PGPORT),
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    database: process.env.PGDATABASE,
  });
  await clienteDb.connect();
  const idGa001 = await clienteDb.query(`SELECT id_producto FROM producto WHERE sku = 'GA001'`);
  const productoPrueba = idGa001.rows[0].id_producto;

  r = await peticion('GET', `/api/productos/${productoPrueba}`);
  const stockInicial = r.datos?.producto?.stock;

  r = await peticion('PUT', `/api/productos/${productoPrueba}/stock`, {
    token: tokenVendedor,
    cuerpo: { tipo: 'SALIDA', cantidad: 2, motivo: 'Venta en tienda' },
  });
  evaluar('Stock', 'Vendedor ajusta stock GA001 (SALIDA 2) con 200', 200, r.status);
  evaluar('Stock', 'El stock resultante es el anterior menos 2', stockInicial - 2, r.datos?.movimiento?.stockResultante);

  r = await peticion('PUT', `/api/productos/${productoPrueba}/stock`, {
    token: tokenVendedor,
    cuerpo: { tipo: 'SALIDA', cantidad: 9999 },
  });
  evaluar('Stock', 'SALIDA mayor que el stock responde 409 (conflicto de negocio)', 409, r.status);

  r = await peticion('PUT', `/api/productos/${productoPrueba}/stock`, {
    token: tokenVendedor,
    cuerpo: { tipo: 'SALIDA', cantidad: 0 },
  });
  evaluar('Stock', 'cantidad = 0 rechazada con 400', 400, r.status);

  const movimientos = await clienteDb.query(
    'SELECT count(*)::int AS total FROM movimiento_stock WHERE id_producto = $1',
    [productoPrueba]
  );
  await clienteDb.end();
  evaluar('Stock', 'El ajuste quedÃ³ registrado en movimiento_stock (auditorÃ­a)', 1, movimientos.rows[0].total);

  // ---- E2. CategorÃ­as administrables ----
  r = await peticion('GET', '/api/productos/categorias/admin', { token: tokenVendedor });
  evaluar('CategorÃ­as', 'Vendedor no puede listar categorÃ­as administrativas (403)', 403, r.status);

  const rAdmin = await peticion('POST', '/api/auth/login', {
    cuerpo: { email: 'admin@sonidovivo.cl', password: 'demo123' },
  });
  const tokenAdmin = rAdmin.datos?.token;

  r = await peticion('GET', '/api/productos/categorias/admin', { token: tokenAdmin });
  evaluar('CategorÃ­as', 'Administrador lista categorÃ­as, incluidas inactivas', 200, r.status);

  r = await peticion('POST', '/api/productos/categorias', {
    token: tokenCliente,
    cuerpo: { nombre: 'CategorÃ­a sin permisos' },
  });
  evaluar('CategorÃ­as', 'Cliente no puede crear categorÃ­as (403)', 403, r.status);

  const nombreCategoria = `CategorÃ­a EFT ${Date.now()}`;
  r = await peticion('POST', '/api/productos/categorias', {
    token: tokenAdmin,
    cuerpo: { nombre: nombreCategoria, descripcion: 'Creada por la prueba automatizada' },
  });
  evaluar('CategorÃ­as', 'Administrador crea una categorÃ­a (201)', 201, r.status);
  const idCategoria = r.datos?.categoria?.id;

  r = await peticion('POST', '/api/productos/categorias', {
    token: tokenAdmin,
    cuerpo: { nombre: nombreCategoria },
  });
  evaluar('CategorÃ­as', 'Nombre de categorÃ­a duplicado responde 409', 409, r.status);

  r = await peticion('PUT', `/api/productos/categorias/${idCategoria}`, {
    token: tokenAdmin,
    cuerpo: { nombre: `${nombreCategoria} editada`, descripcion: 'Actualizada' },
  });
  evaluar('CategorÃ­as', 'Administrador actualiza la categorÃ­a (200)', 200, r.status);

  r = await peticion('DELETE', `/api/productos/categorias/${idCategoria}`, { token: tokenAdmin });
  evaluar('CategorÃ­as', 'Desactivar categorÃ­a sin productos responde 200', 200, r.status);

  r = await peticion('DELETE', `/api/productos/categorias/${idCategoria}`, { token: tokenAdmin });
  evaluar('CategorÃ­as', 'Desactivar una categorÃ­a ya inactiva responde 409', 409, r.status);

  r = await peticion('PATCH', `/api/productos/categorias/${idCategoria}/estado`, {
    token: tokenAdmin,
    cuerpo: { activo: true },
  });
  evaluar('CategorÃ­as', 'Reactivar categorÃ­a responde 200', 200, r.status);

  r = await peticion('DELETE', '/api/productos/categorias/1', { token: tokenAdmin });
  evaluar('CategorÃ­as', 'No se puede desactivar una categorÃ­a con productos activos', 409, r.status);

  // ---- E3. Productos destacados y stock crÃ­tico ----
  r = await peticion('GET', '/api/productos/destacados?limite=10');
  evaluar('Productos', 'GET /api/productos/destacados responde 200', 200, r.status);
  evaluar('Productos', 'La semilla tiene 4 productos destacados', 4, r.datos?.productos?.length);

  r = await peticion('GET', '/api/productos/criticos', { token: tokenCliente });
  evaluar('Productos', 'Cliente no puede consultar stock crÃ­tico (403)', 403, r.status);

  r = await peticion('GET', '/api/productos/criticos', { token: tokenAdmin });
  evaluar('Productos', 'Administrador consulta productos con stock crÃ­tico', 200, r.status);

  // ---- E4. Perfil y contraseÃ±a ----
  const rLoginMaria = await peticion('POST', '/api/auth/login', {
    cuerpo: { email: 'maria@ejemplo.cl', password: 'clave12345' },
  });
  const tokenMaria = rLoginMaria.datos?.token;

  r = await peticion('PUT', '/api/auth/me', {
    token: tokenMaria,
    cuerpo: { nombre: 'MarÃ­a PÃ©rez Actualizada', email: 'maria@ejemplo.cl', telefono: '+56 9 5555 5555' },
  });
  evaluar('Perfil', 'Actualizar perfil responde 200', 200, r.status);
  evaluar('Perfil', 'El perfil devuelve el nombre actualizado', 'MarÃ­a PÃ©rez Actualizada', r.datos?.usuario?.nombre);

  r = await peticion('PATCH', '/api/auth/me/password', {
    token: tokenMaria,
    cuerpo: { passwordActual: 'incorrecta', passwordNueva: 'claveNueva123' },
  });
  evaluar('Perfil', 'Cambio de contraseÃ±a con actual incorrecta responde 400', 400, r.status);

  r = await peticion('PATCH', '/api/auth/me/password', {
    token: tokenMaria,
    cuerpo: { passwordActual: 'clave12345', passwordNueva: 'claveNueva123' },
  });
  evaluar('Perfil', 'Cambio de contraseÃ±a vÃ¡lido responde 200', 200, r.status);

  r = await peticion('POST', '/api/auth/login', {
    cuerpo: { email: 'maria@ejemplo.cl', password: 'claveNueva123' },
  });
  evaluar('Perfil', 'La nueva contraseÃ±a permite iniciar sesiÃ³n', 200, r.status);

  // ---- E5. Pedidos y seguimiento ----
  const pedidoDomicilio = {
    items: [{ idProducto: productoPrueba, cantidad: 1 }],
    tipoEntrega: 'DOMICILIO',
    nombreContacto: 'Cliente Demo',
    emailContacto: 'demo@sonidovivo.cl',
    telefonoContacto: '+56 9 1111 2222',
    direccionDespacho: 'Av. Siempre Viva 123, Santiago',
  };

  r = await peticion('POST', '/api/pedidos', { cuerpo: pedidoDomicilio });
  evaluar('Pedidos', 'Crear pedido sin token responde 401', 401, r.status);

  r = await peticion('POST', '/api/pedidos', { token: tokenCliente, cuerpo: pedidoDomicilio });
  evaluar('Pedidos', 'Cliente crea pedido a domicilio (201)', 201, r.status);
  const idPedido = r.datos?.pedido?.id;
  evaluar('Pedidos', 'El pedido inicia en EN_PREPARACION', 'EN_PREPARACION', r.datos?.pedido?.estado);
  evaluar(
    'Pedidos',
    'El total incluye el costo de despacho de 4990',
    Number(r.datos?.pedido?.subtotal) + 4990,
    r.datos?.pedido?.total
  );
  evaluar('Pedidos', 'El seguimiento aÃºn no existe antes de despachar', null, r.datos?.pedido?.codigoSeguimiento);

  r = await peticion('GET', '/api/pedidos?limite=100', { token: tokenCliente });
  evaluar('Pedidos', 'Cliente lista sus pedidos', 200, r.status);
  evaluar(
    'Pedidos',
    'El listado del cliente solo contiene pedidos propios',
    true,
    r.datos?.pedidos?.every((p) => p.idUsuario === 3)
  );

  r = await peticion('GET', `/api/pedidos/${idPedido}`, { token: tokenMaria });
  evaluar('Pedidos', 'Otro cliente no puede ver el pedido (403)', 403, r.status);

  r = await peticion('GET', '/api/pedidos?limite=100', { token: tokenVendedor });
  evaluar('Pedidos', 'Vendedor lista todos los pedidos', 200, r.status);

  r = await peticion('GET', `/api/pedidos?limite=100&idUsuario=3`, { token: tokenAdmin });
  evaluar('Pedidos', 'Administrador filtra pedidos por cliente', 200, r.status);
  evaluar(
    'Pedidos',
    'El filtro idUsuario devuelve solo pedidos del cliente 3',
    true,
    r.datos?.pedidos?.every((p) => p.idUsuario === 3)
  );

  r = await peticion('PATCH', `/api/pedidos/${idPedido}/estado`, {
    token: tokenCliente,
    cuerpo: { estado: 'DESPACHADO' },
  });
  evaluar('Pedidos', 'Cliente no puede cambiar el estado (403)', 403, r.status);

  r = await peticion('PATCH', `/api/pedidos/${idPedido}/estado`, {
    token: tokenVendedor,
    cuerpo: { estado: 'DESPACHADO', observacion: 'Despachado por la prueba automatizada' },
  });
  evaluar('Pedidos', 'Vendedor despacha el pedido (200)', 200, r.status);
  evaluar(
    'Pedidos',
    'Al despachar a domicilio se genera el cÃ³digo de seguimiento',
    true,
    /^SVX-/.test(String(r.datos?.pedido?.codigoSeguimiento || ''))
  );

  r = await peticion('PATCH', `/api/pedidos/${idPedido}/estado`, {
    token: tokenVendedor,
    cuerpo: { estado: 'DESPACHADO' },
  });
  evaluar('Pedidos', 'Repetir el mismo estado responde 409', 409, r.status);

  r = await peticion('PATCH', `/api/pedidos/${idPedido}/estado`, {
    token: tokenVendedor,
    cuerpo: { estado: 'ENTREGADO' },
  });
  evaluar('Pedidos', 'Vendedor marca el pedido como ENTREGADO (200)', 200, r.status);

  r = await peticion('PATCH', `/api/pedidos/${idPedido}/estado`, {
    token: tokenVendedor,
    cuerpo: { estado: 'EN_PREPARACION' },
  });
  evaluar('Pedidos', 'TransiciÃ³n invÃ¡lida desde ENTREGADO responde 409', 409, r.status);

  // ---- E6. Reportes ----
  r = await peticion('GET', '/api/reportes/resumen', { token: tokenCliente });
  evaluar('Reportes', 'Cliente no puede consultar reportes (403)', 403, r.status);

  r = await peticion('GET', '/api/reportes/resumen', { token: tokenAdmin });
  evaluar('Reportes', 'Administrador obtiene el resumen (200)', 200, r.status);
  evaluar('Reportes', 'El resumen incluye ventas totales', true, typeof r.datos?.resumen?.ventasTotales === 'number');

  r = await peticion('GET', '/api/reportes/ventas', { token: tokenAdmin });
  evaluar('Reportes', 'Administrador obtiene el reporte de ventas (200)', 200, r.status);
  evaluar('Reportes', 'El reporte incluye el perÃ­odo consultado', true, Boolean(r.datos?.reporte?.desde && r.datos?.reporte?.hasta));

  r = await peticion('GET', '/api/reportes/ventas?desde=2026-12-31&hasta=2026-01-01', { token: tokenAdmin });
  evaluar('Reportes', 'Rango de fechas invertido responde 400', 400, r.status);

  // ---- F. Manejo general de errores y CORS ----
  r = await peticion('GET', '/api/ruta-que-no-existe');
  evaluar('General', 'Ruta inexistente responde 404 en JSON', 404, r.status);
  evaluar('General', 'El cuerpo del 404 es JSON con mensaje', 'La ruta solicitada no existe.', r.datos?.error);

  r = await peticion('OPTIONS', '/api/productos', {
    cabeceras: { Origin: 'http://localhost:5173', 'Access-Control-Request-Method': 'GET' },
  });
  evaluar('CORS', 'Preflight desde el origen del frontend (localhost:5173) es aceptado', true,
    r.cabeceras.get('access-control-allow-origin') === 'http://localhost:5173');

  // ---- Registro de evidencia ----
  const ahora = new Date();
  const fecha = ahora.toLocaleString('es-CL', { hour12: false });
  const fallos = resultados.filter((x) => !x.ok);
  const lineas = [];
  lineas.push('Casos de prueba de la API Sonido Vivo - evidencia de ejecuciÃ³n');
  lineas.push(`Fecha: ${fecha}`);
  lineas.push(`Servidor: ${BASE}  (Swagger UI: ${BASE}/api/docs)`);
  lineas.push(`BD reiniciada con db/schema.sql + db/seed.sql antes de ejecutar.`);
  lineas.push('');
  lineas.push('GRUPO        CASO                                                        ESPERADO  OBTENIDO  RESULTADO');
  lineas.push('---------------------------------------------------------------------------------------------------');
  for (const x of resultados) {
    lineas.push(
      `${x.grupo.padEnd(12)} ${x.descripcion.padEnd(58)} ${String(x.esperado).padEnd(9)}  ${String(x.obtenido).padEnd(9)}  ${x.ok ? 'OK' : 'FALLA'}`
    );
  }
  lineas.push('');
  lineas.push(`Total: ${resultados.length} casos | OK: ${resultados.length - fallos.length} | Fallas: ${fallos.length}`);

  fs.mkdirSync(path.join('docs', 'evidencias'), { recursive: true });
  fs.writeFileSync(path.join('docs', 'evidencias', 'casos-prueba-api.txt'), lineas.join('\r\n'), 'utf8');

  for (const x of resultados) {
    console.log(`${x.ok ? '  OK ' : 'FALLA'} [${x.grupo}] ${x.descripcion} â†’ esperado ${x.esperado}, obtenido ${x.obtenido}`);
  }
  console.log(`\nTotal: ${resultados.length} casos | OK: ${resultados.length - fallos.length} | Fallas: ${fallos.length}`);
  console.log('Evidencia guardada en docs/evidencias/casos-prueba-api.txt');
  if (fallos.length > 0) process.exit(1);
};

main().catch((error) => {
  console.error('[pruebas] error:', error.message);
  process.exit(1);
});

