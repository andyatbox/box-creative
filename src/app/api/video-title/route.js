// The name a pasted video goes by, for the studio's Modular Content rows.
//
// Gumlet's embed page carries the asset's title (the file name it was
// uploaded as, less its extension), but sends no CORS header, so the
// studio's browser cannot read it and has to ask here. Vimeo's oEmbed is
// read the same way so the studio has one place to ask.
//
// Takes an id, never a URL, so this can only ever fetch from these two
// providers.

const GUMLET = /^[a-f0-9]{24}$/i
const VIMEO = /^\d{1,12}$/

const decode = (s) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')

export async function GET(req) {
  const { searchParams } = new URL(req.url)
  const gumlet = searchParams.get('gumlet')
  const vimeo = searchParams.get('vimeo')
  try {
    let title = null
    if (gumlet && GUMLET.test(gumlet)) {
      const res = await fetch(`https://play.gumlet.io/embed/${gumlet}`, {
        next: { revalidate: 300 },
      })
      if (res.ok) {
        const html = await res.text()
        const m =
          /property="og:title"\s+content="([^"]*)"/.exec(html) ||
          /<title>([^<]*)<\/title>/.exec(html)
        title = m ? decode(m[1]).trim() || null : null
      }
    } else if (vimeo && VIMEO.test(vimeo)) {
      const res = await fetch(
        `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(`https://vimeo.com/${vimeo}`)}`,
        { next: { revalidate: 300 } },
      )
      if (res.ok) title = (await res.json())?.title || null
    } else {
      return Response.json({ error: 'Pass a gumlet or vimeo id.' }, { status: 400 })
    }
    return Response.json({ title })
  } catch {
    return Response.json({ title: null })
  }
}
