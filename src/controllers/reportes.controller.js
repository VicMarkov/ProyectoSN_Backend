import * as reportesService from '../services/reportes.service.js';

export const resumen = async (req, res) => {
  const datos = await reportesService.obtenerResumen();
  res.json({ resumen: datos });
};

export const ventas = async (req, res) => {
  const datos = await reportesService.obtenerVentas({
    desde: req.query.desde || null,
    hasta: req.query.hasta || null,
  });
  res.json({ reporte: datos });
};
