/** @typedef {{ name: string, passed: bool }} Course */

/**
 * Obtiene el nombre completo de una materia desde un elemento.
 * Intenta leer el atributo `title` (que suele tener el nombre sin truncar),
 * y usa textContent como fallback.
 * @param {HTMLElement} el
 * @returns {string}
 */
function getFullName(el) {
  const titleFromEl = el.getAttribute("title");
  if (titleFromEl) return titleFromEl.trim();

  const link = el.querySelector("a");
  if (link) {
    const titleFromLink = link.getAttribute("title");
    if (titleFromLink) return titleFromLink.trim();
  }

  return el.textContent?.trim() ?? "";
}

/** Obtiene un arreglo de las materias del estado académico. */
function getCourses() {
  const coursesTable = document.querySelectorAll("table > tbody > tr");

  /** @type {Course[]} */
  let courses = [];

  coursesTable.forEach((rowNode) => {
    // Una materia está aprobada en la carrera si dice "Aprobada con ..."
    // o "Ap. directa" / "Ap. Directa en ...". "Aprobada en ..." es de
    // seminario y NO se cuenta.
    const nameTd = rowNode.children[1];
    const name = getFullName(nameTd);
    const status = rowNode.children[2].textContent;
    const passed =
      status.includes("Aprobada con") ||
      status.toLowerCase().includes("ap. directa");

    courses.push({ name, passed });
  });

  return courses;
}

// Se persisten materias del estado académico en el item 'courses' del
// storage, para que otras vistas del SYSACAD puedan acceder a esos
// datos. Ej: para medir el progreso en "Materias del plan".
const courses = getCourses();
chrome.storage.local.set({ courses });

