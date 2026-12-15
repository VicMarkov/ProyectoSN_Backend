import { body, param } from 'express-validator';

const camposCategoria = [
  body('nombre')
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage('El nombre de la categoria debe tener entre 2 y 60 caracteres.'),
  body('descripcion')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 200 })
    .withMessage('La descripcion no puede superar los 200 caracteres.'),
];

export const validarCrearCategoria = camposCategoria;
export const validarActualizarCategoria = camposCategoria;

export const validarIdCategoria = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('El identificador de la categoria debe ser un entero mayor a 0.'),
];

export const validarEstadoCategoria = [
  body('activo').isBoolean().withMessage('activo debe ser true o false.'),
];
