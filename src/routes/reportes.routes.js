import { Router } from 'express';
import * as reportesController from '../controllers/reportes.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { verificarValidaciones } from '../middleware/validacion.middleware.js';
import { validarReporteVentas } from '../validators/reportes.validators.js';

const router = Router();

router.use(requireAuth, requireRole('Administrador'));

router.get('/resumen', reportesController.resumen);
router.get('/ventas', validarReporteVentas, verificarValidaciones, reportesController.ventas);

export default router;
