'use client'

import Link from 'next/link'
import { useEffect, useState, type FormEvent } from 'react'

type Option = { id: string | number; name?: string; label?: string }
type PreviewBlock = {
  blockType: 'paragraph' | 'imageBlock' | 'pullQuote' | 'keyTakeaways' | 'ctaGroup'
  preview?: string
  ctas?: { label: string; href: string }[]
  alt?: string
}

type PreviewData = {
  title: string
  dek: string
  warnings: string[]
  blocks: PreviewBlock[]
  counts: {
    total: number
    paragraphs: number
    images: number
    pullQuotes: number
    keyTakeaways: number
    ctaGroups: number
  }
}

const blockLabels: Record<PreviewBlock['blockType'], string> = {
  paragraph: 'Paragraph',
  imageBlock: 'Image',
  pullQuote: 'Pull quote',
  keyTakeaways: 'Key takeaways',
  ctaGroup: 'Calls to action',
}

export default function StripoImportPage() {
  const [html, setHtml] = useState('')
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [topics, setTopics] = useState<string[]>([])
  const [authors, setAuthors] = useState<Option[]>([])
  const [topicOptions, setTopicOptions] = useState<Option[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isPreviewLoading, setIsPreviewLoading] = useState(false)
  const [result, setResult] = useState<null | { id: string | number; title: string; warnings: string[] }>(null)
  const [preview, setPreview] = useState<PreviewData | null>(null)
  const [previewInput, setPreviewInput] = useState<{ html: string; title: string } | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const res = await fetch('/api/stripo-import')
        const data = await res.json()
        if (!active) return
        if (!res.ok) throw new Error(data?.error || 'Could not load post settings.')
        setAuthors(Array.isArray(data?.authors) ? data.authors : [])
        setTopicOptions(Array.isArray(data?.topics) ? data.topics : [])
        const firstAuthor = Array.isArray(data?.authors) ? data.authors[0]?.id : ''
        if (firstAuthor) setAuthor(String(firstAuthor))
      } catch (error) {
        if (!active) return
        setError(error instanceof Error ? error.message : 'Could not load post settings.')
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const busy = isLoading || isPreviewLoading
  const previewIsCurrent = Boolean(preview && previewInput?.html === html && previewInput?.title === title)
  const canSubmit = previewIsCurrent && Boolean(preview?.blocks.length && author) && !busy

  const onPreview = async () => {
    if (!html.trim() || busy) return
    setPreview(null)
    setPreviewInput(null)
    setIsPreviewLoading(true)
    setError('')
    setResult(null)
    try {
      const res = await fetch('/api/stripo-import', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          html,
          title: title || undefined,
          previewOnly: true,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data?.error || 'Preview failed.')
        setPreview(null)
        return
      }
      setPreview(data.parsed as PreviewData)
      setPreviewInput({ html, title })
    } catch {
      setError('Preview failed. Check server logs for details.')
      setPreview(null)
    } finally {
      setIsPreviewLoading(false)
    }
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!canSubmit) return

    setIsLoading(true)
    setError('')
    setResult(null)
    try {
      const res = await fetch('/api/stripo-import', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          html,
          title: title || undefined,
          author: author || undefined,
          topics,
          status: 'draft',
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data?.error || 'Import failed.')
        return
      }
      setResult({
        id: data.post.id,
        title: data.post.title,
        warnings: data.warnings ?? [],
      })
      setHtml('')
      setTitle('')
      setPreview(null)
      setPreviewInput(null)
    } catch {
      setError('Import failed. Check server logs for details.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="ef-workspace ef-stripo">
      <header className="ef-workspace-hero">
        <div>
          <p className="ef-eyebrow">Website content</p>
          <h1>Import Stripo HTML</h1>
          <p>Preview how your newsletter converts to a post, then create a draft to edit or schedule.</p>
        </div>
        <Link className="ef-hero-site" href="/admin/collections/posts">Back to Posts <span aria-hidden="true">↗</span></Link>
      </header>

      {result && <section className="ef-panel ef-stripo-result" aria-label="Imported draft">
        <p role="status">Draft created: <strong>{result.title}</strong></p>
        {result.warnings.length > 0 && <ul>{result.warnings.map(warning => <li key={warning}>{warning}</li>)}</ul>}
        <Link className="ef-button ef-stripo-primary" href={`/admin/collections/posts/${result.id}`}>Open draft in Payload <span aria-hidden="true">↗</span></Link>
      </section>}

      <div className="ef-stripo-grid">
        <form className="ef-panel ef-stripo-form" onSubmit={onSubmit}>
          <h2>Source and post details</h2>
          <label>
            Stripo HTML
            <textarea value={html} onChange={event => setHtml(event.target.value)} rows={12} disabled={isLoading}
              placeholder="Paste the full HTML export from Stripo" spellCheck={false} />
          </label>
          <label>
            Title override (optional)
            <input value={title} onChange={event => setTitle(event.target.value)} disabled={isLoading} />
          </label>
          <label>
            Author
            <select value={author} onChange={event => setAuthor(event.target.value)} disabled={isLoading}>
              <option value="">Select an author</option>
              {authors.map(item => <option key={item.id} value={item.id}>{item.name || item.id}</option>)}
            </select>
          </label>
          {topicOptions.length > 0 && <fieldset disabled={isLoading}>
            <legend>Topics (optional)</legend>
            <div className="ef-stripo-topics">
              {topicOptions.map(item => {
                const id = String(item.id)
                return <label key={id}>
                  <input type="checkbox" checked={topics.includes(id)} onChange={event =>
                    setTopics(current => event.target.checked ? [...current, id] : current.filter(topic => topic !== id))
                  } />
                  {item.label || item.id}
                </label>
              })}
            </div>
          </fieldset>}
          {error && <p className="ef-stripo-error" role="alert">{error}</p>}
          {preview && !previewIsCurrent && <p role="status">HTML or title changed. Preview the conversion again.</p>}
          <div className="ef-stripo-actions">
            <button className={`ef-button ${previewIsCurrent ? 'ef-stripo-secondary' : 'ef-stripo-primary'}`}
              type="button" onClick={onPreview} disabled={!html.trim() || busy}>
              {isPreviewLoading ? 'Converting…' : 'Preview conversion'}
            </button>
            <button type="submit" className="ef-button ef-stripo-primary" disabled={!canSubmit}>
              {isLoading ? 'Creating draft…' : 'Create draft'}
            </button>
          </div>
        </form>

        <section className="ef-panel ef-stripo-preview" aria-label="Conversion preview" aria-busy={isPreviewLoading}>
          <h2>Conversion preview</h2>
          {!previewIsCurrent || !preview ? <p>Preview your export to review what will appear in the draft.</p> : (
            <>
              <h3>{preview.title}</h3>
              <p>{preview.dek}</p>
              <p>{preview.blocks.length} converted {preview.blocks.length === 1 ? 'block' : 'blocks'}</p>
              {preview.blocks.length === 0 && <p role="status">No supported content was found in this export.</p>}
              {preview.warnings.length > 0 && <div className="ef-stripo-warnings">
                <h3>Review before importing</h3>
                <ul>{preview.warnings.map(warning => <li key={warning}>{warning}</li>)}</ul>
              </div>}
              <ol className="ef-stripo-blocks">
                {preview.blocks.map((block, index) => (
                  <li key={index}>
                    <strong>{blockLabels[block.blockType]}</strong>
                    {block.blockType === 'imageBlock' && block.preview && /^https?:\/\//i.test(block.preview) ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={block.preview} alt={block.alt || ''} loading="lazy" referrerPolicy="no-referrer" />
                        {!block.alt && <p>Alt text missing</p>}
                        <p className="ef-stripo-url">{block.preview}</p>
                      </>
                    ) : block.ctas ? (
                      <ul>{block.ctas.map((cta, i) => <li key={i}><span>{cta.label}</span><small className="ef-stripo-url">{cta.href}</small></li>)}</ul>
                    ) : <p>{block.preview}</p>}
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      </div>
    </main>
  )
}
