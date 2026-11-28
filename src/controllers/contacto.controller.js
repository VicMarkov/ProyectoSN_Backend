import * as contactoService from '../services/contacto.service.js';
import { toCrearContactoRequest } from '../dto/contacto.dto.js';

export const crear = async (req, res) => {
  const contacto = await contactoService.crearContacto(toCrearContactoRequest(req.body, req.usuario?.id));
  res.status(201).json({ mensaje: 'Consulta registrada correctamente.', contacto });
};

export const listar = async (req, res) => {
  const resultado = await contactoService.listarContactos({
    estado: req.query.estado || undefined,
    pagina: Number(req.query.pagina) || 1,
    limite: Number(req.query.limite) || 20,
  });
  res.json(resultado);
};
