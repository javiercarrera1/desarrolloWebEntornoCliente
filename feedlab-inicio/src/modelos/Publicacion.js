// Modelo Publicacion (modelo Post de Swagger): valida los datos de la API y los de una publicación nueva.

export class Publicacion {
  constructor({ id, author, content, topic, likes = 0, views = 0, publishedAt = new Date().toISOString() }) {
    if (typeof id !== 'string' || !id.trim()) {
      throw new TypeError('El id de la publicación debe ser una cadena no vacía');
    }
    if (typeof author !== 'string' || !author.trim()) {
      throw new TypeError('El autor debe ser un texto válido');
    }
    if (typeof content !== 'string' || !content.trim()) {
      throw new TypeError('El contenido no puede estar vacío');
    }
    if (typeof topic !== 'string' || !topic.trim()) {
      throw new TypeError('La temática es obligatoria');
    }
    if (!Number.isInteger(likes) || likes < 0) {
      throw new TypeError('Los likes deben ser un entero no negativo');
    }
    if (!Number.isInteger(views) || views < 0) {
      throw new TypeError('Las vistas deben ser un entero no negativo');
    }
    // Date.parse devuelve NaN si el texto no es una fecha válida
    if (typeof publishedAt !== 'string' || Number.isNaN(Date.parse(publishedAt))) {
      throw new TypeError('La fecha de publicación no es válida');
    }

    this.id = id;
    this.author = author.trim();
    this.content = content.trim();
    this.topic = topic.trim();
    this.likes = likes;
    this.views = views;
    this.publishedAt = publishedAt;
  }

  // Valida el formulario de nueva publicación antes de llamar a POST /posts.
  static validarParaEnvio({ content, topic }, temasValidos = []) {
    const texto = typeof content === 'string' ? content.trim() : '';
    const tema = typeof topic === 'string' ? topic.trim() : '';

    if (texto.length < 3 || texto.length > 500) {
      throw new Error('El contenido debe tener entre 3 y 500 caracteres');
    }
    if (!tema) {
      throw new Error('Debes seleccionar una temática');
    }
    if (temasValidos.length > 0 && !temasValidos.includes(tema)) {
      throw new Error(`La temática "${tema}" no está reconocida por el sistema`);
    }
    return { content: texto, topic: tema };
  }
}
