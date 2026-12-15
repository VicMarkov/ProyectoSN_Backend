import { query } from '../config/db.js';

export const resumen = async () => {
  const { rows } = await query(
    `SELECT
       (SELECT coalesce(sum(p.total), 0)
          FROM pedido p) AS ventas_totales,
       (SELECT count(*)::int FROM pedido) AS pedidos,
       (SELECT count(*)::int
          FROM usuario u
          JOIN rol r ON r.id_rol = u.id_rol
         WHERE r.nombre = 'Cliente' AND u.activo = TRUE) AS clientes,
       (SELECT count(*)::int FROM producto WHERE activo = TRUE) AS productos_activos,
       (SELECT count(*)::int
          FROM producto
         WHERE activo = TRUE AND stock <= stock_minimo) AS stock_critico`
  );
  return rows[0];
};

export const ventas = async ({ desde, hasta }) => {
  const filtro = `p.fecha_creacion >= $1::date
                  AND p.fecha_creacion < ($2::date + interval '1 day')`;

  const [totales, porDia, porEstado, topProductos] = await Promise.all([
    query(
      `SELECT coalesce(sum(p.total), 0) AS total,
              count(*)::int AS pedidos,
              coalesce(avg(p.total), 0) AS ticket_promedio
         FROM pedido p
        WHERE ${filtro}`,
      [desde, hasta]
    ),
    query(
      `SELECT p.fecha_creacion::date AS fecha,
              coalesce(sum(p.total), 0) AS total,
              count(*)::int AS pedidos
         FROM pedido p
        WHERE ${filtro}
        GROUP BY p.fecha_creacion::date
        ORDER BY fecha`,
      [desde, hasta]
    ),
    query(
      `SELECT p.estado,
              count(*)::int AS pedidos,
              coalesce(sum(p.total), 0) AS total
         FROM pedido p
        WHERE ${filtro}
        GROUP BY p.estado
        ORDER BY p.estado`,
      [desde, hasta]
    ),
    query(
      `SELECT d.id_producto, d.nombre_producto,
              sum(d.cantidad)::int AS unidades,
              coalesce(sum(d.subtotal), 0) AS total
         FROM pedido_detalle d
         JOIN pedido p ON p.id_pedido = d.id_pedido
        WHERE ${filtro}
        GROUP BY d.id_producto, d.nombre_producto
        ORDER BY unidades DESC, total DESC
        LIMIT 5`,
      [desde, hasta]
    ),
  ]);

  return {
    totales: totales.rows[0],
    porDia: porDia.rows,
    porEstado: porEstado.rows,
    topProductos: topProductos.rows,
  };
};
