import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import * as usuariosRepo from '../repositories/usuarios.repo.js';
import { toUsuarioResponse } from '../dto/usuario.dto.js';
import { ErrorDeNegocio } from './errores.js';

const ROL_CLIENTE = 3;
// Costo 12: linea base recomendada por OWASP (minimo aceptable: 10)
const COSTO_BCRYPT = 12;
const MENSAJE_CREDENCIALES = 'Correo electronico o contrasena incorrectos.';
const MENSAJE_SESION = 'La sesion no es valida o ha expirado, inicia sesion nuevamente.';

const publicarUsuario = toUsuarioResponse;

const firmarToken = (usuario) => {
  const token = jwt.sign(
    {
      sub: String(usuario.id_usuario),
      email: usuario.email,
      nombre: usuario.nombre,
      rol: usuario.rol,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '1h',
      issuer: 'sonido-vivo',
      audience: 'sonido-vivo-api',
    }
  );

  const decodificado = jwt.decode(token);
  return {
    token,
    tipoToken: 'Bearer',
    expiraEn: new Date(decodificado.exp * 1000).toISOString(),
  };
};

export const registrar = async ({ nombre, email, password, telefono }) => {
  const existente = await usuariosRepo.buscarPorEmail(email);
  if (existente) {
    throw new ErrorDeNegocio(409, 'Ya existe una cuenta registrada con ese correo electronico.');
  }
  const passwordHash = await bcrypt.hash(password, COSTO_BCRYPT);
  const usuario = await usuariosRepo.crear({ nombre, email, passwordHash, telefono, idRol: ROL_CLIENTE });
  return publicarUsuario({ ...usuario, rol: 'Cliente' });
};

export const iniciarSesion = async ({ email, password }) => {
  const usuario = await usuariosRepo.buscarPorEmail(email);
  if (!usuario || !usuario.activo) {
    throw new ErrorDeNegocio(401, MENSAJE_CREDENCIALES);
  }
  const coincide = await bcrypt.compare(password, usuario.password_hash);
  if (!coincide) {
    throw new ErrorDeNegocio(401, MENSAJE_CREDENCIALES);
  }

  return {
    ...firmarToken(usuario),
    usuario: publicarUsuario(usuario),
  };
};

export const obtenerSesion = async (id) => {
  const usuario = await usuariosRepo.buscarPorId(id);
  if (!usuario || !usuario.activo) {
    throw new ErrorDeNegocio(401, MENSAJE_SESION);
  }
  return publicarUsuario(usuario);
};

export const actualizarPerfil = async (id, { nombre, email, telefono }) => {
  const actual = await usuariosRepo.buscarPorId(id);
  if (!actual || !actual.activo) {
    throw new ErrorDeNegocio(401, MENSAJE_SESION);
  }

  const repetido = await usuariosRepo.buscarPorEmailExcluyendo(email, id);
  if (repetido) {
    throw new ErrorDeNegocio(409, 'Ya existe otra cuenta con ese correo electronico.');
  }

  const actualizado = await usuariosRepo.actualizarPerfil(id, { nombre, email, telefono });
  const usuarioBd = { ...actual, ...actualizado };
  return {
    ...firmarToken(usuarioBd),
    usuario: publicarUsuario(usuarioBd),
  };
};

export const cambiarPassword = async (id, { passwordActual, passwordNueva }) => {
  const actual = await usuariosRepo.buscarPorIdConPassword(id);
  if (!actual || !actual.activo) {
    throw new ErrorDeNegocio(401, MENSAJE_SESION);
  }

  const coincide = await bcrypt.compare(passwordActual, actual.password_hash);
  if (!coincide) {
    throw new ErrorDeNegocio(400, 'La contrasena actual no es correcta.');
  }

  const passwordHash = await bcrypt.hash(passwordNueva, COSTO_BCRYPT);
  await usuariosRepo.actualizarPassword(id, passwordHash);
  return { mensaje: 'Contrasena actualizada correctamente.' };
};
