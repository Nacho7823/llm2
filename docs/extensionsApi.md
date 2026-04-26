# TODO

Las extensiones deben tienen una pantalla dedicada en el front

y exponen herramientas que el llm puede usar.

ademas una herramienta puede mostrar una interfaz html

Apis que se deben exponer para darle libertad a las extensiones:

/filesystem
/llmapi/v1
/bash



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







