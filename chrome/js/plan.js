/**
 * `Course` representa una materia y si está aprobada o no.
 * @typedef {{ name: string, passed: bool }} Course
 */

/**
 * Retorna un arreglo con solo las materias aprobadas.
 * @param {Course[]} courses
 */
function getPassedCourses(courses) {
  if (!courses || !Array.isArray(courses)) {
    return [];
  }
  return courses.filter((course) => course.passed);
}

/**
 * Obtiene el nombre de una materia desde un elemento `<td>`.
 * Intenta leer el atributo `title` (nombre completo sin truncar).
 * Si no existe, usa textContent.
 * @param {HTMLElement} td
 * @returns {string}
 */
function getFullName(td) {
  const titleFromTd = td.getAttribute("title");
  if (titleFromTd) return titleFromTd.trim();

  const link = td.querySelector("a");
  if (link) {
    const titleFromLink = link.getAttribute("title");
    if (titleFromLink) return titleFromLink.trim();
  }

  return td.textContent?.trim() ?? "";
}

/**
 * Compara dos nombres de materias. Usa `startsWith` solo cuando los nombres
 * son largos (probablemente truncados por el SYSACAD). Para nombres cortos
 * se requiere match exacto (evita falsos positivos como "Física I" → "Física II").
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
function namesMatch(a, b) {
  const na = a.trim();
  const nb = b.trim();
  if (na === nb) return true;
  // Solo usar startsWith para nombres largos (>= 20 chars), donde
  // la truncación del SYSACAD es probable.
  const shorter = Math.min(na.length, nb.length);
  if (shorter < 20) return false;
  return na.startsWith(nb) || nb.startsWith(na);
}

/**
 * Agrega un ícono a las materias del plan ya aprobadas.
 * @param {Course[]} courses
 */
function showProgress(courses) {
  const passedCourses = getPassedCourses(courses);
  const coursesTable = document.querySelectorAll("table > tbody > tr");

  coursesTable.forEach((rowNode) => {
    const courseTdNode = rowNode.children[2];
    const courseName = getFullName(courseTdNode);

    const passed = passedCourses.some((c) => namesMatch(c.name, courseName));
    if (passed) {
      courseTdNode.insertAdjacentText("afterbegin", "✅ ");
    }
  });
}

// Tabla del HTML en la que colocar el footnote.
const tableContainer = document.querySelector("div.table-responsive");

/**
 * Retorna true si la materia es electiva/opcional.
 * Detecta "(Elec.)" incluso en nombres truncados, buscando
 * patrones como "(Elec.)", "(Elec", "(Ele", "(El" al final.
 * @param {string} courseName
 */
function isElective(courseName) {
  // Match completo.
  if (courseName.includes("(Elec.)")) return true;
  // Match parcial: el nombre termina con un fragmento de "(Elec.)".
  // Ej: "Sistemas de Gestión de Bases de Datos (E"
  //     "Sistemas de Información Geográficos (Ele"
  return /\(El(?:ec?\.?)?$/.test(courseName);
}

/**
 * Obtiene los nombres de todas las materias del plan desde la tabla
 * de la página actual ("Materias del Plan").
 * IMPORTANTE: Debe ejecutarse ANTES de showProgress() para evitar
 * que los "✅ " insertados contaminen los nombres.
 * @returns {string[]}
 */
function getPlanCourseNames() {
  const rows = document.querySelectorAll("table > tbody > tr");
  const names = [];
  rows.forEach((row) => {
    const td = row.children[2];
    if (td) {
      names.push(getFullName(td));
    }
  });
  return names;
}

/**
 * Calcula estadísticas de progreso sobre todas las materias (incluye electivas).
 * @param {string[]} planNames nombres de materias del plan (tabla actual).
 * @param {Course[]} courses materias del estado académico (storage).
 */
function getStats(planNames, courses) {
  const total = planNames.length;

  // Aprobadas: las que coinciden con aprobadas del storage.
  const passedCourses = getPassedCourses(courses);
  const passed = planNames.filter((planName) =>
    passedCourses.some((c) => namesMatch(c.name, planName)),
  ).length;

  const percentage = total > 0 ? Math.round((passed / total) * 100) : 0;

  // Log para debugging (visible en DevTools > Console).
  console.log("Michiutilidades - Progreso:", { total, passed, percentage });
  console.log("Michiutilidades - Materias del plan:", planNames);
  console.log("Michiutilidades - Aprobadas en storage:", passedCourses.map((c) => c.name));

  return { total, passed, percentage };
}

/**
 * Renderiza el gráfico de progreso.
 * @param {{ total: number, passed: number, percentage: number }} stats
 * @param {boolean} hasCourseData si hay datos de estado académico cargados.
 */
function renderChart(stats, hasCourseData) {
  const chartContainer = document.createElement("div");
  chartContainer.style.display = "flex";
  chartContainer.style.flexDirection = "column";
  chartContainer.style.alignItems = "center";
  chartContainer.style.marginBottom = "15px";
  chartContainer.style.padding = "10px";
  chartContainer.style.backgroundColor = "#f8f9fa";
  chartContainer.style.borderRadius = "8px";
  chartContainer.style.boxShadow = "0 2px 4px rgba(0,0,0,0.1)";

  // Gráfico de pastel con conic-gradient
  const size = 100;
  const pie = document.createElement("div");
  pie.style.width = `${size}px`;
  pie.style.height = `${size}px`;
  pie.style.borderRadius = "50%";
  pie.style.background = `conic-gradient(
    #4caf50 0% ${stats.percentage}%,
    #e0e0e0 ${stats.percentage}% 100%
  )`;
  pie.style.display = "flex";
  pie.style.alignItems = "center";
  pie.style.justifyContent = "center";
  pie.style.position = "relative";

  // Círculo interior para hacerlo tipo "Donut"
  const innerCircle = document.createElement("div");
  innerCircle.style.width = `${size * 0.7}px`;
  innerCircle.style.height = `${size * 0.7}px`;
  innerCircle.style.borderRadius = "50%";
  innerCircle.style.backgroundColor = "#f8f9fa";
  innerCircle.style.display = "flex";
  innerCircle.style.alignItems = "center";
  innerCircle.style.justifyContent = "center";
  innerCircle.style.fontSize = "1.2rem";
  innerCircle.style.fontWeight = "bold";
  innerCircle.style.color = "#333";
  innerCircle.innerHTML = `${stats.percentage}%`;

  pie.appendChild(innerCircle);

  // Texto de detalles
  const details = document.createElement("div");
  details.style.marginTop = "10px";
  details.style.textAlign = "center";
  details.innerHTML = `
    <h3 style="margin: 0 0 2px 0; color: #333; font-size: 1.2rem;">Progreso de la Carrera</h3>
    <p style="margin: 0; color: #666; font-size: 1.2rem;">
      Has aprobado <b>${stats.passed}</b> de <b>${stats.total}</b> materias totales.
    </p>
    <p style="margin: 2px 0 0; color: #999; font-size: 1.1rem; font-style: italic;">
      (Este progreso es estimativo ya que incluye electivas)
    </p>
  `;

  // Nota si no hay datos cargados aún.
  if (!hasCourseData) {
    details.innerHTML += `
      <p style="margin: 5px 0 0; color: #999; font-size: 0.8rem;">
        ⚠️ Visitá "Estado Académico" para cargar tus materias aprobadas.
      </p>
    `;
  }

  chartContainer.appendChild(pie);
  chartContainer.appendChild(details);

  // Insertar antes de la tabla
  tableContainer.before(chartContainer);
}

// Inicialización (corre una sola vez cuando la página carga).
chrome.storage.local
  .get(["courses", "features"])
  .then(({ courses = [], features = [] }) => {
    // IMPORTANTE: Leer nombres del plan ANTES de modificar el DOM con ✅.
    const planNames = getPlanCourseNames();

    // Feature 1: Marcar materias aprobadas (usa datos del storage).
    if (features.includes("progress")) {
      showProgress(courses);
      tableContainer.insertAdjacentHTML(
        "beforeend",
        `<p>* Un ✅ indica que la materia está aprobada en el estado académico.</p>`,
      );
    }

    // Feature 2: Gráfico de progreso de la carrera.
    if (features.includes("career_progress")) {
      const hasCourseData = courses.length > 0;
      const stats = getStats(planNames, courses);
      renderChart(stats, hasCourseData);
    }
  });


