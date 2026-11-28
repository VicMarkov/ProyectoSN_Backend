import * as contactoRepo from '../repositories/contacto.repo.js';
import { toContactoResponse } from '../dto/contacto.dto.js';

export const crearContacto = async (datos) => {
  const contacto = await contactoRepo.crear(datos);
  return toContactoResponse(contacto);
};

export const listarContactos = async ({ estado, pagina, limite }) => {
  const { contactos, total } = await contactoRepo.listar({ estado, pagina, limite });
  return {
    contactos: contactos.map(toContactoResponse),
    paginacion: {
      pagina,
      limite,
      total,
      paginas: Math.max(1, Math.ceil(total / limite)),
    },
  };
};
