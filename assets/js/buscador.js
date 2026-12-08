document.addEventListener('DOMContentLoaded', () => {
    const API_URL = 'https://api.bibliouniver.online';
    const formBusqueda = document.getElementById('form-busqueda-inicio');
    const inputBusqueda = document.getElementById('buscador-inicio');
    const btnLimpiar = document.getElementById('btn-limpiar-busqueda');
    const seccionResultados = document.getElementById('resultados-busqueda');
    const gridResultados = document.getElementById('grid-resultados-busqueda');
    const estadoBusqueda = document.getElementById('estado-busqueda');
    const tarjetasCategorias = document.querySelectorAll('#grid-categorias .product');

    if (!formBusqueda || !inputBusqueda) return;

    let cacheLibros = null;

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

    const filtrarCategorias = (consultaNorm) => {
        tarjetasCategorias.forEach((tarjeta) => {
            if (!consultaNorm) {
                tarjeta.style.display = '';
                return;
            }
            const texto = normalizar(
                `${tarjeta.textContent} ${tarjeta.getAttribute('data-keywords') || ''}`
            );
            tarjeta.style.display = texto.includes(consultaNorm) ? '' : 'none';
        });
    };

    const obtenerLibros = async () => {
        if (cacheLibros) return cacheLibros;
        const response = await fetch(`${API_URL}/api/collections/libros/records?perPage=500`);
        if (!response.ok) throw new Error('No se pudo consultar el catálogo');
        const data = await response.json();
        cacheLibros = data.items || [];
        return cacheLibros;
    };

    const renderizarResultadosLibros = (libros, consultaOriginal) => {
        if (!seccionResultados || !gridResultados || !estadoBusqueda) return;

        seccionResultados.style.display = 'block';

        if (libros.length === 0) {
            estadoBusqueda.textContent = `0 libros encontrados para "${consultaOriginal}"`;
            gridResultados.innerHTML = `
                <div class="book-empty-state">
                    <p>No se encontraron libros que coincidan con "${escaparHtml(consultaOriginal)}".</p>
                </div>
            `;
            return;
        }

        estadoBusqueda.textContent = `${libros.length} ${libros.length === 1 ? 'resultado' : 'resultados'} para "${consultaOriginal}"`;

        const cardsHtml = libros
            .map((libro) => {
                const urlImagen = libro.imagen
                    ? `${API_URL}/api/files/libros/${libro.id}/${libro.imagen}`
                    : 'assets/images/emblema-univer-claro.png';
                const urlPdf = `${API_URL}/api/files/libros/${libro.id}/${libro.libro}`;
                const etiqueta = [libro.categoria, libro.subcategoria].filter(Boolean).join(' · ');

                return `
                    <article class="book-card">
                        <div class="book-info-top">
                            <h3 class="book-title">${escaparHtml(libro.titulo)}</h3>
                            <p class="book-author">${escaparHtml(libro.autor)}</p>
                            <span class="book-badge">${escaparHtml(etiqueta)}</span>
                        </div>
                        <a href="${urlPdf}" target="_blank" rel="noopener noreferrer" class="book-cover-link">
                            <div class="book-cover">
                                <img src="${urlImagen}" alt="${escaparHtml(libro.titulo)}">
                            </div>
                        </a>
                        <div class="book-info-bottom">
                            <p>Haz clic en la portada para abrir el documento en PDF.</p>
                            <a href="${urlPdf}" target="_blank" rel="noopener noreferrer" class="btn-2">Abrir PDF</a>
                        </div>
                    </article>
                `;
            })
            .join('');

        gridResultados.innerHTML = `<div class="institucional-grid">${cardsHtml}</div>`;
    };

    const limpiarBusqueda = () => {
        inputBusqueda.value = '';
        filtrarCategorias('');
        if (btnLimpiar) btnLimpiar.style.display = 'none';
        if (seccionResultados) seccionResultados.style.display = 'none';
        if (gridResultados) gridResultados.innerHTML = '';
    };

    inputBusqueda.addEventListener('input', () => {
        const valor = inputBusqueda.value.trim();
        filtrarCategorias(normalizar(valor));
        if (btnLimpiar) {
            btnLimpiar.style.display = valor ? 'inline-flex' : 'none';
        }
        if (!valor && seccionResultados) {
            seccionResultados.style.display = 'none';
        }
    });

    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', limpiarBusqueda);
    }

    formBusqueda.addEventListener('submit', async (e) => {
        e.preventDefault();
        const consulta = inputBusqueda.value.trim();
        const consultaNorm = normalizar(consulta);

        if (!consultaNorm) {
            limpiarBusqueda();
            return;
        }

        filtrarCategorias(consultaNorm);
        if (btnLimpiar) btnLimpiar.style.display = 'inline-flex';

        if (seccionResultados && estadoBusqueda && gridResultados) {
            seccionResultados.style.display = 'block';
            estadoBusqueda.textContent = 'Buscando en el catálogo...';
            gridResultados.innerHTML = '';
        }

        try {
            const todosLosLibros = await obtenerLibros();
            const coincidencias = todosLosLibros.filter((libro) => {
                const campos = normalizar(
                    `${libro.titulo || ''} ${libro.autor || ''} ${libro.categoria || ''} ${libro.subcategoria || ''}`
                );
                return campos.includes(consultaNorm);
            });
            renderizarResultadosLibros(coincidencias, consulta);
        } catch (error) {
            console.error('Error al buscar en el catálogo:', error);
            if (estadoBusqueda && gridResultados) {
                estadoBusqueda.textContent = 'Catálogo remoto no disponible';
                gridResultados.innerHTML = `
                    <div class="book-empty-state">
                        <p>No se pudo conectar al servidor del catálogo. Se filtraron las categorías disponibles abajo.</p>
                    </div>
                `;
            }
        }
    });
});
