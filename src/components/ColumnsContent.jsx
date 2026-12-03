import PortableTextRenderer from './PortableTextRenderer'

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
            <div key={i} className="max-w-5xl mx-auto">
              <PortableTextRenderer value={group.column1} />
            </div>
          )
        }

        const cols = [group.column1, group.column2]
        if (group.columns === '3') cols.push(group.column3)

        return (
          <div
            key={i}
            className={
              group.columns === '3'
                ? 'grid grid-cols-1 gap-4 md:gap-10 md:grid-cols-3'
                : 'grid grid-cols-1 gap-4 md:gap-10 md:grid-cols-2'
            }
          >
            {cols.map((col, j) => (
              <div key={j} className={group.columns === '3' ? '' : 'flex flex-col items-center justify-center p-6'}>
                <PortableTextRenderer value={col} compact />
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}
