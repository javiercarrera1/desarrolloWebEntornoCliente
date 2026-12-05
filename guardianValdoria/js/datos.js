let datos = null;

async function cargarCatalogo() {
  const respuesta = await fetch('./datos-valdoria.json');
  if (!respuesta.ok) {
    throw new Error('No se pudo cargar el catálogo');
  }
  datos = await respuesta.json();
}

function buscarVisitante(id) {
  for (let i = 0; i < datos.catalogoVisitantes.length; i++) {
    if (datos.catalogoVisitantes[i].id === id) {
      return datos.catalogoVisitantes[i];
    }
  }
  return null;
}
