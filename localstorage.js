// localstorage.js
// Versión simple (hecha por un estudiante). Mantiene autenticación, CRUD, búsqueda y slider.

(function () {
  // --- Constantes para localStorage ---
  const LS_USERS = 'crud_peliculas_users';
  const LS_SESSION = 'crud_peliculas_session';
  const LS_MOVIES = 'crud_peliculas_movies';

  // --- Helpers muy simples ---
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; }
  }
  function write(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
  function uid() { return Date.now() + Math.floor(Math.random() * 1000); }

  // --- Datos de ejemplo (si no existen) ---
  if (!localStorage.getItem(LS_USERS)) {
    write(LS_USERS, [
      { nombre: 'Admin', usuario: 'admin', password: 'admin123' },
      { nombre: 'Usuario', usuario: 'usuario', password: '1234' }
    ]);
  }
  if (!localStorage.getItem(LS_MOVIES)) {
    write(LS_MOVIES, [
      { id: uid(), titulo: 'Origen', genero: 'Ciencia Ficción', director: 'Christopher Nolan', ano: 2010, calificacion: 8.8, descripcion: 'Robo de secretos en sueños.', imagen: 'https://m.media-amazon.com/images/I/51oDkzFJHPL._AC_.jpg' },
      { id: uid(), titulo: 'Parásitos', genero: 'Drama', director: 'Bong Joon-ho', ano: 2019, calificacion: 8.6, descripcion: 'Una familia pobre se infiltra en otra.', imagen: 'https://m.media-amazon.com/images/I/91kFYg4fX3L._AC_SL1500_.jpg' }
    ]);
  }

  // --- Elementos del DOM (mismo ids que en HTML) ---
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

  // Modales (uso simple de bootstrap si está en la página)
  const modalPelicula = new bootstrap.Modal(document.getElementById('modalPelicula'));
  const modalDetalles = new bootstrap.Modal(document.getElementById('modalDetalles'));
  const formPelicula = document.getElementById('formPelicula');
  const btnGuardarPelicula = document.getElementById('btnGuardarPelicula');

  // Elementos de detalles
  const detallesTitulo = document.getElementById('detallesTitulo');
  const detallesImagen = document.getElementById('detallesImagen');
  const detallesGenero = document.getElementById('detallesGenero');
  const detallesDirector = document.getElementById('detallesDirector');
  const detallesAno = document.getElementById('detallesAno');
  const detallesCalificacion = document.getElementById('detallesCalificacion');
  const detallesDescripcion = document.getElementById('detallesDescripcion');

  let editingId = null; // id de película en edición

  // --- Autenticación sencilla ---
  function getUsers() { return read(LS_USERS); }
  function saveUsers(u) { write(LS_USERS, u); }
  function getSession() { try { return JSON.parse(localStorage.getItem(LS_SESSION)); } catch { return null; } }
  function saveSession(s) { if (s) localStorage.setItem(LS_SESSION, JSON.stringify(s)); else localStorage.removeItem(LS_SESSION); }

  function updateUIForSession() {
    const s = getSession();
    if (s) {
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

  if (formLogin) {
    formLogin.addEventListener('submit', function (e) {
      e.preventDefault();
      const usuario = document.getElementById('inputUser').value.trim();
      const password = document.getElementById('inputPassword').value;
      const user = getUsers().find(u => u.usuario === usuario && u.password === password);
      if (user) { saveSession({ usuario: user.usuario, nombre: user.nombre }); updateUIForSession(); renderAll(); }
      else alert('Usuario o contraseña incorrectos');
    });
  }

  if (formRegistro) {
    formRegistro.addEventListener('submit', function (e) {
      e.preventDefault();
      const nombre = document.getElementById('inputNombre').value.trim();
      const email = document.getElementById('inputEmail').value.trim();
      const usuario = document.getElementById('inputUserReg').value.trim();
      const password = document.getElementById('inputPasswordReg').value;
      const confirm = document.getElementById('inputConfirmPassword').value;
      if (usuario.length < 4) return alert('Usuario mínimo 4 caracteres');
      if (password.length < 6) return alert('Contraseña mínimo 6 caracteres');
      if (password !== confirm) return alert('Las contraseñas no coinciden');
      const users = getUsers();
      if (users.some(u => u.usuario === usuario)) return alert('Usuario ya existe');
      users.push({ nombre, email, usuario, password });
      saveUsers(users);
      alert('Cuenta creada. Inicia sesión.');
      document.getElementById('formRegistro').reset();
    });
  }

  if (btnLogout) btnLogout.addEventListener('click', function () { saveSession(null); updateUIForSession(); });
  if (btnLogin) btnLogin.addEventListener('click', function () { loginSection.scrollIntoView({ behavior: 'smooth' }); });

  // --- Movies helpers ---
  function getMovies() { return read(LS_MOVIES); }
  function saveMovies(m) { write(LS_MOVIES, m); }

  function openAddModal() {
    editingId = null;
    document.getElementById('modalTitulo').textContent = 'Agregar Película';
    formPelicula.reset();
    modalPelicula.show();
  }

  function openEditModal(id) {
    const movie = getMovies().find(x => x.id === id);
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

  if (btnGuardarPelicula) btnGuardarPelicula.addEventListener('click', function () {
    const titulo = document.getElementById('inputTitulo').value.trim();
    const genero = document.getElementById('inputGenero').value;
    const director = document.getElementById('inputDirector').value.trim();
    const ano = parseInt(document.getElementById('inputAno').value, 10);
    const calificacion = parseFloat(document.getElementById('inputCalificacion').value);
    const descripcion = document.getElementById('inputDescripcion').value.trim();
    const imagen = document.getElementById('inputImagen').value.trim();
    if (!titulo || !genero || !director || !ano || !calificacion || !descripcion) return alert('Completa todos los campos');
    const movies = getMovies();
    if (editingId) {
      const i = movies.findIndex(m => m.id === editingId);
      if (i === -1) return alert('Error al editar');
      movies[i] = { id: editingId, titulo, genero, director, ano, calificacion, descripcion, imagen };
      saveMovies(movies);
      alert('Película actualizada');
    } else {
      movies.push({ id: uid(), titulo, genero, director, ano, calificacion, descripcion, imagen });
      saveMovies(movies);
      alert('Película agregada');
    }
    modalPelicula.hide();
    formPelicula.reset();
    renderAll();
  });

  function deleteMovie(id) { if (!confirm('¿Eliminar esta película?')) return; saveMovies(getMovies().filter(m => m.id !== id)); renderAll(); }

  function viewDetails(id) {
    const movie = getMovies().find(m => m.id === id);
    if (!movie) return;
    detallesTitulo.textContent = movie.titulo;
    detallesImagen.onerror = function () { this.onerror = null; this.src = FALLBACK_IMG; };
    detallesImagen.src = movie.imagen || FALLBACK_IMG;
    detallesGenero.textContent = movie.genero;
    detallesDirector.textContent = movie.director;
    detallesAno.textContent = movie.ano;
    detallesCalificacion.textContent = movie.calificacion;
    detallesDescripcion.textContent = movie.descripcion;
    modalDetalles.show();
  }

  // Delegación para acciones en grid
  gridPeliculas.addEventListener('click', function (e) {
    const card = e.target.closest('[data-id]');
    if (!card) return;
    const id = parseInt(card.getAttribute('data-id'), 10);
    if (e.target.classList.contains('btn-view')) viewDetails(id);
    if (e.target.classList.contains('btn-edit')) openEditModal(id);
    if (e.target.classList.contains('btn-delete')) deleteMovie(id);
  });

  // Carousel click abre detalles
  carouselMovies.addEventListener('click', function (e) {
    const card = e.target.closest('[data-id]');
    if (!card) return;
    viewDetails(parseInt(card.getAttribute('data-id'), 10));
  });

  // --- Render simple ---
  function matches(m, search, genero) {
    search = (search || '').toLowerCase().trim();
    return (!genero || m.genero === genero) && (!search || (m.titulo.toLowerCase().includes(search) || m.descripcion.toLowerCase().includes(search) || m.director.toLowerCase().includes(search)));
  }

  function renderGrid() {
    const movies = getMovies().filter(m => matches(m, inputBuscar.value, selectGenero.value));
    gridPeliculas.innerHTML = '';
    if (movies.length === 0) { sinResultados.style.display = ''; return; }
    sinResultados.style.display = 'none';
    const frag = document.createDocumentFragment();
    movies.forEach(m => {
      const col = document.createElement('div'); col.className = 'col-sm-6 col-md-4 col-lg-3';
      const imgSrc = m.imagen || FALLBACK_IMG;
      col.innerHTML = '<div class="movie-card" data-id="' + m.id + '">' +
        '<img src="' + imgSrc + '" class="movie-image" alt="' + escapeHtml(m.titulo) + '">' +
        '<div class="movie-content"><div class="movie-genre">' + escapeHtml(m.genero) + '</div>' +
        '<div class="movie-title">' + escapeHtml(m.titulo) + '</div>' +
        '<div class="movie-meta">' + escapeHtml(m.director) + ' • ' + m.ano + '</div>' +
        '<div class="movie-rating">' + m.calificacion + ' ⭐</div>' +
        '<div class="movie-description">' + escapeHtml(m.descripcion) + '</div>' +
        '<div class="movie-actions mt-2">' +
        '<button class="btn btn-sm btn-info btn-view">Ver</button> ' +
        '<button class="btn btn-sm btn-warning btn-edit">Editar</button> ' +
        '<button class="btn btn-sm btn-danger btn-delete">Eliminar</button>' +
        '</div></div></div>';
      frag.appendChild(col);
    });
    gridPeliculas.appendChild(frag);
    // Fallback imagen: simple onerror en cada img
    gridPeliculas.querySelectorAll('img').forEach(img => { img.addEventListener('error', function () { this.onerror = null; this.src = FALLBACK_IMG; }); });
  }

  function renderCarousel() {
    const recent = [...getMovies()].sort((a, b) => b.id - a.id).slice(0, 12);
    carouselMovies.innerHTML = '';
    const frag = document.createDocumentFragment();
    recent.forEach(m => {
      const card = document.createElement('div'); card.className = 'slider-movie-card'; card.setAttribute('data-id', m.id);
      const imgSrc = m.imagen || FALLBACK_IMG;
      card.innerHTML = '<img src="' + imgSrc + '" alt="' + escapeHtml(m.titulo) + '"><div class="slider-movie-info"><h6>' + escapeHtml(m.titulo) + '</h6><small class="text-muted">' + escapeHtml(m.genero) + '</small></div>';
      frag.appendChild(card);
    });
    carouselMovies.appendChild(frag);
    carouselMovies.querySelectorAll('img').forEach(img => { img.addEventListener('error', function () { this.onerror = null; this.src = FALLBACK_IMG; }); });
  }

  function renderAll() { renderGrid(); renderCarousel(); }

  // Evitar inyección básica
  function escapeHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }

  // Buscador y filtros
  if (inputBuscar) inputBuscar.addEventListener('input', renderGrid);
  if (selectGenero) selectGenero.addEventListener('change', renderGrid);

  // Slider control desde HTML
  window.scrollSlider = function (dir) { const el = document.getElementById('carouselMovies'); if (!el) return; el.scrollBy({ left: el.clientWidth * 0.6 * dir, behavior: 'smooth' }); };

  if (btnAgregar) btnAgregar.addEventListener('click', openAddModal);

  // Inicialización
  document.addEventListener('DOMContentLoaded', function () { updateUIForSession(); renderAll(); });

  // Export simple para debugging (opcional)
  window.__crud = { getMovies, saveMovies, getUsers, saveUsers, getSession, saveSession, renderAll };

})();
