// Seleccionamos el formulario
const form = document.querySelector('.login-form');

// Escuchamos el evento de envío
form.addEventListener('submit', async (event) => {
    event.preventDefault(); // Evita recargar la página

    // Capturamos valores
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value.trim();

    // Debug en frontend
    console.log("Datos capturados en frontend:", email, password);

    // Validaciones básicas
    if (!email || !password) {
        alert('Por favor ingresa tu correo y contraseña.');
        return;
    }

    // Validación de formato de correo
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        alert('El formato del correo no es válido.');
        return;
    }

    try {
        // Enviar datos al backend
        const response = await fetch('/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        // Procesar respuesta
        const data = await response.json();
        console.log("Respuesta del backend:", data);

        if (response.ok) {
            alert('Bienvenido Administrador');
            // Redirigir a dashboard
            window.location.href = '/dashboard';
        } else {
            alert(data.message || 'Credenciales incorrectas');
        }
    } catch (error) {
        console.error('Error en la petición:', error);
        alert('No se pudo conectar con el servidor.');
    }
});
