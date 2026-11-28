import { Router } from 'express';
import * as contactoController from '../controllers/contacto.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { verificarValidaciones } from '../middleware/validacion.middleware.js';
import { validarCrearContacto, validarListaContactos } from '../validators/contacto.validators.js';

const router = Router();

router.post('/', validarCrearContacto, verificarValidaciones, contactoController.crear);
router.get('/', requireAuth, requireRole('Administrador'), validarListaContactos, verificarValidaciones, contactoController.listar);

export default router;
