import * as categoriasRepo from '../repositories/categorias.repo.js';
import { toCategoriaResponse } from '../dto/categoria.dto.js';
import { ErrorDeNegocio } from './errores.js';

const publicar = toCategoriaResponse;

export const listarCategorias = async () => {
  const categorias = await categoriasRepo.listar();
  return categorias.map(publicar);
};

export const listarCategoriasAdmin = async () => {
  const categorias = await categoriasRepo.listarAdmin();
  return categorias.map(publicar);
};

export const obtenerCategoria = async (id) => {
  const categoria = await categoriasRepo.buscarPorId(id);
  if (!categoria) throw new ErrorDeNegocio(404, 'Categoria no encontrada.');
  return publicar(categoria);
};

export const crearCategoria = async ({ nombre, descripcion }) => {
  const repetida = await categoriasRepo.buscarPorNombre(nombre);
  if (repetida) {
    throw new ErrorDeNegocio(409, 'Ya existe una categoria con ese nombre.');
  }
  const id = await categoriasRepo.crear({ nombre, descripcion });
  return obtenerCategoria(id);
};

export const actualizarCategoria = async (id, { nombre, descripcion }) => {
  const actual = await categoriasRepo.buscarPorId(id);
  if (!actual) throw new ErrorDeNegocio(404, 'Categoria no encontrada.');

  const repetida = await categoriasRepo.buscarPorNombre(nombre, id);
  if (repetida) {
    throw new ErrorDeNegocio(409, 'Ya existe otra categoria con ese nombre.');
  }

  const actualizada = await categoriasRepo.actualizar(id, { nombre, descripcion });
  return publicar(actualizada);
};

export const cambiarEstadoCategoria = async (id, activo) => {
  const actual = await categoriasRepo.buscarPorId(id);
  if (!actual) throw new ErrorDeNegocio(404, 'Categoria no encontrada.');

  if (Boolean(actual.activo) === Boolean(activo)) {
    throw new ErrorDeNegocio(
      409,
      `La categoria ya se encuentra ${activo ? 'activa' : 'inactiva'}.`
    );
  }

  if (!activo) {
    const productos = await categoriasRepo.contarProductosActivos(id);
    if (productos > 0) {
      throw new ErrorDeNegocio(
        409,
        `No se puede desactivar la categoria: tiene ${productos} producto(s) activo(s).`
      );
    }
  }

  const actualizada = await categoriasRepo.cambiarEstado(id, activo);
  return publicar(actualizada);
};

export const eliminarCategoria = async (id) => {
  return cambiarEstadoCategoria(id, false);
};
