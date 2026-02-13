// localstorage.js
// Lógica completa: autenticación, CRUD de películas, búsqueda y filtro

(function() {
    // --- Helpers para localStorage ---
    const LS_USERS = 'crud_peliculas_users';
    const LS_SESSION = 'crud_peliculas_session';
    const LS_MOVIES = 'crud_peliculas_movies';

    function getUsers() {
        return JSON.parse(localStorage.getItem(LS_USERS) || 'null') || [];
    }

    function saveUsers(users) {
        localStorage.setItem(LS_USERS, JSON.stringify(users));
    }

    function getSession() {
        return JSON.parse(localStorage.getItem(LS_SESSION) || 'null');
    }

    function saveSession(user) {
        if (user) localStorage.setItem(LS_SESSION, JSON.stringify(user));
        else localStorage.removeItem(LS_SESSION);
    }

    function getMovies() {
        return JSON.parse(localStorage.getItem(LS_MOVIES) || 'null') || [];
    }

    function saveMovies(movies) {
        localStorage.setItem(LS_MOVIES, JSON.stringify(movies));
    }

    function generateId() {
        return Date.now() + Math.floor(Math.random() * 1000);
    }

    // Inicializar datos de ejemplo si no existen
    (function seed() {
        if (!localStorage.getItem(LS_USERS)) {
            const sampleUsers = [
                { nombre: 'Admin', usuario: 'admin', password: 'admin123' },
                { nombre: 'Usuario', usuario: 'usuario', password: '1234' },
                { nombre: 'Demo', usuario: 'demo', password: 'demo' }
            ];
            saveUsers(sampleUsers);
        }

        if (!localStorage.getItem(LS_MOVIES)) {
            const sampleMovies = [
                {
                    id: generateId(),
                    titulo: 'Origen',
                    genero: 'Ciencia Ficción',
                    director: 'Christopher Nolan',
                    ano: 2010,
                    calificacion: 8.8,
                    descripcion: 'Un ladrón que roba secretos a través del uso de la tecnología de los sueños.',
                    imagen: 'https://m.media-amazon.com/images/I/51oDkzFJHPL._AC_.jpg'
                },
                {
                    id: generateId(),
                    titulo: 'Parásitos',
                    genero: 'Drama',
                    director: 'Bong Joon-ho',
                    ano: 2019,
                    calificacion: 8.6,
                    descripcion: 'Una familia pobre se infiltra en la vida de una familia rica.',
                    imagen: 'https://m.media-amazon.com/images/I/91kFYg4fX3L._AC_SL1500_.jpg'
                },
                {
                    id: generateId(),
                    titulo: 'Toy Story',
                    genero: 'Comedia',
                    director: 'John Lasseter',
                    ano: 1995,
                    calificacion: 8.3,
                    descripcion: 'Las aventuras de los juguetes de Andy cuando no está mirando.',
                    imagen: 'https://m.media-amazon.com/images/I/71v8wqYwPGL._AC_SY679_.jpg'
                }
            ];
            saveMovies(sampleMovies);
        }
    })();

    // --- Elementos del DOM ---
    const loginSection = document.getElementById('loginSection');
    const mainContent = document.getElementById('mainContent');
    const btnAgregar = document.getElementById('btnAgregar');
    const btnLogin = document.getElementById('btnLogin');
    const btnLogout = document.getElementById('btnLogout');

    const formLogin = document.getElementById('formLogin');
    const formRegistro = document.getElementById('formRegistro');

    const inputBuscar = document.getElementById('inputBuscar');
    const selectGenero = document.getElementById('selectGenero');

    const gridPeliculas = document.getElementById('gridPeliculas');
    const carouselMovies = document.getElementById('carouselMovies');
    const sinResultados = document.getElementById('sinResultados');

    const FALLBACK_IMG = 'https://via.placeholder.com/500x300?text=Sin+imagen';

    // Modal referencias
    const modalPeliculaEl = document.getElementById('modalPelicula');
    const modalDetallesEl = document.getElementById('modalDetalles');
    const modalPelicula = new bootstrap.Modal(modalPeliculaEl);
    const modalDetalles = new bootstrap.Modal(modalDetallesEl);

    const formPelicula = document.getElementById('formPelicula');
    const btnGuardarPelicula = document.getElementById('btnGuardarPelicula');

    // Detalles elementos
    const detallesTitulo = document.getElementById('detallesTitulo');
    const detallesImagen = document.getElementById('detallesImagen');
    const detallesGenero = document.getElementById('detallesGenero');
    const detallesDirector = document.getElementById('detallesDirector');
    const detallesAno = document.getElementById('detallesAno');
    const detallesCalificacion = document.getElementById('detallesCalificacion');
    const detallesDescripcion = document.getElementById('detallesDescripcion');

    // Estado
    let editingId = null;

    // --- Autenticación ---
    function updateUIForSession() {
        const session = getSession();
        if (session) {
            loginSection.style.display = 'none';
            mainContent.style.display = '';
            btnAgregar.style.display = '';
            btnLogout.style.display = '';
            btnLogin.style.display = 'none';
        } else {
            loginSection.style.display = '';
            mainContent.style.display = 'none';
            btnAgregar.style.display = 'none';
            btnLogout.style.display = 'none';
            btnLogin.style.display = '';
        }
    }

    formLogin.addEventListener('submit', (e) => {
        e.preventDefault();
        const usuario = document.getElementById('inputUser').value.trim();
        const password = document.getElementById('inputPassword').value;
        const users = getUsers();
        const found = users.find(u => u.usuario === usuario && u.password === password);
        if (found) {
            saveSession({ usuario: found.usuario, nombre: found.nombre });
            updateUIForSession();
            renderAll();
        } else {
            alert('Usuario o contraseña incorrectos');
        }
    });

    formRegistro.addEventListener('submit', (e) => {
        e.preventDefault();
        const nombre = document.getElementById('inputNombre').value.trim();
        const email = document.getElementById('inputEmail').value.trim();
        const usuario = document.getElementById('inputUserReg').value.trim();
        const password = document.getElementById('inputPasswordReg').value;
        const confirm = document.getElementById('inputConfirmPassword').value;

        if (usuario.length < 4) return alert('El usuario debe tener al menos 4 caracteres');
        if (password.length < 6) return alert('La contraseña debe tener al menos 6 caracteres');
        if (password !== confirm) return alert('Las contraseñas no coinciden');

        const users = getUsers();
        if (users.some(u => u.usuario === usuario)) return alert('El nombre de usuario ya existe');

        users.push({ nombre, email, usuario, password });
        saveUsers(users);
        alert('Cuenta creada correctamente. Ya puedes iniciar sesión');
        const loginTabBtn = document.getElementById('login-tab');
        if (loginTabBtn) loginTabBtn.click();
        document.getElementById('formRegistro').reset();
    });

    btnLogout.addEventListener('click', () => {
        saveSession(null);
        updateUIForSession();
    });

    btnLogin.addEventListener('click', () => {
        loginSection.scrollIntoView({ behavior: 'smooth' });
    });

    // --- CRUD Películas ---
    function openAddModal() {
        editingId = null;
        document.getElementById('modalTitulo').textContent = 'Agregar Película';
        formPelicula.reset();
        modalPelicula.show();
    }

    function openEditModal(id) {
        const movies = getMovies();
        const movie = movies.find(m => m.id === id);
        if (!movie) return alert('Película no encontrada');
        editingId = id;
        document.getElementById('modalTitulo').textContent = 'Editar Película';
        document.getElementById('inputTitulo').value = movie.titulo;
        document.getElementById('inputGenero').value = movie.genero;
        document.getElementById('inputDirector').value = movie.director;
        document.getElementById('inputAno').value = movie.ano;
        document.getElementById('inputCalificacion').value = movie.calificacion;
        document.getElementById('inputDescripcion').value = movie.descripcion;
        document.getElementById('inputImagen').value = movie.imagen;
        modalPelicula.show();
    }

    btnGuardarPelicula.addEventListener('click', () => {
        const titulo = document.getElementById('inputTitulo').value.trim();
        const genero = document.getElementById('inputGenero').value;
        const director = document.getElementById('inputDirector').value.trim();
        const ano = parseInt(document.getElementById('inputAno').value, 10);
        const calificacion = parseFloat(document.getElementById('inputCalificacion').value);
        const descripcion = document.getElementById('inputDescripcion').value.trim();
        const imagen = document.getElementById('inputImagen').value.trim();

        if (!titulo || !genero || !director || !ano || !calificacion || !descripcion || !imagen) {
            return alert('Completa todos los campos');
        }

        const movies = getMovies();
        if (editingId) {
            const idx = movies.findIndex(m => m.id === editingId);
            if (idx === -1) return alert('Error al editar');
            movies[idx] = { id: editingId, titulo, genero, director, ano, calificacion, descripcion, imagen };
            saveMovies(movies);
            alert('Película actualizada');
        } else {
            const newMovie = { id: generateId(), titulo, genero, director, ano, calificacion, descripcion, imagen };
            movies.push(newMovie);
            saveMovies(movies);
            alert('Película agregada');
        }
        modalPelicula.hide();
        formPelicula.reset();
        renderAll();
    });

    function deleteMovie(id) {
        if (!confirm('¿Eliminar esta película?')) return;
        const movies = getMovies().filter(m => m.id !== id);
        saveMovies(movies);
        renderAll();
    }

    function viewDetails(id) {
        const movie = getMovies().find(m => m.id === id);
        if (!movie) return;
        detallesTitulo.textContent = movie.titulo;
        detallesImagen.onerror = function() { this.onerror = null; this.src = FALLBACK_IMG; };
        detallesImagen.src = movie.imagen || FALLBACK_IMG;
        detallesGenero.textContent = movie.genero;
        detallesDirector.textContent = movie.director;
        detallesAno.textContent = movie.ano;
        detallesCalificacion.textContent = movie.calificacion;
        detallesDescripcion.textContent = movie.descripcion;
        modalDetalles.show();
    }

    // Delegación para acciones en grid
    gridPeliculas.addEventListener('click', (e) => {
        const target = e.target;
        const card = target.closest('[data-id]');
        if (!card) return;
        const id = parseInt(card.getAttribute('data-id'), 10);
        if (target.classList.contains('btn-view')) viewDetails(id);
        else if (target.classList.contains('btn-edit')) openEditModal(id);
        else if (target.classList.contains('btn-delete')) deleteMovie(id);
    });

    // Delegación para carousel (click en tarjeta abre detalles)
    carouselMovies.addEventListener('click', (e) => {
        const card = e.target.closest('[data-id]');
        if (!card) return;
        const id = parseInt(card.getAttribute('data-id'), 10);
        viewDetails(id);
    });

    // --- Renderizado ---
    function filterMoviesArray(movies, search, genero) {
        search = (search || '').toLowerCase().trim();
        genero = (genero || '').trim();
        return movies.filter(m => {
            const matchGenero = !genero || m.genero === genero;
            const matchSearch = !search || (
                m.titulo.toLowerCase().includes(search) ||
                m.descripcion.toLowerCase().includes(search) ||
                m.director.toLowerCase().includes(search)
            );
            return matchGenero && matchSearch;
        });
    }

    function renderGrid() {
        const movies = getMovies();
        const filtered = filterMoviesArray(movies, inputBuscar.value, selectGenero.value);
        gridPeliculas.innerHTML = '';
        if (filtered.length === 0) {
            sinResultados.style.display = '';
            return;
        } else {
            sinResultados.style.display = 'none';
        }

        const fragment = document.createDocumentFragment();
        filtered.forEach(m => {
            const col = document.createElement('div');
            col.className = 'col-sm-6 col-md-4 col-lg-3';
            const imgSrc = m.imagen || FALLBACK_IMG;
            col.innerHTML = `
                <div class="movie-card" data-id="${m.id}">
                    <img src="${imgSrc}" class="movie-image" alt="${escapeHtml(m.titulo)}">
                    <div class="movie-content">
                        <div class="movie-genre">${escapeHtml(m.genero)}</div>
                        <div class="movie-title">${escapeHtml(m.titulo)}</div>
                        <div class="movie-meta">${escapeHtml(m.director)} • ${m.ano}</div>
                        <div class="movie-rating">${m.calificacion} ⭐</div>
                        <div class="movie-description">${escapeHtml(m.descripcion)}</div>
                        <div class="movie-actions mt-2">
                            <button class="btn btn-sm btn-info btn-view">Ver</button>
                            <button class="btn btn-sm btn-warning btn-edit">Editar</button>
                            <button class="btn btn-sm btn-danger btn-delete">Eliminar</button>
                        </div>
                    </div>
                </div>
            `;
            fragment.appendChild(col);
        });
        gridPeliculas.appendChild(fragment);

        // Añadir handlers JS para fallback de imágenes y comprobar su carga
        gridPeliculas.querySelectorAll('.movie-image').forEach(img => {
            img.addEventListener('error', function() {
                this.onerror = null;
                this.src = FALLBACK_IMG;
            });
            // Probar la URL creando un objeto Image para forzar onerror si está rota
            try {
                const tester = new Image();
                tester.onload = () => {};
                tester.onerror = () => { img.src = FALLBACK_IMG; };
                tester.src = img.src;
            } catch (ex) {
                img.src = FALLBACK_IMG;
            }
        });
    }

    function renderCarousel() {
        const movies = getMovies();
        // Mostrar recientes: orden descendente por id (timestamp)
        const recent = [...movies].sort((a, b) => b.id - a.id).slice(0, 12);
        carouselMovies.innerHTML = '';
        const fragment = document.createDocumentFragment();
        recent.forEach(m => {
            const card = document.createElement('div');
            card.className = 'slider-movie-card';
            card.setAttribute('data-id', m.id);
            const imgSrc = m.imagen || FALLBACK_IMG;
            card.innerHTML = `
                <img src="${imgSrc}" alt="${escapeHtml(m.titulo)}">
                <div class="slider-movie-info">
                    <h6>${escapeHtml(m.titulo)}</h6>
                    <small class="text-muted">${escapeHtml(m.genero)}</small>
                </div>
            `;
            fragment.appendChild(card);
        });
        carouselMovies.appendChild(fragment);

        // Handlers para fallback en carousel
        carouselMovies.querySelectorAll('img').forEach(img => {
            img.addEventListener('error', function() {
                this.onerror = null;
                this.src = FALLBACK_IMG;
            });
            try {
                const tester = new Image();
                tester.onload = () => {};
                tester.onerror = () => { img.src = FALLBACK_IMG; };
                tester.src = img.src;
            } catch (ex) {
                img.src = FALLBACK_IMG;
            }
        });
    }

    function renderAll() {
        renderGrid();
        renderCarousel();
    }

    // Simple escaping para evitar inyección de HTML
    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    // --- Buscador y filtro ---
    inputBuscar.addEventListener('input', () => renderGrid());
    selectGenero.addEventListener('change', () => renderGrid());

    // --- Slider scroll global (accesible desde HTML) ---
    window.scrollSlider = function (dir) {
        const el = document.getElementById('carouselMovies');
        if (!el) return;
        const amount = el.clientWidth * 0.6 * dir;
        el.scrollBy({ left: amount, behavior: 'smooth' });
    };

    // Botón agregar
    btnAgregar.addEventListener('click', openAddModal);

    // Inicialización al cargar la página
    document.addEventListener('DOMContentLoaded', () => {
        updateUIForSession();
        renderAll();
    });

    // Exponer funciones útiles para debugging (opcional)
    window.__crud = {
        getMovies,
        saveMovies,
        getUsers,
        saveUsers,
        getSession,
        saveSession,
        renderAll
    };

})();
