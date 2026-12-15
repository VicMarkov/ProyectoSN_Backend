import { Router } from 'express';
import * as categoriasController from '../controllers/categorias.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { verificarValidaciones } from '../middleware/validacion.middleware.js';
import {
  validarActualizarCategoria,
  validarCrearCategoria,
  validarEstadoCategoria,
  validarIdCategoria,
} from '../validators/categorias.validators.js';

const router = Router();

router.get('/', categoriasController.listar);
router.get(
  '/admin',
  requireAuth,
  requireRole('Administrador'),
  categoriasController.listarAdmin
);
router.get('/:id', validarIdCategoria, verificarValidaciones, categoriasController.obtener);
router.post(
  '/',
  requireAuth,
  requireRole('Administrador'),
  validarCrearCategoria,
  verificarValidaciones,
  categoriasController.crear
);
router.put(
  '/:id',
  requireAuth,
  requireRole('Administrador'),
  validarIdCategoria,
  validarActualizarCategoria,
  verificarValidaciones,
  categoriasController.actualizar
);
router.patch(
  '/:id/estado',
  requireAuth,
  requireRole('Administrador'),
  validarIdCategoria,
  validarEstadoCategoria,
  verificarValidaciones,
  categoriasController.cambiarEstado
);
router.delete(
  '/:id',
  requireAuth,
  requireRole('Administrador'),
  validarIdCategoria,
  verificarValidaciones,
  categoriasController.eliminar
);

export default router;
