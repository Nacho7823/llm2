# ModLM Chat App

Esta es una aplicación de chat modular que soporta extensiones de terceros y herramientas MCP (Model Context Protocol).

## Estructura del Proyecto

```
app  
├── frontend (Vite + React + TS)
│   ├── src
│   │   ├── components
│   │   │   ├── ChatBox.tsx
│   │   │   ├── SideBarHistory.tsx
│   │   │   ├── Settings.tsx
│   │   │   ├── RightSidebar.tsx
│   │   │   └── ExtensionLoader.tsx
│   │   ├── pages
│   │   │   ├── ChatPage.tsx
│   │   │   ├── ExtensionsPage.tsx
│   │   │   ├── ExtensionUIPage.tsx
│   │   │   └── SettingsPage.tsx
│   │   ├── services
│   │   │   ├── llmService.ts
│   │   │   ├── extensionsService.ts
│   │   │   └── configService.ts
│   │   ├── hooks
│   │   │   ├── useChat.ts
│   │   │   ├── useExtensions.ts
│   │   │   └── useConfig.ts
│   │   └── store
│   │       ├── chatStore.ts
│   │       ├── extensionsStore.ts
│   │       └── configStore.ts
├── backend (Fastify + TS)
│   ├── src
│   │   ├── apis
│   │   │   ├── api.ts
│   │   │   ├── extensionsApi.ts
│   │   │   ├── llmApi.ts
│   │   │   └── mcpApi.ts
│   │   ├── extensions
│   │   │   └── extensions.ts
│   │   ├── llms
│   │   │   └── llm.ts
│   │   ├── config.ts
│   │   └── index.ts
├── extensions (Top-level extensions)
│   ├── flowManager
│   ├── folderDiffViewer
│   └── subagentsflows
└── shared
    └── types
        ├── llm.ts
        ├── config.ts
        └── extensions.ts
```

```mermaid
mindmap
  root((ModLM))
    frontend
      components
        ChatBox
        SideBarHistory
        Settings
        RightSidebar
        ExtensionLoader
      pages
        ChatPage
        ExtensionsPage
        ExtensionUIPage
        SettingsPage
    backend
      apis
        ExtensionsAPI
        LLMAPI
        mcpAPI
      llms
        LLMCore
      extensions
        DiscoveryService
    shared
      types
        LLM
        Config
        Extensions
```

## Arquitectura y Comunicación

Los componentes son genéricos y deben estar contenidos en elementos de `pages`.
*   Las **pages** solo se comunican con los **hooks**.
*   Los **hooks** coordinan el estado global (**store**) y se comunican con los **servicios**.
*   Los **servicios** realizan las llamadas a las APIs del backend.

### Diagramas de Flujo

#### Estructura de Componentes
```mermaid
flowchart TB

    subgraph App
        subgraph UI
            subgraph SideBarHistory
                history
            end
            chatUI
            subgraph settingsUI
                extensionsSettings
                mcpSettings
                llmSettings
            end
            subgraph ExtensionsUI
                iframe[Extension Iframe]
            end
        end

        subgraph Backend
            subgraph apis
                llmApi
                extensionsApi
                mcpApi
            end
            subgraph llms
                chats
                tools[MCP Tools]
            end
            config[(Config JSON)]
        end
    end

    chatUI <--> llmApi
    iframe <--> extensionsApi
    mcpApi <--> tools
    llmApi --> tools
```

#### Flujo de Datos
```mermaid
flowchart LR
    subgraph frontend
        Pages --> Hooks
        Hooks --> Services
        Hooks --> Store
    end

    subgraph backend
        API --> LLM
        API --> Extensions
        API --> MCP
        LLM --> MCP
    end

    Services <--> API
```

## Estándares y Tipos
Todos los tipos compartidos entre el frontend y el backend se encuentran en `shared/types`. Esto asegura consistencia en las interfaces de datos a lo largo de toda la aplicación.

## Extensiones y MCP
*   **Extensiones**: Se cargan en un iframe y se comunican con el backend a través de un puente API que permite acceso controlado al sistema de archivos, ejecución de bash y llamadas al LLM. Cada extensión puede tener su propia pantalla dedicada.
*   **MCP (Model Context Protocol)**: Permite conectar capacidades externas al chat. Soporta servidores remotos (HTTP/SSE) y locales (Stdio). Las herramientas de los servidores MCP habilitados se inyectan automáticamente en el contexto del LLM durante el chat.
