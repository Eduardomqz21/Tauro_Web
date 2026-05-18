// app.js - Tauro_Web
async function cmdAceptar_Click() {
    const notify = window.TauroSwal;

    // 1. Capturamos los elementos (Igual a los controles de VB6)
    const txtUsuario = document.getElementById("txtUsuario");
    const txtPassword = document.getElementById("txtPassword");

    // 2. Verificamos que los elementos existan para evitar el error de línea 20
    if (!txtUsuario || !txtPassword) {
        console.error("Error: No se encontraron los inputs en el HTML. Revisa los IDs.");
        return;
    }

    // 3. Validaciones (MsgBox de VB6)
    if (txtUsuario.value.trim() === "") {
        await notify.warning("Dato requerido", "Debe ingresar un nombre de usuario.");
        txtUsuario.focus();
        return;
    }

    if (txtPassword.value.trim() === "") {
        await notify.warning("Dato requerido", "Debe ingresar la contraseña.");
        txtPassword.focus();
        return;
    }

    try {
        // 4. Petición al servidor (Línea 20 aproximada)
        const response = await fetch('/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                user: txtUsuario.value, 
                pass: txtPassword.value 
            })
        });

        const data = await response.json();

        if (response.ok && data.success && data.token) {
            // Login exitoso
            sessionStorage.setItem('tauro_admin_usuario', txtUsuario.value.trim());
            sessionStorage.setItem('tauro_admin_token', data.token);
            sessionStorage.setItem('tauro_admin_is_admin', String(data.isAdmin));
            window.location.replace('/dashboard'); 
        } else {
            await notify.error("Acceso denegado", data.message || "Usuario o contraseña incorrectos.");
        }
    } catch (error) {
        console.error("Error en la conexión:", error);
        await notify.error("Error de conexion", "Error al conectar con el servidor.");
    }
}

function cmdCancelar_Click() {
    document.getElementById("txtUsuario").value = "";
    document.getElementById("txtPassword").value = "";
}