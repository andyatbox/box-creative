import { ColumnGroupPreview, groupTitle } from './ColumnGroupPreview'

const columnBody = (name, title) => ({
  name,
  title,
  type: 'array',
  of: [
    {
      type: 'block',
      styles: [
        { title: 'Normal', value: 'normal' },
        { title: 'H3', value: 'h3' },
        { title: 'H4', value: 'h4' },
        { title: 'Quote', value: 'blockquote' },
      ],
      marks: {
        decorators: [
          { title: 'Bold', value: 'strong' },
          { title: 'Italic', value: 'em' },
          { title: 'Underline', value: 'underline' },
        ],
        annotations: [
          {
            name: 'link',
            type: 'object',
            title: 'Link',
            fields: [
              {
                name: 'href',
                type: 'url',
                title: 'URL',
                validation: (Rule) =>
                  Rule.uri({ allowRelative: true, scheme: ['http', 'https', 'mailto', 'tel'] }),
              },
            ],
          },
        ],
      },
    },
    {
      type: 'image',
      options: { hotspot: true },
      fields: [
        { name: 'alt', title: 'Alt Text', type: 'string' },
        { name: 'caption', title: 'Caption', type: 'string' },
      ],
    },
  ],
})

// Sanity reserves the right-hand end of every field's row for its hover
// actions (the ... menu and the comment button), which in a narrow cell is
// what squeezed a checkbox's label into the left half of its box. These three
// controls sit three across, so they give that room back to the label.
const noActions = {
  field: (props) => props.renderDefault({ ...props, actions: [] }),
}

// One column: a Body / Video switch, then whichever of the two it is set to.
// The switch is unset on columns written before it existed, which is why
// everything here tests for 'video' and treats anything else as Body.
const column = (n, absent) => [
  {
    name: `column${n}Type`,
    title: 'Content',
    fieldset: `column${n}`,
    components: noActions,
    type: 'string',
    options: {
      list: [
        { title: 'Body', value: 'body' },
        { title: 'Video', value: 'video' },
      ],
      layout: 'radio',
      direction: 'horizontal',
    },
    initialValue: 'body',
    hidden: ({ parent }) => absent(parent),
  },
  {
    // On, the column keeps its inset (a 1 Column group is held to a reading
    // measure, a 2-column cell has its padding); off, it runs edge to edge,
    // so an image is not shrunk to the width of a line of text. Ticked when a
    // column is created; a column older than the box is unset, which the
    // studio shows as unticked and the sites render as off, so what the
    // author sees is what they get. A 3-column cell has no inset to take
    // away, so it is not offered there.
    name: `column${n}Padded`,
    title: 'Padded',
    fieldset: `column${n}`,
    components: noActions,
    type: 'boolean',
    options: { layout: 'checkbox' },
    initialValue: true,
    hidden: ({ parent }) =>
      absent(parent) || parent?.columns === '3' || parent?.[`column${n}Type`] === 'video',
  },
  {
    // Feeds the portfolio's teaser (andyweitzel.com): a Body column gives
    // every image in it, a Video column its video. Off unless ticked, and
    // ignored while the project's gallery slider has anything in it.
    name: `column${n}Teaser`,
    title: 'Include in teaser slideshow',
    fieldset: `column${n}`,
    components: noActions,
    type: 'boolean',
    options: { layout: 'checkbox' },
    initialValue: false,
    hidden: ({ parent }) => absent(parent),
  },
  {
    ...columnBody(`column${n}`, `Column ${n} Body`),
    hidden: ({ parent }) => absent(parent) || parent?.[`column${n}Type`] === 'video',
  },
  {
    name: `column${n}Video`,
    title: `Column ${n} Video`,
    type: 'text',
    rows: 3,
    description:
      'Paste a Gumlet embed code or URL (https://play.gumlet.io/embed/ASSET_ID). A Vimeo URL works too.',
    hidden: ({ parent }) => absent(parent) || parent?.[`column${n}Type`] !== 'video',
  },
]

// What a group's row in the list shows (see ColumnGroupPreview): its title,
// a thumbnail of every image in its columns, then the name of every video.
// These gather the raw material from the columns the group actually has.

// The opening words of a column's first line of text, to name a group that
// has no title of its own.
const firstWords = (blocks) => {
  if (!Array.isArray(blocks)) return ''
  for (const b of blocks) {
    if (b?._type !== 'block') continue
    const text = (b.children || []).map((c) => c.text || '').join('').trim()
    if (!text) continue
    const words = text.split(/\s+/)
    return words.slice(0, 8).join(' ') + (words.length > 8 ? '…' : '')
  }
  return ''
}

// Every image in a column, as its asset id, in reading order.
const imageRefs = (blocks) =>
  Array.isArray(blocks)
    ? blocks.filter((b) => b?._type === 'image' && b.asset?._ref).map((b) => b.asset._ref)
    : []

// A video column: which provider and id, out of whatever was pasted.
const videoRef = (embed) => {
  if (!embed) return null
  const gumlet = /play\.gumlet\.io\/embed\/([\w-]+)/.exec(embed)?.[1]
  if (gumlet) return { gumlet }
  const vimeo = /vimeo\.com\/(?:video\/)?(\d+)/.exec(embed)?.[1]
  if (vimeo) return { vimeo }
  return { other: true }
}

export const columnsContentField = {
  name: 'columnsContent',
  title: 'Modular Content',
  description: 'Add sections of one, two or three columns.',
  type: 'array',
  of: [
    {
      type: 'object',
      name: 'columnGroup',
      title: 'Column Group',
      // One box per column holding its switch and its two options side by side,
      // so they read as one control rather than three fields with a form's
      // spacing between them; the body or video field follows beneath. A box whose
      // fields are all hidden (Column 2 on a 1-column group) disappears whole.
      fieldsets: [1, 2, 3].map((n) => ({
        name: `column${n}`,
        title: `Column ${n}`,
        options: { collapsible: false, columns: 3 },
      })),
      fields: [
        {
          name: 'columns',
          title: 'Number of Columns',
          type: 'string',
          options: {
            list: [
              { title: '1 Column', value: '1' },
              { title: '2 Columns', value: '2' },
              { title: '3 Columns', value: '3' },
            ],
            layout: 'radio',
          },
          initialValue: '2',
          validation: (Rule) => Rule.required(),
        },
        {
          name: 'intro',
          title: 'Title',
          description: 'Optional. Centred above this set of columns, with a line under it.',
          type: 'string',
        },
        ...column(1, () => false),
        ...column(2, (parent) => parent?.columns === '1'),
        ...column(3, (parent) => parent?.columns !== '3'),
      ],
      preview: {
        // Whole arrays only: selecting a path under one of these as well
        // (column1.0...) makes Sanity resolve the array as an object. So an
        // image arrives as a bare asset id, and its file name is looked up
        // by the preview component rather than selected here.
        select: {
          columns: 'columns',
          intro: 'intro',
          t1: 'column1Type',
          t2: 'column2Type',
          t3: 'column3Type',
          b1: 'column1',
          b2: 'column2',
          b3: 'column3',
          v1: 'column1Video',
          v2: 'column2Video',
          v3: 'column3Video',
        },
        prepare({ columns, intro, ...f }) {
          const n = Number(columns || '2')
          const used = [1, 2, 3].slice(0, n)
          const isVideo = (i) => f[`t${i}`] === 'video'
          const text = used
            .filter((i) => !isVideo(i))
            .map((i) => firstWords(f[`b${i}`]))
            .find(Boolean)
          const images = used.filter((i) => !isVideo(i)).flatMap((i) => imageRefs(f[`b${i}`]))
          const videos = used
            .filter(isVideo)
            .map((i) => videoRef(f[`v${i}`]))
            .filter(Boolean)
          // title is for anywhere the default preview is drawn instead of
          // the component (search, a reference picker); the rest rides
          // along to ColumnGroupPreview.
          return { title: groupTitle(intro, text, n), columns: n, intro, text, images, videos }
        },
      },
      components: { preview: ColumnGroupPreview },
    },
  ],
}
