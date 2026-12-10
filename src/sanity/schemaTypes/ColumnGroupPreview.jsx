'use client'

import { useEffect, useState } from 'react'
import { useClient } from 'sanity'

// A Modular Content group's row in the list: its title first, then a
// thumbnail of every image in its columns, then the name of every video, so
// a group can be found at a glance while dragging the list into order. The
// row grows to hold what it has. columnsContentField's `prepare` gathers the
// pieces; this draws them.
//
// Plain markup rather than Sanity UI, which is not a direct dependency here.
// The colours are Sanity's own theme variables, so the row follows the
// studio's light and dark modes.

// The row's name: its own title, or failing that the opening of its first
// line of text, or failing that how many columns it has.
export const groupTitle = (intro, text, columns) =>
  intro || text || `${columns || 2} Column${Number(columns) === 1 ? '' : 's'}`

const THUMBS_MAX = 12

// image-<hash>-<w>x<h>-<format> to a small cropped thumbnail on Sanity's
// image CDN.
const thumbUrl = (ref, projectId, dataset) => {
  const m = /^image-(\w+)-(\d+x\d+)-(\w+)$/.exec(ref || '')
  if (!m) return null
  return `https://cdn.sanity.io/images/${projectId}/${dataset}/${m[1]}-${m[2]}.${m[3]}?w=160&h=104&fit=crop&auto=format`
}

// Every video name looked up so far, by provider and id, so a row that
// remounts (the list collapsing and opening, scrolling back into view) has
// its names at once. null means asked and not found.
const videoNames = new Map()
const videoKey = (v) => (v.gumlet ? `gumlet:${v.gumlet}` : v.vimeo ? `vimeo:${v.vimeo}` : null)
const videoFallback = (v) => (v.gumlet ? `Gumlet ${v.gumlet}` : v.vimeo ? `Vimeo ${v.vimeo}` : 'Video')

function useVideoNames(videos) {
  const [, setFound] = useState(0)
  const missing = [...new Set(videos.map(videoKey).filter((k) => k && !videoNames.has(k)))]
  const key = missing.join(',')
  useEffect(() => {
    if (!key) return
    let live = true
    Promise.all(
      key.split(',').map((k) => {
        const [provider, id] = k.split(':')
        return fetch(`/api/video-title?${provider}=${encodeURIComponent(id)}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => videoNames.set(k, d?.title || null))
          .catch(() => videoNames.set(k, null))
      }),
    ).then(() => live && setFound((n) => n + 1))
    return () => {
      live = false
    }
  }, [key])
}

export function ColumnGroupPreview(props) {
  const { intro, text, columns, images = [], videos = [] } = props
  const client = useClient({ apiVersion: '2024-01-01' })
  const { projectId, dataset } = client.config()
  useVideoNames(videos)

  const title = groupTitle(intro, text, columns)
  const thumbs = images.slice(0, THUMBS_MAX)
  const more = images.length - thumbs.length

  return (
    <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
      <div
        style={{
          fontSize: 14,
          fontWeight: 600,
          lineHeight: 1.3,
          color: 'var(--card-fg-color)',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {title}
      </div>

      {thumbs.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          {thumbs.map((ref, i) => {
            const src = thumbUrl(ref, projectId, dataset)
            return src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${ref}-${i}`}
                src={src}
                alt=""
                width={80}
                height={52}
                loading="lazy"
                style={{
                  width: 80,
                  height: 52,
                  objectFit: 'cover',
                  borderRadius: 3,
                  background: 'rgba(127,127,127,0.15)',
                  display: 'block',
                }}
              />
            ) : null
          })}
          {more > 0 && (
            <span style={{ fontSize: 12, color: 'var(--card-muted-fg-color)' }}>+{more} more</span>
          )}
        </div>
      )}

      {videos.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {videos.map((v, i) => {
            const k = videoKey(v)
            const name = (k && videoNames.get(k)) || videoFallback(v)
            return (
              <div
                key={`${k}-${i}`}
                style={{
                  fontSize: 13,
                  color: 'var(--card-muted-fg-color)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                <span aria-hidden style={{ marginRight: 6 }}>
                  ▶
                </span>
                {name}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
