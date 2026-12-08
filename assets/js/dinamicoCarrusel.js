document.addEventListener('DOMContentLoaded', () => {
    const API_URL = 'https://api.bibliouniver.online';
    const categoriaActual = document.body.getAttribute('data-categoria');
    const contenedor = document.getElementById('swiper-contenedor-libros');
    const formBusqueda = document.getElementById('form-busqueda-categoria');
    const inputBusqueda = document.getElementById('buscador-libros');
    const btnLimpiar = document.getElementById('btn-limpiar-categoria');
    const contadorResultados = document.getElementById('contador-libros');

    if (!categoriaActual || !contenedor) return;

    let librosDeCategoria = [];

    const normalizar = (texto = '') =>
        texto
            .toString()
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');

    const escaparHtml = (texto = '') =>
        texto
            .toString()
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');

    const renderizarLibros = (lista, termino = '') => {
        if (contadorResultados) {
            contadorResultados.textContent = `${lista.length} ${lista.length === 1 ? 'documento disponible' : 'documentos disponibles'}`;
        }

        if (lista.length === 0) {
            const mensaje = termino
                ? `No se encontraron documentos que coincidan con "${escaparHtml(termino)}".`
                : 'No hay documentos disponibles en esta categoría.';
            contenedor.innerHTML = `<div class="book-empty-state"><p>${mensaje}</p></div>`;
            return;
        }

        let htmlCards = `<div class="institucional-grid">`;

        lista.forEach((libro) => {
            const urlImagen = libro.imagen
                ? `${API_URL}/api/files/libros/${libro.id}/${libro.imagen}`
                : '../assets/images/emblema-univer-claro.png';
            const urlPdf = `${API_URL}/api/files/libros/${libro.id}/${libro.libro}`;

            htmlCards += `
                <article class="book-card">
                    <div class="book-info-top">
                        <h3 class="book-title">${escaparHtml(libro.titulo)}</h3>
                        <p class="book-author">${escaparHtml(libro.autor)}</p>
                        <span class="book-badge">${escaparHtml(libro.subcategoria || categoriaActual)}</span>
                    </div>

                    <a href="${urlPdf}" target="_blank" rel="noopener noreferrer" class="book-cover-link">
                        <div class="book-cover">
                            <img src="${urlImagen}" alt="${escaparHtml(libro.titulo)}">
                        </div>
                    </a>

                    <div class="book-info-bottom">
                        <p>Haz clic en la portada para abrir el documento en PDF.</p>
                        <a href="${urlPdf}" target="_blank" rel="noopener noreferrer" class="btn-2">Ingresar</a>
                    </div>
                </article>
            `;
        });

        htmlCards += `</div>`;
        contenedor.innerHTML = htmlCards;
    };

    const aplicarFiltro = () => {
        if (!inputBusqueda) return;
        const termino = inputBusqueda.value.trim();
        const terminoNorm = normalizar(termino);

        if (btnLimpiar) {
            btnLimpiar.style.display = termino ? 'inline-flex' : 'none';
        }

        if (!terminoNorm) {
            renderizarLibros(librosDeCategoria);
            return;
        }

        const filtrados = librosDeCategoria.filter((libro) => {
            const texto = normalizar(
                `${libro.titulo || ''} ${libro.autor || ''} ${libro.subcategoria || ''}`
            );
            return texto.includes(terminoNorm);
        });

        renderizarLibros(filtrados, termino);
    };

    if (inputBusqueda) {
        inputBusqueda.addEventListener('input', aplicarFiltro);
    }

    if (formBusqueda) {
        formBusqueda.addEventListener('submit', (e) => {
            e.preventDefault();
            aplicarFiltro();
        });
    }

    if (btnLimpiar && inputBusqueda) {
        btnLimpiar.addEventListener('click', () => {
            inputBusqueda.value = '';
            aplicarFiltro();
        });
    }

    contenedor.innerHTML = `<div class="book-empty-state"><p>Cargando catálogo de ${escaparHtml(categoriaActual)}...</p></div>`;

    fetch(`${API_URL}/api/collections/libros/records?perPage=500`)
        .then((response) => {
            if (!response.ok) throw new Error('No se pudo conectar a la base de datos');
            return response.json();
        })
        .then((data) => {
            const todoElCatalogo = data.items || [];
            librosDeCategoria = todoElCatalogo.filter((libro) => libro.categoria === categoriaActual);
            aplicarFiltro();
        })
        .catch((error) => {
            console.error('Error en el catálogo dinámico:', error);
            contenedor.innerHTML = `<div class="book-empty-state"><p>No se pudo cargar el catálogo en este momento. Intenta nuevamente más tarde.</p></div>`;
        });
});
