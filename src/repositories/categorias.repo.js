import { query } from '../config/db.js';

const columnas = `c.id_categoria, c.nombre, c.descripcion, c.activo,
       count(p.id_producto)::int AS productos`;

const from = `FROM categoria c
       LEFT JOIN producto p ON p.id_categoria = c.id_categoria AND p.activo = TRUE`;

export const listar = async () => {
  const { rows } = await query(
    `SELECT ${columnas}
       ${from}
      WHERE c.activo = TRUE
      GROUP BY c.id_categoria
      ORDER BY c.nombre`
  );
  return rows;
};

export const listarAdmin = async () => {
  const { rows } = await query(
    `SELECT ${columnas}
       ${from}
      GROUP BY c.id_categoria
      ORDER BY c.nombre`
  );
  return rows;
};

export const buscarPorId = async (id) => {
  const { rows } = await query(
    `SELECT id_categoria, nombre, descripcion, activo
       FROM categoria
      WHERE id_categoria = $1`,
    [id]
  );
  return rows[0] || null;
};

export const buscarPorNombre = async (nombre, excluirId = null) => {
  const parametros = [nombre];
  let filtro = 'lower(nombre) = lower($1)';
  if (excluirId) {
    parametros.push(excluirId);
    filtro += ' AND id_categoria <> $2';
  }
  const { rows } = await query(
    `SELECT id_categoria FROM categoria WHERE ${filtro}`,
    parametros
  );
  return rows[0] || null;
};

export const contarProductosActivos = async (id) => {
  const { rows } = await query(
    `SELECT count(*)::int AS total
       FROM producto
      WHERE id_categoria = $1 AND activo = TRUE`,
    [id]
  );
  return rows[0].total;
};

export const crear = async ({ nombre, descripcion }) => {
  const { rows } = await query(
    `INSERT INTO categoria (nombre, descripcion)
     VALUES ($1, $2)
     RETURNING id_categoria`,
    [nombre, descripcion || null]
  );
  return rows[0].id_categoria;
};

export const actualizar = async (id, { nombre, descripcion }) => {
  const { rows } = await query(
    `UPDATE categoria
        SET nombre = $2, descripcion = $3
      WHERE id_categoria = $1
      RETURNING id_categoria, nombre, descripcion, activo`,
    [id, nombre, descripcion || null]
  );
  return rows[0] || null;
};

export const cambiarEstado = async (id, activo) => {
  const { rows } = await query(
    `UPDATE categoria
        SET activo = $2
      WHERE id_categoria = $1
      RETURNING id_categoria, nombre, descripcion, activo`,
    [id, activo]
  );
  return rows[0] || null;
};
