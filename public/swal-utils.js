(function attachTauroSwal(globalScope) {
  function hasSwal() {
    return typeof globalScope.Swal !== 'undefined';
  }

  function fallbackAlert(message) {
    globalScope.alert(String(message || ''));
  }

  async function success(title, text) {
    if (!hasSwal()) {
      fallbackAlert(text || title);
      return;
    }

    await globalScope.Swal.fire({
      icon: 'success',
      title: title || 'Operacion completada',
      text: text || '',
      confirmButtonText: 'Aceptar',
    });
  }

  async function error(title, text) {
    if (!hasSwal()) {
      fallbackAlert(text || title);
      return;
    }

    await globalScope.Swal.fire({
      icon: 'error',
      title: title || 'Ocurrio un error',
      text: text || '',
      confirmButtonText: 'Entendido',
    });
  }

  async function warning(title, text) {
    if (!hasSwal()) {
      fallbackAlert(text || title);
      return;
    }

    await globalScope.Swal.fire({
      icon: 'warning',
      title: title || 'Atencion',
      text: text || '',
      confirmButtonText: 'Aceptar',
    });
  }

  async function confirm(options) {
    if (!hasSwal()) {
      return globalScope.confirm((options && (options.text || options.title)) || 'Confirmar');
    }

    const result = await globalScope.Swal.fire({
      icon: (options && options.icon) || 'question',
      title: (options && options.title) || 'Confirmar accion',
      text: (options && options.text) || '',
      showCancelButton: true,
      confirmButtonText: (options && options.confirmButtonText) || 'Aceptar',
      cancelButtonText: (options && options.cancelButtonText) || 'Cancelar',
      reverseButtons: true,
      focusCancel: true,
    });

    return Boolean(result.isConfirmed);
  }

  function toast(message, icon) {
    if (!hasSwal()) {
      return;
    }

    const Toast = globalScope.Swal.mixin({
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 2500,
      timerProgressBar: true,
    });

    Toast.fire({
      icon: icon || 'info',
      title: message || '',
    });
  }

  globalScope.TauroSwal = {
    success,
    error,
    warning,
    confirm,
    toast,
  };
}(window));