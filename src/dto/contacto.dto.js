export function toCrearContactoRequest(body, idUsuario = null) {
  return {
    nombre: String(body?.nombre ?? '').trim(),
    email: String(body?.email ?? '').trim(),
    telefono: body?.telefono ? String(body.telefono).trim() : undefined,
    tipoConsulta: body?.tipoConsulta,
    mensaje: String(body?.mensaje ?? '').trim(),
    idUsuario,
  };
}

export function toContactoResponse(contacto) {
  if (!contacto) return null;
  return {
    id: Number(contacto.id_contacto),
    idUsuario: contacto.id_usuario === null ? null : Number(contacto.id_usuario),
    nombre: contacto.nombre,
    email: contacto.email,
    telefono: contacto.telefono,
    tipoConsulta: contacto.tipo_consulta,
    mensaje: contacto.mensaje,
    fechaEnvio: contacto.fecha_envio,
    estado: contacto.estado,
  };
}
