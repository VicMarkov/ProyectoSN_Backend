import { body, query } from 'express-validator';

const TIPOS = ['STOCK', 'REPARACION', 'OTRA'];

export const validarCrearContacto = [
  body('nombre')
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('El nombre debe tener entre 2 y 80 caracteres.'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('El correo no es válido.')
    .normalizeEmail(),
  body('telefono')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 20 })
    .withMessage('El teléfono no puede superar 20 caracteres.'),
  body('tipoConsulta')
    .isIn(TIPOS)
    .withMessage('El tipo de consulta debe ser STOCK, REPARACION u OTRA.'),
  body('mensaje')
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('El mensaje debe tener entre 10 y 2000 caracteres.'),
];

export const validarListaContactos = [
  query('pagina').optional().isInt({ min: 1 }).withMessage('pagina debe ser mayor a 0.'),
  query('limite').optional().isInt({ min: 1, max: 100 }).withMessage('limite debe estar entre 1 y 100.'),
  query('estado').optional().isIn(['NUEVO', 'LEIDO', 'RESPONDIDO']).withMessage('estado inválido.'),
];
