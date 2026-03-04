// Función para verificar el estado del servidor
async function checkHealth() {
    const statusBox = document.getElementById('status');
    statusBox.textContent = 'Verificando...';
    statusBox.className = 'status-box';
    
    try {
        const response = await fetch('/health');
        const data = await response.json();
        
        statusBox.className = 'status-box success';
        statusBox.innerHTML = `
            <strong>✅ Servidor Activo</strong><br>
            Estado: ${data.status}<br>
            Timestamp: ${new Date(data.timestamp).toLocaleString('es-MX')}
        `;
    } catch (error) {
        statusBox.className = 'status-box error';
        statusBox.innerHTML = `
            <strong>❌ Error</strong><br>
            No se pudo conectar al servidor.<br>
            ${error.message}
        `;
    }
}

// Verificar estado al cargar la página
window.addEventListener('DOMContentLoaded', () => {
    console.log('Página cargada correctamente');
    console.log('Backend: http://localhost:3000');
});
