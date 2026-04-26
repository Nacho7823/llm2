import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ExtensionLoader } from '../components/ExtensionLoader'
import { extensionsService } from '../services/extensionsService'

export function ExtensionUIPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [manifest, setManifest] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadManifest() {
      if (!id) return
      try {
        const m = await extensionsService.getManifest(id)
        setManifest(m)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    loadManifest()
  }, [id])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <span className="text-[var(--text)]">Loading...</span>
      </div>
    )
  }

  if (!manifest?.ui) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <span className="text-[var(--text)]">Extension has no UI</span>
        <button
          onClick={() => navigate('/extensions')}
          className="px-4 py-2 bg-[var(--accent)] text-white rounded"
        >
          Back to Extensions
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-[var(--bg)]">
      <header className="flex items-center justify-between px-4 py-2 border-b border-[var(--border)] bg-[var(--bg)]">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/extensions')}
            className="p-2 hover:bg-[var(--border)] rounded-lg transition-colors text-[var(--text)]"
            title="Back to Extensions"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <div className="h-6 w-[1px] bg-[var(--border)] mx-1" />
          <h1 className="text-sm font-semibold text-[var(--text-h)] truncate max-w-[200px]">
            {manifest.name}
          </h1>
        </div>
        
        <div className="flex items-center gap-2">
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--border)] text-[var(--text)] opacity-70">
            v{manifest.version}
          </span>
        </div>
      </header>
      
      <div className="flex-1 min-h-0 overflow-hidden">
        <ExtensionLoader extensionId={id!} />
      </div>
    </div>
  )
}
