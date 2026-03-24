const API_URL = 'http://localhost:3000/api';
let tokenActual = localStorage.getItem('token');
let usuarioActual = JSON.parse(localStorage.getItem('usuario') || '{}');
let mandosFiltrado = 'Todos';
let noticiasFiltradas = 'Todos';
let mandosCache = [];

// Inicializar
document.addEventListener('DOMContentLoaded', () => {
  actualizarUI();
  cargarMandos();
  inicializarSelectorDivisiones();
  if (tokenActual) {
    cargarPerfil();
  }
});

// === NAVEGACIÓN ===
function mostrarSeccion(nombreSeccion) {
  // Ocultar todas las secciones
  document.querySelectorAll('.seccion').forEach(sec => {
    sec.classList.remove('activa');
  });

  // Mostrar sección seleccionada
  if (nombreSeccion === 'aplicaciones') {
    document.getElementById('aplicaciones').classList.add('activa');
    if (tokenActual) {
      mostrarEstadoAplicacion();
    }
  } else if (nombreSeccion === 'aplicaciones-historial') {
    document.getElementById('aplicaciones-historial').classList.add('activa');
    cargarAplicacionesUsuario();
  } else if (nombreSeccion === 'divisiones') {
    document.getElementById('divisiones').classList.add('activa');
    cargarNoticias();
  } else {
    document.getElementById(nombreSeccion)?.classList.add('activa');
  }

  window.scrollTo(0, 0);
}

function abrirMenuUsuario() {
  const dropdown = document.getElementById('dropdownMenu');
  dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
}

// === AUTENTICACIÓN ===
async function registro(event) {
  event.preventDefault();

  const nombre = document.getElementById('regNombre').value;
  const apellido = document.getElementById('regApellido').value;
  const usuarioRoblox = document.getElementById('regUsuarioRoblox').value;
  const email = document.getElementById('regEmail').value;
  const contraseña = document.getElementById('regPassword').value;

  try {
    const response = await fetch(`${API_URL}/usuarios/registro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre, apellido, usuarioRoblox, email, contraseña })
    });

    const data = await response.json();

    if (!response.ok) {
      mostrarError('registroError', data.error);
      return;
    }

    // Guardar token y usuario
    localStorage.setItem('token', data.token);
    localStorage.setItem('usuario', JSON.stringify(data.usuario));
    tokenActual = data.token;
    usuarioActual = data.usuario;

    mostrarExito('registroError', '¡Registro exitoso! Redirigiendo...');
    setTimeout(() => {
      actualizarUI();
      mostrarSeccion('inicio');
      document.getElementById('registroForm').reset();
    }, 1500);
  } catch (error) {
    mostrarError('registroError', 'Error en el servidor: ' + error.message);
  }
}

async function login(event) {
  event.preventDefault();

  const email = document.getElementById('loginEmail').value;
  const contraseña = document.getElementById('loginPassword').value;

  try {
    const response = await fetch(`${API_URL}/usuarios/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, contraseña })
    });

    const data = await response.json();

    if (!response.ok) {
      mostrarError('loginError', data.error);
      return;
    }

    // Guardar token y usuario
    localStorage.setItem('token', data.token);
    localStorage.setItem('usuario', JSON.stringify(data.usuario));
    tokenActual = data.token;
    usuarioActual = data.usuario;

    mostrarExito('loginError', '¡Bienvenido!');
    setTimeout(() => {
      actualizarUI();
      mostrarSeccion('inicio');
      document.getElementById('loginForm').reset();
    }, 1000);
  } catch (error) {
    mostrarError('loginError', 'Error en el servidor: ' + error.message);
  }
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('usuario');
  tokenActual = null;
  usuarioActual = {};
  actualizarUI();
  mostrarSeccion('inicio');
}

// === APLICACIONES ===
async function enviarAplicacion(event) {
  event.preventDefault();

  if (!tokenActual) {
    mostrarError('aplicacionError', 'Debes iniciar sesión primero');
    return;
  }

  const division = document.getElementById('division').value;
  const usuarioDiscord = document.getElementById('usuarioDiscord').value;
  const edad = document.getElementById('edad').value;
  const motivacion = document.getElementById('motivacion').value;
  const experiencia = document.getElementById('experiencia').value;

  try {
    const response = await fetch(`${API_URL}/aplicaciones/crear`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenActual}`
      },
      body: JSON.stringify({ division, usuarioDiscord, edad, motivacion, experiencia })
    });

    const data = await response.json();

    if (!response.ok) {
      mostrarError('aplicacionError', data.error);
      return;
    }

    mostrarExito('aplicacionExito', '¡Solicitud enviada exitosamente! Los administradores la revisarán pronto.');
    document.getElementById('aplicacionForm').reset();

    // Actualizar estado
    usuarioActual.tieneAplicacion = true;
    usuarioActual.estado = 'pendiente';
    usuarioActual.division = division;
    localStorage.setItem('usuario', JSON.stringify(usuarioActual));

    setTimeout(() => {
      mostrarEstadoAplicacion();
    }, 1000);
  } catch (error) {
    mostrarError('aplicacionError', 'Error en el servidor: ' + error.message);
  }
}

async function mostrarEstadoAplicacion() {
  const estadoDiv = document.getElementById('estadoAplicacion');
  const formulario = document.getElementById('aplicacionForm');

  if (!tokenActual) {
    estadoDiv.innerHTML = '<p class="cargando">Inicia sesión para ver tus aplicaciones</p>';
    formulario.style.display = 'none';
    return;
  }

  try {
    const response = await fetch(`${API_URL}/aplicaciones/mis-aplicaciones`, {
      headers: { 'Authorization': `Bearer ${tokenActual}` }
    });

    const aplicaciones = await response.json();

    if (aplicaciones.length === 0) {
      estadoDiv.innerHTML = '';
      formulario.style.display = 'block';
      return;
    }

    // Mostrar la última aplicación
    const app = aplicaciones[0];
    let html = `<div class="estado-aplicacion ${app.estado}">`;

    if (app.estado === 'pendiente') {
      html += '<h3>📋 Solicitud en Revisión</h3>';
      html += '<p>Tu solicitud para la división <strong>' + app.division + '</strong> está siendo revisada por los administradores.</p>';
      html += '<p><em>Enviada el: ' + new Date(app.createdAt).toLocaleDateString() + '</em></p>';
      formulario.style.display = 'none';
    } else if (app.estado === 'aceptado') {
      html += '<h3>✅ ¡Aceptado!</h3>';
      html += '<p><strong>¡Felicitaciones!</strong> ' + (app.felicitaciones || 'Has sido aceptado en la división ' + app.division) + '</p>';
      html += '<p>Rango asignado: <strong>' + app.rangoAsignado + '</strong></p>';
      formulario.style.display = 'none';
    } else if (app.estado === 'rechazado') {
      html += '<h3>❌ Solicitud Rechazada</h3>';
      html += '<p>Razón: ' + (app.razonRechazo || 'No especificada') + '</p>';
      html += '<p>Puedes intentar de nuevo completando el formulario abajo.</p>';
      formulario.style.display = 'block';
    }

    html += '</div>';
    estadoDiv.innerHTML = html;
  } catch (error) {
    estadoDiv.innerHTML = '<p class="error-message mostrar">Error al cargar: ' + error.message + '</p>';
  }
}

async function cargarAplicacionesUsuario() {
  const container = document.getElementById('aplicacionesHistorial');

  if (!tokenActual) {
    container.innerHTML = '<p class="cargando">Inicia sesión para ver tus aplicaciones</p>';
    return;
  }

  try {
    const response = await fetch(`${API_URL}/aplicaciones/mis-aplicaciones`, {
      headers: { 'Authorization': `Bearer ${tokenActual}` }
    });

    const aplicaciones = await response.json();

    if (aplicaciones.length === 0) {
      container.innerHTML = '<p class="cargando">No tienes aplicaciones aún</p>';
      return;
    }

    let html = '';
    aplicaciones.forEach(app => {
      html += `
        <div class="aplicacion-card ${app.estado}">
          <h3>${app.division}</h3>
          <p><strong>Estado:</strong> <span class="badge ${app.estado}">${app.estado.toUpperCase()}</span></p>
          <p><strong>Edad:</strong> ${app.edad}</p>
          <p><strong>Motivación:</strong> ${app.motivacion}</p>
          <p><strong>Experiencia:</strong> ${app.experiencia}</p>
          ${app.rangoAsignado ? '<p><strong>Rango:</strong> ' + app.rangoAsignado + '</p>' : ''}
          ${app.razonRechazo ? '<p><strong>Razón del rechazo:</strong> ' + app.razonRechazo + '</p>' : ''}
          ${app.felicitaciones ? '<p><strong>Observaciones:</strong> ' + app.felicitaciones + '</p>' : ''}
          <p style="font-size: 0.85rem; color: #999;">Enviada: ${new Date(app.createdAt).toLocaleDateString()}</p>
        </div>
      `;
    });

    container.innerHTML = html;
  } catch (error) {
    container.innerHTML = '<p class="error-message mostrar">Error: ' + error.message + '</p>';
  }
}

// === PERFIL ===
async function cargarPerfil() {
  try {
    const response = await fetch(`${API_URL}/usuarios/perfil`, {
      headers: { 'Authorization': `Bearer ${tokenActual}` }
    });

    if (!response.ok) return;

    const perfil = await response.json();
    usuarioActual = perfil;
    localStorage.setItem('usuario', JSON.stringify(perfil));

    // Actualizar datos en perfil
    document.getElementById('perfilNombre').textContent = 
      perfil.nombre + ' ' + perfil.apellido;
    document.getElementById('perfilRoblox').textContent = perfil.usuarioRoblox;
    document.getElementById('perfilEmail').textContent = perfil.email;
    document.getElementById('perfilDivision').textContent = perfil.division || '-';
    document.getElementById('perfilRango').textContent = perfil.rango || '-';

    const estadoBadge = {
      'aceptado': '✅ Aceptado',
      'pendiente': '📋 Pendiente',
      'rechazado': '❌ Rechazado'
    };
    document.getElementById('perfilEstado').textContent = 
      estadoBadge[perfil.estado] || 'Sin solicitud';

    if (typeof mostrarFormNoticia === 'function') {
      mostrarFormNoticia();
    }
  } catch (error) {
    console.error('Error cargando perfil:', error);
  }
}

// === NOTICIAS ===

function esUsuarioMando() {
  if (!usuarioActual) return false;
  if (usuarioActual.rango) return true;
  if (!usuarioActual.usuarioRoblox) return false;
  return mandosCache.some(m => m.usuarioRoblox === usuarioActual.usuarioRoblox);
}

async function cargarMandos() {
  try {
    const response = await fetch(`${API_URL}/mandos`);
    mandosCache = await response.json();
  } catch (error) {
    console.warn('No se pudieron cargar los mandos:', error);
  }
}

async function cargarNoticias() {
  const lista = document.getElementById('noticiasList');
  lista.innerHTML = '<p class="cargando">Cargando noticias...</p>';

  // Asegurarse de tener la lista de mandos para validar permisos
  await cargarMandos();

  try {
    const response = await fetch(`${API_URL}/noticias`);
    const noticias = await response.json();
    mostrarNoticias(noticias);
    mostrarFormNoticia();
  } catch (error) {
    // Si la API falla, usar datos de ejemplo
    console.log('API no disponible, usando datos de ejemplo:', error.message);
    const noticiasEjemplo = [
      {
        titulo: 'Nuevo Entrenamiento de Combate Urbano',
        contenido: 'Se ha implementado un nuevo programa de entrenamiento especializado en combate urbano para las fuerzas terrestres. Los soldados recibirán capacitación avanzada en técnicas de infiltración, extracción y control de áreas urbanas.',
        division: 'Ejército',
        autorNombre: 'Comandante Brayan',
        createdAt: new Date().toISOString()
      },
      {
        titulo: 'Actualización de Equipo Militar',
        contenido: 'El Ejército Nacional ha recibido nueva dotación de equipos tácticos de última generación. Incluye chalecos antibalas mejorados, sistemas de comunicación encriptados y vehículos blindados ligeros.',
        division: 'Ejército',
        autorNombre: 'Comandante Brayan',
        createdAt: new Date().toISOString()
      },
      {
        titulo: 'Ejercicios Navales Conjuntos',
        contenido: 'La Armada Nacional participará en ejercicios navales conjuntos con fuerzas aliadas en el Océano Pacífico.',
        division: 'Armada',
        autorNombre: 'Almirante en Jefe',
        createdAt: new Date().toISOString()
      },
      {
        titulo: 'Modernización de la Flota',
        contenido: 'Se ha iniciado el proceso de modernización de nuestra flota naval con nuevas fragatas.',
        division: 'Armada',
        autorNombre: 'Almirante en Jefe',
        createdAt: new Date().toISOString()
      },
      {
        titulo: 'Nuevos Protocolos de Vuelo',
        contenido: 'La Fuerza Aérea Colombiana ha implementado nuevos protocolos de vuelo seguro.',
        division: 'Fuerza Aérea',
        autorNombre: 'General jhoan',
        createdAt: new Date().toISOString()
      },
      {
        titulo: 'Entrenamiento de Pilotos Elite',
        contenido: 'Se ha inaugurado el programa de entrenamiento avanzado para pilotos de combate.',
        division: 'Fuerza Aérea',
        autorNombre: 'General jhoan',
        createdAt: new Date().toISOString()
      },
      {
        titulo: 'Programa de Seguridad Ciudadana',
        contenido: 'La Policía Nacional ha lanzado un nuevo programa integral de seguridad ciudadana.',
        division: 'Policía',
        autorNombre: 'Director Andrey',
        createdAt: new Date().toISOString()
      },
      {
        titulo: 'Capacitación en Derechos Humanos',
        contenido: 'Todos los oficiales de policía recibirán capacitación obligatoria en derechos humanos.',
        division: 'Policía',
        autorNombre: 'Director Andrey',
        createdAt: new Date().toISOString()
      }
    ];
    mostrarNoticias(noticiasEjemplo);
    mostrarFormNoticia();
  }
}

function mostrarNoticias(noticias) {
  const lista = document.getElementById('noticiasList');
  if (!noticias || noticias.length === 0) {
    lista.innerHTML = '<p class="cargando">No hay noticias aún.</p>';
    return;
  }

  if (noticiasFiltradas !== 'Todos') {
    noticias = noticias.filter(n => n.division === noticiasFiltradas);
  }

  if (noticias.length === 0) {
    lista.innerHTML = '<p class="cargando">No hay noticias para esta división.</p>';
    return;
  }

  let html = '';
  noticias.forEach(n => {
    html += `
      <div class="noticia-card">
        <h4>${n.titulo}</h4>
        <div class="meta">${n.division} · por ${n.autorNombre} · ${new Date(n.createdAt).toLocaleString()}</div>
        <p>${n.contenido}</p>
      </div>
    `;
  });

  lista.innerHTML = html;
}

function filtrarNoticias(division) {
  noticiasFiltradas = division;

  document.querySelectorAll('#divisiones .noticias-filtro .filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.division === division);
  });

  cargarNoticias();
}

function inicializarSelectorDivisiones() {
  const selector = document.getElementById('divisionSelector');
  const input = document.getElementById('noticiaDivision');
  if (!selector || !input) return;

  selector.querySelectorAll('.division-option').forEach(btn => {
    btn.addEventListener('click', () => seleccionarDivision(btn.dataset.division));
  });

  if (usuarioActual?.division) {
    seleccionarDivision(usuarioActual.division);
  }
}

function seleccionarDivision(division) {
  const input = document.getElementById('noticiaDivision');
  if (!input) return;

  input.value = division;

  document.querySelectorAll('.division-option').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.division === division);
  });
}

function mostrarFormNoticia() {
  const container = document.getElementById('noticiaFormContainer');
  if (!container) return;

  // Para demo, mostrar el formulario siempre (en producción solo para mandos autenticados)
  // if (!tokenActual || !esUsuarioMando()) {
  //   container.style.display = 'none';
  //   return;
  // }

  container.style.display = 'block';

  if (usuarioActual?.division) {
    seleccionarDivision(usuarioActual.division);
  }
}

async function crearNoticia(event) {
  event.preventDefault();

  if (!tokenActual) {
    mostrarError('noticiaError', 'Debes iniciar sesión para publicar noticias.');
    return;
  }

  const division = document.getElementById('noticiaDivision').value;
  const titulo = document.getElementById('noticiaTitulo').value;
  const contenido = document.getElementById('noticiaContenido').value;

  if (!division) {
    mostrarError('noticiaError', 'Debes seleccionar una división.');
    return;
  }

  try {
    const response = await fetch(`${API_URL}/noticias/crear`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenActual}`
      },
      body: JSON.stringify({ division, titulo, contenido })
    });

    const data = await response.json();

    if (!response.ok) {
      mostrarError('noticiaError', data.error);
      return;
    }

    mostrarExito('noticiaExito', 'Noticia publicada con éxito.');
    document.getElementById('noticiaForm').reset();
    seleccionarDivision('');
    cargarNoticias();
  } catch (error) {
    // Modo demo: simular creación exitosa
    console.log('API no disponible, simulando creación de noticia:', error.message);
    mostrarExito('noticiaExito', 'Noticia publicada con éxito (modo demo).');
    document.getElementById('noticiaForm').reset();
    seleccionarDivision('');
    // Recargar noticias para mostrar las de ejemplo
    setTimeout(() => cargarNoticias(), 1000);
  }
}

// === UI ===
function actualizarUI() {
  const loginBtn = document.getElementById('loginBtn');
  const menuUsuario = document.getElementById('menuUsuario');

  if (tokenActual) {
    loginBtn.style.display = 'none';
    menuUsuario.style.display = 'block';
    document.getElementById('nombreUsuario').textContent = 
      usuarioActual.nombre || 'Usuario';
  } else {
    loginBtn.style.display = 'block';
    menuUsuario.style.display = 'none';
  }

  // Actualizar visibilidad del formulario de noticias
  if (typeof mostrarFormNoticia === 'function') {
    mostrarFormNoticia();
  }
}

function mostrarError(elementId, mensaje) {
  const el = document.getElementById(elementId);
  el.textContent = mensaje;
  el.classList.add('mostrar');
  setTimeout(() => el.classList.remove('mostrar'), 5000);
}

function mostrarExito(elementId, mensaje) {
  const el = document.getElementById(elementId);
  el.textContent = mensaje;
  el.classList.add('mostrar');
  setTimeout(() => el.classList.remove('mostrar'), 4000);
}

// Cerrar dropdown si se hace click fuera
document.addEventListener('click', (e) => {
  const dropdown = document.getElementById('dropdownMenu');
  const btnUsuario = document.querySelector('.btn-usuario');

  if (!e.target.closest('.btn-usuario')) {
    dropdown.style.display = 'none';
  }
});

// Redireccionar a "Mis Aplicaciones" desde menu
// Agregar en el HTML: onclick="mostrarSeccion('aplicaciones-historial')"
