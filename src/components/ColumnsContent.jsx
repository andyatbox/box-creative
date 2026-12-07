import PortableTextRenderer from './PortableTextRenderer'
import { getVideoEmbedSrc } from '@/sanity/videoEmbed'

// The group's own title, centred over its columns with a 2px rule under it.
// The rule is the width of the words, not of the group, so it reads the same
// over one column as over three.
function Title({ text }) {
  if (!text?.trim()) return null
  return (
    <h2 className="mx-auto mb-10 w-fit max-w-full border-b-2 border-current pb-3 text-center text-xl md:text-3xl">
      {text}
    </h2>
  )
}

// A column set to Video: the player, at 16:9, filling the column's width.
function Video({ input }) {
  const src = getVideoEmbedSrc(input)
  if (!src) return null
  return (
    <div className="relative aspect-video w-full">
      <iframe
        src={src}
        title="Video"
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
        className="absolute inset-0 h-full w-full border-0"
      />
    </div>
  )
}

// Whether a column keeps its inset. A video column never does (the studio
// hides its box, and a player held to a line's width is too small), and
// only a ticked box pads: a column older than the checkbox has no value,
// which the studio draws as an empty box, so it renders as one.
const padded = (group, n) =>
  group[`column${n}Type`] !== 'video' && group[`column${n}Padded`] === true

// One column's content: its body, or its video if it has been switched to
// one. Columns written before the switch existed have no type, and are body.
function Column({ group, n, compact }) {
  if (group[`column${n}Type`] === 'video') return <Video input={group[`column${n}Video`]} />
  return <PortableTextRenderer value={group[`column${n}`]} compact={compact} />
}

export default function ColumnsContent({ groups }) {
  if (!groups?.length) return null

  return (
    <div className="space-y-16 my-12">
      {groups.map((group, i) => {
        // "1 Column" is a second body field rather than a column layout, so
        // it is rendered as one: the body's own measure (max-w-5xl, as on the
        // project and page templates) and full-size type, not the narrow
        // column's `compact`.
        if (group.columns === '1') {
          return (
            <div key={i} className={padded(group, 1) ? 'max-w-5xl mx-auto' : ''}>
              <Title text={group.intro} />
              <Column group={group} n={1} />
            </div>
          )
        }

        const ns = group.columns === '3' ? [1, 2, 3] : [1, 2]

        return (
          <div key={i}>
            <Title text={group.intro} />
            <div
              className={
                group.columns === '3'
                  ? 'grid grid-cols-1 gap-4 md:gap-10 md:grid-cols-3'
                  : 'grid grid-cols-1 gap-4 md:gap-10 md:grid-cols-2'
              }
            >
              {ns.map((n) => (
                <div
                  key={n}
                  className={
                    group.columns === '3'
                      ? ''
                      : `flex flex-col items-center justify-center${padded(group, n) ? ' p-6' : ''}`
                  }
                >
                  <Column group={group} n={n} compact />
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
