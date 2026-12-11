// Actualizaciones inmutables del estado local: siempre se devuelve una lista nueva.

// Devuelve una lista nueva con los cambios aplicados al post indicado.
export function actualizarPublicacionEnLista(lista, id, cambios) {
  return lista.map(post => {
    // Los posts que no cambian conservan su referencia
    if (post.id !== id) {
      return post;
    }
    // Objeto nuevo con los cambios: el post original no se modifica
    return { ...post, ...cambios };
  });
}

// Suma o resta un like según la marca liked del post, sin mutar la lista.
export function alternarLikeLocal(lista, idPost) {
  const post = lista.find(p => p.id === idPost);
  if (!post) {
    return lista;
  }
  const nuevosLikes = post.liked ? post.likes - 1 : post.likes + 1;
  return actualizarPublicacionEnLista(lista, idPost, { likes: nuevosLikes, liked: !post.liked });
}
