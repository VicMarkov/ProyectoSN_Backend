import { query } from '../config/db.js';

export const crear = async ({ nombre, email, telefono, tipoConsulta, mensaje, idUsuario }) => {
  const { rows } = await query(
    `INSERT INTO contacto_mensaje
        (id_usuario, nombre, email, telefono, tipo_consulta, mensaje)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id_contacto, id_usuario, nombre, email, telefono, tipo_consulta,
               mensaje, fecha_envio, estado`,
    [idUsuario || null, nombre, email, telefono || null, tipoConsulta, mensaje]
  );
  return rows[0];
};

export const listar = async ({ estado, pagina, limite }) => {
  const condiciones = [];
  const parametros = [];

  if (estado) {
    parametros.push(estado);
    condiciones.push(`estado = $${parametros.length}`);
  }

  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const total = await query(`SELECT count(*)::int AS total FROM contacto_mensaje ${where}`, parametros);

  parametros.push(limite, (pagina - 1) * limite);
  const { rows } = await query(
    `SELECT id_contacto, id_usuario, nombre, email, telefono, tipo_consulta,
            mensaje, fecha_envio, estado
       FROM contacto_mensaje
       ${where}
      ORDER BY fecha_envio DESC, id_contacto DESC
      LIMIT $${parametros.length - 1} OFFSET $${parametros.length}`,
    parametros
  );

  return { contactos: rows, total: total.rows[0].total };
};
