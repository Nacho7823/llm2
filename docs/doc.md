# Chat App

Esta aplicacion es una app de chat

soporta extensiones de terceros



## folder structure
```
app  
├── frontend  
│   ├── components  
│   │   ├── ChatBox.tsx
│   │   ├── SideBarHistory.tsx
│   │   └── Settings.tsx
│   ├── pages
│   │   ├── ChatPage.tsx
│   │   ├── ExtensionsPage.tsx
│   │   └── SettingsPage.tsx
│   ├── services
│   │   ├── llmService.ts
│   │   ├── extensionsService.ts
│   │   └── configService.ts
│   ├── hooks
|   │   ├── useChat.ts
|   │   ├── useExtensions.ts
|   │   └── useConfig.ts
│   ├── store
│   │   ├── chatStore.ts
│   │   ├── extensionsStore.ts
│   │   └── configStore.ts
│   ├── utils
│   │   └── utils.ts
│   └── App.ts
├── backend
│   ├── apis
│   │   └── apis.py
│   ├── llms
│   │   ├── llm.py
│   │   └── extensions.py
│   └── config.py
├── shared
│   └── types
│       ├── llm.ts
│       ├── llm.py
│       ├── config.ts
│       ├── config.py
│       ├── extensions.ts
│       └── extensions.py
├── package.json    
```

```mermaid
mindmap
  root((App))
    frontend
      components
        ChatBox.tsx
        SideBarHistory.tsx
        Settings.tsx
      pages
        ChatPage.tsx
        ExtensionsPage.tsx
        SettingsPage.tsx
      services
        llmService.ts
        extensionsService.ts
        configService.ts
      hooks
        useChat.ts
        useExtensions.ts
        useConfig.ts
      store
        chatStore.ts
        extensionsStore.ts
        configStore.ts
      utils
        utils.ts
    backend
      apis
        api.py
      llms
        llm.py
        extensions.py
      config.py

```

Los componentes son genericos
Los componentes deben estar en algun elemento de pages
las pages solo se comunican con los hooks
los hooks se pueden comunicar con los servicios y con los store
Los servicios se comunican con las apis y con los managers




## Diagrams

structure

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
            _folderDiffViewer
            _FlowManager
        end
    end

    subgraph Backend
        subgraph apis
            llmApi
            extensionsApi
        end

        subgraph llms
            chats
            subgraph Extensions
                _folderDiffViewerPage
                _FlowManagerPage
            end
        end

        config
    end
end


```





![alt text](image.png)
[Ver diagrama excalidraw](./b.md)


## Estandar
ver [/shared/types](../shared/types)


```mermaid
flowchart LR
    

subgraph backend

    api.py
    subgraph llms
        llm.py
        extensions.py
    end
    config.py

    api.py --> extensions.py
    api.py --> llm.py
end

subgraph frontend
    subgraph components
        ChatBox.tsx
        SideBarHistory.tsx
        Settings.tsx
    end
    subgraph pages
        ChatPage.tsx
        ExtensionsPage.tsx
        SettingsPage.tsx
    end

    subgraph hooks
        useChat.ts
        useExtensions.ts
        useConfig.ts
    end

    subgraph services
        llmService.ts
        extensionsService.ts
        configService.ts
    end

    subgraph store
        chatStore.ts
        extensionsStore.ts
        configStore.ts
    end

    ChatPage.tsx --> ChatBox.tsx  
    ChatPage.tsx --> SideBarHistory.tsx
    ExtensionsPage.tsx --> SideBarHistory.tsx
    SettingsPage.tsx --> Settings.tsx
    SettingsPage.tsx --> SideBarHistory.tsx

    ChatPage.tsx --> useChat.ts
    ExtensionsPage.tsx --> useExtensions.ts
    SettingsPage.tsx --> useConfig.ts

    SideBarHistory.tsx --> useChat.ts
    SideBarHistory.tsx --> useExtensions.ts

    useChat.ts --> llmService.ts
    useExtensions.ts --> extensionsService.ts
    useConfig.ts --> configService.ts

    useChat.ts --> chatStore.ts
    useExtensions.ts --> extensionsStore.ts
    useConfig.ts --> configStore.ts

end    

llmService.ts --> api.py
extensionsService.ts --> api.py
useConfig.ts --> config.py


```
```mermaid
graph LR

chat <-->|msg| llmService

llmService <--> api

extension <--> extensionsService

extensionsService <--> api

api --> llm.py
api --> extensions.py


```
