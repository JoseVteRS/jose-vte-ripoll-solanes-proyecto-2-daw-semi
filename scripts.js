/**
 * ESTADO GLOBAL DE LA APLICACIÓN
 */
let preguntasGuardadas = []; // Array en memoria de preguntas
let operacionesPendientes = 0; // Contador de grabaciones asíncronas en curso

/**
 * LOGICA PRINCIPAL
 */
document.addEventListener("DOMContentLoaded", () => {
  // Referencias DOM - Pantallas
  const seccionInicio = document.getElementById("inicio");
  const seccionLogin = document.getElementById("login");
  const seccionBienvenida = document.getElementById("bienvenida");
  const seccionPreguntas = document.getElementById("pantalla-preguntas");

  // Referencias DOM - Elementos Login / Bienvenida
  const formLogin = document.getElementById("formLogin");
  const inputEmail = document.getElementById("email");
  const mensajeError = document.getElementById("mensajeError");
  
  const spanCorreo = document.getElementById("correoUsuario");
  const infoUltimoAcceso = document.getElementById("infoUltimoAcceso");
  const spanFecha = document.getElementById("fechaUltimoAcceso");
  const spanHora = document.getElementById("horaUltimoAcceso");
  const mensajePrimerAcceso = document.getElementById("mensajePrimerAcceso");

  const btnCuestionario = document.getElementById("cuestionario");
  const btnIrPreguntas = document.getElementById("preguntas");

  // Referencias DOM - Pantalla Preguntas
  const formPregunta = document.getElementById("formPregunta");
  const inputPregunta = document.getElementById("textoPregunta");
  const inputPuntuacion = document.getElementById("puntuacion");
  const btnAtras = document.getElementById("btnAtras");
  const tbodyTabla = document.querySelector("#tablaPreguntas tbody");

  /**
   * INICIALIZACION
   * Ocultar secciones excepto Inicio (manejado por CSS/JS)
   */
  seccionLogin.style.display = "none";
  seccionBienvenida.style.display = "none";
  seccionPreguntas.style.display = "none";

  // Cargar preguntas existentes del localStorage al iniciar
  const storagePreguntas = localStorage.getItem("preguntas");
  if (storagePreguntas) {
      try {
          preguntasGuardadas = JSON.parse(storagePreguntas);
          // Rellenar la tabla si volvemos a cargar la página
          actualizarTablaDesdeMemoria();
      } catch (e) {
          console.error("Error al parsear preguntas", e);
          preguntasGuardadas = [];
      }
  }

  // Comprobar si hay preguntas para habilitar el botón "Cuestionario"
  actualizarEstadoBotonCuestionario();

  /**
   * PANTALLA 1: INICIO -> LOGIN
   */
  // Evento Teclado
  document.addEventListener("keydown", (event) => {
    // Tecla F10 + Ctrl
    if (event.key === "F10" && event.ctrlKey && seccionInicio.isConnected) {
      seccionInicio.remove();
      seccionLogin.style.display = "block";
    }
  });

  // Timer 5 segundos
  setTimeout(() => {
    if (seccionInicio.isConnected) {
        seccionInicio.remove();
        seccionLogin.style.display = "block";
    }
  }, 5000);

  /**
   * PANTALLA 2: LOGIN -> BIENVENIDA
   */
  formLogin.addEventListener("submit", (event) => {
    event.preventDefault();
    const emailVal = inputEmail.value;

    // Validación de email
    const emailValido = emailVal.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);

    if (!emailValido) {
      mensajeError.textContent = "Correo incorrecto";
      inputEmail.select();
    } else {
      mensajeError.textContent = "";
      
      // Mostrar pantalla Bienvenida
      seccionLogin.style.display = "none";
      seccionBienvenida.style.display = "block";
      
      // Mostrar correo
      spanCorreo.textContent = emailVal;

      // Gestionar LocalStorage de Último Acceso
      const ultimoAcceso = localStorage.getItem("ultimo_acceso");
      const ahora = new Date();
      
      if (ultimoAcceso) {
          // Si existe, mostramos la fecha guardada
          const fechaGuardada = new Date(ultimoAcceso);
          
          // Formateo manual: DD-MMM-AAAA
          const dia = fechaGuardada.getDate().toString().padStart(2, '0');
          const meses = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
          const mes = meses[fechaGuardada.getMonth()];
          const anio = fechaGuardada.getFullYear();
          
          spanFecha.textContent = `${dia}-${mes}-${anio}`;
          spanHora.textContent = fechaGuardada.toTimeString().split(' ')[0]; // HH:MM:SS
          
          infoUltimoAcceso.style.display = "block";
          mensajePrimerAcceso.style.display = "none";
      } else {
          // Primera vez
          infoUltimoAcceso.style.display = "none";
          mensajePrimerAcceso.style.display = "block";
      }

      // Guardar la fecha actual para la PRÓXIMA vez
      localStorage.setItem("ultimo_acceso", ahora.toISOString());
      
      // Verificamos estado del botón cuestionario
      actualizarEstadoBotonCuestionario();
    }
  });

  /**
   * NAVEGACION: BIENVENIDA <-> PREGUNTAS
   */
  btnIrPreguntas.addEventListener("click", () => {
      seccionBienvenida.style.display = "none";
      seccionPreguntas.style.display = "flex"; // Flex para columnas
  });

  btnAtras.addEventListener("click", () => {
      if (operacionesPendientes > 0) return; // Seguridad extra
      seccionPreguntas.style.display = "none";
      seccionBienvenida.style.display = "block";
      actualizarEstadoBotonCuestionario();
  });

  /**
   * PANTALLA 3: FORMULARIO PREGUNTAS
   */
  formPregunta.addEventListener("submit", (e) => {
      e.preventDefault();

      // Recoger datos
      const texto = inputPregunta.value;
      const esVerdadero = document.getElementById("respVerdadero").checked;
      const respuesta = esVerdadero ? "Verdadero" : "Falso";
      const puntos = inputPuntuacion.value;

      // Generar ID temporal o número de pregunta
      const numeroPregunta = preguntasGuardadas.length + operacionesPendientes + 1; 
      
      // Crear objeto pregunta
      const nuevaPregunta = {
          id: Date.now(), // ID único
          numero: numeroPregunta,
          texto: texto,
          respuesta: respuesta,
          puntos: puntos,
          estado: "Guardando..."
      };

      // Añadir fila a la tabla visualmente (Estado Guardando)
      const fila = agregarFilaTabla(nuevaPregunta);

      // Bloquear botón atrás e incrementar contador
      operacionesPendientes++;
      actualizarEstadoBtnAtras();

      // Limpiar formulario para permitir nueva entrada
      formPregunta.reset();
      document.getElementById("respVerdadero").checked = true; // Reset radio

      // Simular asincronía (5 segundos)
      setTimeout(() => {
          // Lógica de guardado (simulada)
          // Simulamos error si el texto contiene la palabra "ERROR"
          const huboError = texto.includes("ERROR");

          if (huboError) {
              // Caso ERROR
              actualizarEstadoFila(fila, "ERROR");
              // No guardamos en localStorage ni en array
          } else {
              // Caso OK
              actualizarEstadoFila(fila, "OK");
              
              // Actualizar estado 'real' y guardar
              nuevaPregunta.estado = "OK";
              preguntasGuardadas.push(nuevaPregunta);
              
              // Guardar en LocalStorage
              localStorage.setItem("preguntas", JSON.stringify(preguntasGuardadas));
          }

          // Decrementar operaciones pendientes
          operacionesPendientes--;
          actualizarEstadoBtnAtras();

      }, 5000);
  });

  // Funciones Auxiliares UI

  function actualizarEstadoBotonCuestionario() {
      if (preguntasGuardadas.length > 0) {
          btnCuestionario.disabled = false;
      } else {
          btnCuestionario.disabled = true;
      }
  }

  function actualizarEstadoBtnAtras() {
      if (operacionesPendientes > 0) {
          btnAtras.disabled = true;
      } else {
          btnAtras.disabled = false;
      }
  }

  function agregarFilaTabla(pregunta) {
      const tr = document.createElement("tr");
      
      tr.innerHTML = `
        <td>Pregunta ${pregunta.numero}</td>
        <td>${pregunta.respuesta}</td>
        <td>${pregunta.puntos}</td>
        <td>${pregunta.estado}</td>
      `;
      tbodyTabla.appendChild(tr);
      return tr;
  }

  function actualizarEstadoFila(tr, estado) {
      const celda = tr.querySelector(".estado-celda");
      if (estado === "OK") {
          celda.innerHTML = "OK";
      } else {
          celda.innerHTML = "ERROR";
      }
  }

  function actualizarTablaDesdeMemoria() {
      tbodyTabla.innerHTML = "";
      preguntasGuardadas.forEach(p => {
          const tr = document.createElement("tr");
          tr.innerHTML = `
            <td>Pregunta ${p.numero}</td>
            <td>${p.respuesta}</td>
            <td>${p.puntos}</td>
            <td>OK</td>
          `;
          tbodyTabla.appendChild(tr);
      });
  }

});
