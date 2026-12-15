import * as authService from '../services/auth.service.js';
import {
  toActualizarPerfilRequest,
  toCambiarPasswordRequest,
} from '../dto/usuario.dto.js';

export const registrar = async (req, res) => {
  const usuario = await authService.registrar(req.body);
  res.status(201).json({ mensaje: 'Cuenta creada correctamente.', usuario });
};

export const iniciarSesion = async (req, res) => {
  const resultado = await authService.iniciarSesion(req.body);
  res.json({ mensaje: 'Inicio de sesión exitoso.', ...resultado });
};

export const obtenerSesion = async (req, res) => {
  const usuario = await authService.obtenerSesion(req.usuario.id);
  res.json({ usuario });
};

export const actualizarPerfil = async (req, res) => {
  const resultado = await authService.actualizarPerfil(
    req.usuario.id,
    toActualizarPerfilRequest(req.body)
  );
  res.json({ mensaje: 'Perfil actualizado correctamente.', ...resultado });
};

export const cambiarPassword = async (req, res) => {
  const resultado = await authService.cambiarPassword(
    req.usuario.id,
    toCambiarPasswordRequest(req.body)
  );
  res.json(resultado);
};
