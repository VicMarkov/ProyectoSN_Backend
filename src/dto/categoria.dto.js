export function toCrearCategoriaRequest(body) {
  return {
    nombre: String(body?.nombre ?? '').trim(),
    descripcion: body?.descripcion ? String(body.descripcion).trim() : null,
  };
}

export function toActualizarCategoriaRequest(body) {
  return toCrearCategoriaRequest(body);
}

export function toEstadoCategoriaRequest(body) {
  return { activo: body?.activo };
}

export function toCategoriaResponse(categoria) {
  if (!categoria) return null;
  return {
    id: Number(categoria.id_categoria),
    nombre: categoria.nombre,
    descripcion: categoria.descripcion ?? null,
    activo: Boolean(categoria.activo),
    productos: categoria.productos !== undefined ? Number(categoria.productos) : undefined,
  };
}
