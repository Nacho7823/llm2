# TODO

Las extensiones deben tienen una pantalla dedicada en el front

y exponen herramientas que el llm puede usar.

ademas una herramienta puede mostrar una interfaz html

Apis que se deben exponer para darle libertad a las extensiones:

/filesystem
/llmapi/v1 (proxy interno obsoleto/secundario)
/api/openai/v1/chat/completions (Proxy compatible con el estándar OpenAI para integraciones y clientes genéricos)
/bash
/mcp (accesible vía el puente /api/extensions/:id/call con mcp.listTools y mcp.callTool)



Ejemplos de extensiones(no implementar, solo para entender el concepto):

gitdiffviewer: muestra las diferencias entre dos ramas o commits, y permite hacer comentarios en cada diferencia. El llm puede usar esta herramienta para entender los cambios en el código y dar feedback o sugerencias.
en la pantalla dedicada de esta extension el usuario puede ver los archivos y los cambios
(esta extension debe poder acceder a bash o al filesystem)


3d viewer: muestra escenas en 3d y permite al usuario interactuar con ellas. El llm puede usar esta herramienta para visualizar datos complejos o para crear contenido visual. 
(esta extension debe poder mostrar contenido html)


SubagentFlows: el llm puede crear o llamar flujos de subagentes para delegar tareas específicas a otros agentes. 
Por ejemplo:
- si el llm necesita recopilar información de una base de datos, puede crear un subagente que se encargue de esa tarea y luego integrar los resultados en su respuesta final. 
- El llm puede crear un flujo de agentes para crear un proyecto o planificarlo
- El usuario puede crear flujos de agentes usando una interfaz visual con grafos y puede pedirle al llm que modifique o lo ayude
(esta extension debe poder mostrar contenido html y crear subagentes, por esto mismo se expone /llmapi/v1)

## Documentación de Nuevos Estándares

### Proxy OpenAI Compatible (`/api/openai/v1/chat/completions`)
Para dar mayor flexibilidad a las extensiones (o clientes externos), se expone un endpoint compatible con la API de OpenAI.
- **Ruta**: `POST /api/openai/v1/chat/completions`
- **Funcionalidad**: Acepta el formato estándar de mensajes de OpenAI (`[{ role: 'user', content: '...' }]`) y el flag `stream: true/false`.
- **Integración**: Funciona como un proxy transparente hacia el LLM configurado globalmente en el sistema, lo que significa que el modelo subyacente puede ser Anthropic, Google u Ollama, pero la extensión interactúa como si fuera OpenAI. Devuelve respuestas bajo el estándar de `chat.completion` y `chat.completion.chunk`.

### Integración de MCP para Extensiones (`/api/extensions/:id/call`)
Se extendió el puente de API de las extensiones para permitirles consumir herramientas MCP.
- **Módulo**: `mcp`
- **Acciones Disponibles**:
  - `mcp.listTools`: Retorna la lista consolidada de todas las herramientas proporcionadas por los servidores MCP habilitados en el backend.
  - `mcp.callTool`: Permite invocar remotamente una herramienta, pasando `toolName` y `arguments`.
- **Beneficio**: Las extensiones ricas en UI (como constructores de flujos, o interfaces especializadas) pueden descubrir herramientas externas disponibles y ejecutarlas sin implementar sus propios clientes MCP.
