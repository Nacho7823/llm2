# Administrador RAG (Mock Interface)

Este documento describe el diseño de la interfaz de administración para el sistema RAG.

## Objetivo
Proporcionar una interfaz visual (Mock) para gestionar documentos del workspace, visualizar su estado de sincronización con el RAG, interactuar mediante un chat y permitir el cambio de motor de búsqueda/generación.

## Componentes de la Interfaz

### 1. Panel Lateral de Documentos (Izquierda)
*   **Visualización:** Lista de archivos detectados en el workspace.
*   **Estado:** Icono de check (✅) para documentos ya indexados en el RAG y botón de suma (+) o etiqueta "Pendiente" para los que no.
*   **Interacción:** Al hacer clic en un documento, se abre el visor en el panel derecho.

### 2. Panel de Chat (Centro)
*   **Historial:** Burbujas de chat para mensajes del usuario y del sistema/bot.
*   **Fuentes:** Las respuestas del bot incluyen enlaces a las fuentes (documentos) utilizados para generar la respuesta.
*   **Entrada:** Caja de texto para consultas con botón de envío.

### 3. Visor de Documentos (Derecha)
*   **Comportamiento:** Panel colapsable que se activa al seleccionar un documento o hacer clic en una fuente del chat.
*   **Contenido:** Simulación del contenido textual del archivo.

### 4. Cabecera (Header)
*   **Selector de Motor:** Un menú desplegable para cambiar entre diferentes motores (LightRAG, ChromaDB, OpenAI).

## Tecnologías Utilizadas
*   HTML5 / CSS3 (Tailwind CSS para estilos rápidos).
*   FontAwesome para iconos.
*   JavaScript nativo para la lógica del mock (apertura de paneles, cambio de etiquetas).

## Estado Actual
*   [index.html](../../../extensions/generalRAG/index.html) contiene la implementación completa del mock.
