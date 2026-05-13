(function () {
  const DEMO_DATA = {
    idContribuyente: '990101',
    rfc: 'MOCK990101AA1',
    nombre: 'Juan',
    apellidoPaterno: 'Perez',
    apellidoMaterno: 'Prueba',
    nombreCompleto: 'Juan Perez Prueba',
    personaMoral: '0',
    sexo: 'H',
    regimenFiscal: 'G03',
    domicilio: 'Av. Demo 123',
    exterior: '123',
    interior: '4B',
    colonia: 'Centro',
    cp: '64000',
    ciudad: 'Monterrey',
    municipio: 'Monterrey',
    estado: 'Nuevo Leon',
    pais: 'Mexico',
    email: 'juan.perez.prueba@example.com',
    telefonoCasa: '8185550101',
    telefonoTrabajo: '8185550202',
    claveUsuario: 'DEM',
    idSistema: '1'
  };

  let driverInstance = null;

  function getDriverFactory() {
    return window.driver?.js?.driver || window.driverjs?.driver || null;
  }

  function ensureStyleTag() {
    if (document.getElementById('tauro-tour-style')) return;

    const style = document.createElement('style');
    style.id = 'tauro-tour-style';
    style.textContent = `
      .tauro-tour-popover {
        border-radius: 22px;
        border: 1px solid rgba(14, 116, 144, 0.18);
        background: linear-gradient(180deg, #ffffff 0%, #f0fdfa 100%);
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.18);
      }

      .tauro-tour-popover .driver-popover-title {
        font-weight: 800;
        color: #0f172a;
      }

      .tauro-tour-popover .driver-popover-description {
        color: #334155;
        line-height: 1.55;
      }

      .tauro-tour-popover .driver-popover-footer button {
        border-radius: 999px !important;
      }
    `;
    document.head.appendChild(style);
  }

  function getElement(selector) {
    return document.querySelector(selector);
  }

  function triggerClick(selector) {
    getElement(selector)?.click();
  }

  function setValue(selector, value) {
    const element = getElement(selector);
    if (!element) return;

    const prototype = Object.getPrototypeOf(element);
    const descriptor = Object.getOwnPropertyDescriptor(prototype, 'value') || Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    if (descriptor?.set) {
      descriptor.set.call(element, value);
    } else {
      element.value = value;
    }

    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function setSelectValue(selector, value) {
    const element = getElement(selector);
    if (!element) return;
    element.value = value;
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function setText(selector, value) {
    const element = getElement(selector);
    if (!element) return;
    element.textContent = value;
  }

  function openModuleForTour(tabSelector) {
    triggerClick(tabSelector);
  }

  function fillAltaDemo() {
    setValue('#formAlta [name="IdContribuyente"]', DEMO_DATA.idContribuyente);
    setValue('#formAlta [name="RFC"]', DEMO_DATA.rfc);
    setValue('#formAlta [name="Nombre"]', DEMO_DATA.nombre);
    setValue('#formAlta [name="ApellidoPaterno"]', DEMO_DATA.apellidoPaterno);
    setValue('#formAlta [name="ApellidoMaterno"]', DEMO_DATA.apellidoMaterno);
    setSelectValue('#formAlta [name="PersonaMoral"]', DEMO_DATA.personaMoral);
    setSelectValue('#formAlta [name="Sexo"]', DEMO_DATA.sexo);
    setValue('#formAlta [name="RegimenFiscal"]', DEMO_DATA.regimenFiscal);
    setValue('#formAlta [name="Domicilio"]', DEMO_DATA.domicilio);
    setValue('#formAlta [name="Exterior"]', DEMO_DATA.exterior);
    setValue('#formAlta [name="Interior"]', DEMO_DATA.interior);
    setValue('#formAlta [name="Colonia"]', DEMO_DATA.colonia);
    setValue('#formAlta [name="CP"]', DEMO_DATA.cp);
    setValue('#formAlta [name="Ciudad"]', DEMO_DATA.ciudad);
    setValue('#formAlta [name="Municipio"]', DEMO_DATA.municipio);
    setValue('#formAlta [name="Estado"]', DEMO_DATA.estado);
    setValue('#formAlta [name="Pais"]', DEMO_DATA.pais);
    setValue('#formAlta [name="Email"]', DEMO_DATA.email);
    setValue('#formAlta [name="TelefonoCasa"]', DEMO_DATA.telefonoCasa);
    setValue('#formAlta [name="TelefonoTrabajo"]', DEMO_DATA.telefonoTrabajo);
    setValue('#formAlta [name="ClaveUsuario"]', DEMO_DATA.claveUsuario);
    setValue('#formAlta [name="IdSistema"]', DEMO_DATA.idSistema);
    setText('#altaStatus', 'Datos ficticios cargados para la demostración del alta.');
  }

  function fillBusquedaDemo() {
    setValue('#searchTerm', DEMO_DATA.rfc);
    setText('#searchStatus', 'Búsqueda simulada con RFC ficticio, sin consultar la base real.');
  }

  function fillPagosDemo() {
    setValue('#adeudosTermino', DEMO_DATA.nombreCompleto);
    setText('#pagoStatus', 'Consulta de adeudos preparada con datos ficticios.');
  }

  function fillHistorialDemo() {
    setText('#historialStatus', 'Historial simulado para fines de demostración y auditoría.');
  }

  function createDriver() {
    const driverFactory = getDriverFactory();
    if (!driverFactory) {
      throw new Error('Driver.js no está cargado.');
    }

    driverInstance = driverFactory({
      showProgress: true,
      smoothScroll: true,
      allowClose: true,
      allowKeyboardControl: true,
      overlayOpacity: 0.62,
      stagePadding: 10,
      stageRadius: 18,
      popoverClass: 'tauro-tour-popover',
      nextBtnText: 'Siguiente',
      prevBtnText: 'Anterior',
      doneBtnText: 'Finalizar',
      steps: [
        {
          element: 'header',
          popover: {
            title: 'Paso 1. Bienvenida',
            description: 'Bienvenido a Tauro Web. Este recorrido de prueba te muestra el flujo principal usando datos ficticios.',
            side: 'bottom',
            align: 'center'
          }
        },
        {
          element: '#formAlta',
          disableActiveInteraction: true,
          onHighlightStarted: () => {
            openModuleForTour('#tabAlta');
          },
          popover: {
            title: 'Paso 2. Alta - Navegación',
            description: 'Se abre la pestaña de Alta para registrar contribuyentes. Aquí vive el formulario principal del alta.',
            side: 'top',
            align: 'start'
          }
        },
        {
          element: '#formAlta button[type="submit"]',
          disableActiveInteraction: true,
          onHighlightStarted: () => {
            openModuleForTour('#tabAlta');
            fillAltaDemo();
          },
          popover: {
            title: 'Paso 3. Alta - Llenado automático',
            description: 'El tour llena automáticamente RFC, nombre y apellidos con datos ficticios antes de resaltar el botón de guardado.',
            side: 'top',
            align: 'center'
          }
        },
        {
          element: '#btnBuscar',
          disableActiveInteraction: true,
          onHighlightStarted: () => {
            openModuleForTour('#tabBusqueda');
            fillBusquedaDemo();
          },
          popover: {
            title: 'Paso 4. Búsqueda - Navegación y llenado',
            description: 'Se cambia a Búsqueda y se captura el RFC ficticio para mostrar cómo se localiza un contribuyente.',
            side: 'bottom',
            align: 'start'
          }
        },
        {
          element: '#btnBuscarAdeudosContribuyente',
          disableActiveInteraction: true,
          onHighlightStarted: () => {
            openModuleForTour('#tabPagos');
            fillPagosDemo();
          },
          popover: {
            title: 'Paso 5. Pagos - Navegación y llenado',
            description: 'En Adeudos y Pago se consulta el adeudo del contribuyente. El tour llena el criterio con el nombre ficticio.',
            side: 'bottom',
            align: 'start'
          }
        },
        {
          element: '#btnPagar',
          disableActiveInteraction: true,
          onHighlightStarted: () => {
            openModuleForTour('#tabPagos');
            fillPagosDemo();
          },
          popover: {
            title: 'Paso 6. Pagos - Pagar',
            description: 'Al pulsar este botón se registra el pago y se genera o imprime el recibo correspondiente.',
            side: 'top',
            align: 'center'
          }
        },
        {
          element: '#tblHistorialPagos',
          disableActiveInteraction: true,
          onHighlightStarted: () => {
            openModuleForTour('#tabHistorial');
            fillHistorialDemo();
          },
          popover: {
            title: 'Paso 7. Historial',
            description: 'Aquí queda el registro definitivo para auditoría. El recorrido termina en el historial de pagos.',
            side: 'top',
            align: 'center'
          }
        }
      ]
    });

    return driverInstance;
  }

  async function startTourPrueba() {
    ensureStyleTag();

    if (!driverInstance) {
      createDriver();
    }

    driverInstance.drive();
  }

  window.startTourPrueba = startTourPrueba;
})();