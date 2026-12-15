import * as reportesRepo from '../repositories/reportes.repo.js';
import { ErrorDeNegocio } from './errores.js';

const numero = (valor) => Number(valor || 0);

const fechaIso = (fecha) => fecha.toISOString().slice(0, 10);

const rangoPorDefecto = () => {
  const hasta = new Date();
  const desde = new Date();
  desde.setDate(desde.getDate() - 29);
  return { desde: fechaIso(desde), hasta: fechaIso(hasta) };
};

export const obtenerResumen = async () => {
  const datos = await reportesRepo.resumen();
  return {
    ventasTotales: numero(datos.ventas_totales),
    pedidos: numero(datos.pedidos),
    clientes: numero(datos.clientes),
    productosActivos: numero(datos.productos_activos),
    stockCritico: numero(datos.stock_critico),
  };
};

export const obtenerVentas = async ({ desde, hasta }) => {
  const rango = rangoPorDefecto();
  const inicio = desde || rango.desde;
  const fin = hasta || rango.hasta;

  if (inicio > fin) {
    throw new ErrorDeNegocio(400, 'La fecha desde no puede ser posterior a la fecha hasta.');
  }

  const datos = await reportesRepo.ventas({ desde: inicio, hasta: fin });

  return {
    desde: inicio,
    hasta: fin,
    totalVentas: numero(datos.totales.total),
    cantidadPedidos: numero(datos.totales.pedidos),
    ticketPromedio: numero(datos.totales.ticket_promedio),
    porDia: datos.porDia.map((fila) => ({
      fecha: fila.fecha instanceof Date ? fechaIso(fila.fecha) : String(fila.fecha).slice(0, 10),
      total: numero(fila.total),
      pedidos: numero(fila.pedidos),
    })),
    porEstado: datos.porEstado.map((fila) => ({
      estado: fila.estado,
      pedidos: numero(fila.pedidos),
      total: numero(fila.total),
    })),
    topProductos: datos.topProductos.map((fila) => ({
      idProducto: Number(fila.id_producto),
      nombre: fila.nombre_producto,
      unidades: numero(fila.unidades),
      total: numero(fila.total),
    })),
  };
};
