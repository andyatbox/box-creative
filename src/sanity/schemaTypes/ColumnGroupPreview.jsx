'use client'

import { useEffect, useState } from 'react'
import { useClient } from 'sanity'

// A column group's row in the list names an image by the file it was uploaded
// as (hero-shot.jpg) rather than by its format and size. The file name lives
// on the image's asset document, which a preview's `select` cannot reach
// without breaking the whole-array selections the gist is built from (see
// columnsContentField), so the row looks it up here.
//
// Every name looked up so far, by asset id, so a row that remounts (the list
// collapsing and opening, scrolling back into view) reads its names at once
// rather than flashing the stand-in first. An asset's file name never
// changes, and a new image is a new asset id. null means asked and not there
// (an asset uploaded without one), so it is not asked again.
const names = new Map()

// Each column is a string (its opening words, or a video's id) or, for a
// column that opens with an image, { image: assetId, fallback } where the
// fallback is the format and size its id carries.
const describe = (part) =>
  typeof part === 'string' ? part : names.get(part.image) || part.fallback

export const composeGist = (parts) => parts.map(describe).filter(Boolean).join('  |  ')

export const groupTitle = (intro, parts) => {
  const gist = composeGist(parts)
  return { title: intro || gist || 'Columns Item', subtitle: intro ? gist : undefined }
}

export function ColumnGroupPreview(props) {
  const { intro, parts = [], ...rest } = props
  const client = useClient({ apiVersion: '2024-01-01' })
  const [, setFound] = useState(0)

  const missing = parts
    .filter((p) => typeof p !== 'string' && !names.has(p.image))
    .map((p) => p.image)
  const key = [...new Set(missing)].join(',')

  useEffect(() => {
    if (!key) return
    let live = true
    const ids = key.split(',')
    client
      .fetch('*[_id in $ids]{_id, originalFilename}', { ids })
      .then((rows) => {
        for (const id of ids) names.set(id, null)
        for (const r of rows) names.set(r._id, r.originalFilename || null)
        if (live) setFound((n) => n + 1)
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [client, key])

  return rest.renderDefault({ ...rest, ...groupTitle(intro, parts) })
}
