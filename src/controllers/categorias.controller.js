import * as categoriasService from '../services/categorias.service.js';
import {
  toActualizarCategoriaRequest,
  toCrearCategoriaRequest,
  toEstadoCategoriaRequest,
} from '../dto/categoria.dto.js';

export const listar = async (req, res) => {
  const categorias = await categoriasService.listarCategorias();
  res.json({ categorias });
};

export const listarAdmin = async (req, res) => {
  const categorias = await categoriasService.listarCategoriasAdmin();
  res.json({ categorias });
};

export const obtener = async (req, res) => {
  const categoria = await categoriasService.obtenerCategoria(Number(req.params.id));
  res.json({ categoria });
};

export const crear = async (req, res) => {
  const categoria = await categoriasService.crearCategoria(toCrearCategoriaRequest(req.body));
  res.status(201).json({ mensaje: 'Categoria creada correctamente.', categoria });
};

export const actualizar = async (req, res) => {
  const categoria = await categoriasService.actualizarCategoria(
    Number(req.params.id),
    toActualizarCategoriaRequest(req.body)
  );
  res.json({ mensaje: 'Categoria actualizada correctamente.', categoria });
};

export const cambiarEstado = async (req, res) => {
  const { activo } = toEstadoCategoriaRequest(req.body);
  const categoria = await categoriasService.cambiarEstadoCategoria(Number(req.params.id), activo);
  res.json({
    mensaje: categoria.activo
      ? 'Categoria activada correctamente.'
      : 'Categoria desactivada correctamente.',
    categoria,
  });
};

export const eliminar = async (req, res) => {
  const categoria = await categoriasService.eliminarCategoria(Number(req.params.id));
  res.json({ mensaje: 'Categoria desactivada correctamente.', categoria });
};
