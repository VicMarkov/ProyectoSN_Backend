import { query } from 'express-validator';

export const validarReporteVentas = [
  query('desde')
    .optional()
    .isISO8601({ strict: true })
    .withMessage('desde debe tener formato de fecha ISO (YYYY-MM-DD).'),
  query('hasta')
    .optional()
    .isISO8601({ strict: true })
    .withMessage('hasta debe tener formato de fecha ISO (YYYY-MM-DD).'),
];
