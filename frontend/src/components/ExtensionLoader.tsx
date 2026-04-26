import { useEffect, useRef, useState } from 'react'

interface ExtensionLoaderProps {
  extensionId: string
}

export function ExtensionLoader({ extensionId }: ExtensionLoaderProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [extensionUrl, setExtensionUrl] = useState<string>('')

  useEffect(() => {
    async function getExtensionUrl() {
      try {
        const response = await fetch(`/api/extensions/${extensionId}/url`)
        if (!response.ok) throw new Error('Extension not found or not enabled')
        const data = await response.json()
        setExtensionUrl(data.url)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load extension')
      }
    }
    getExtensionUrl()
  }, [extensionId])

  const handleLoad = () => {
    setLoading(false)
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <p className="text-red-500 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-[var(--accent)] text-white rounded"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full h-full relative">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg)] z-10">
          <div className="flex gap-2">
            <span className="w-3 h-3 rounded-full bg-[var(--accent)] animate-bounce" />
            <span className="w-3 h-3 rounded-full bg-[var(--accent)] animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-3 h-3 rounded-full bg-[var(--accent)] animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>
      )}
      {extensionUrl && (
        <iframe
          ref={iframeRef}
          src={extensionUrl}
          className="w-full h-full border-0"
          sandbox="allow-scripts allow-same-origin allow-modals allow-popups allow-forms"
          onLoad={handleLoad}
        />
      )}
    </div>
  )
}
