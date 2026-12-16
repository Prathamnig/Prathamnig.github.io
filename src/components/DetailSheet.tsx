import { useCallback, useState } from 'react'
import { profile } from '../content/profile'
import { findProject } from '../lib/projects'
import { About, CraftList } from './content/Blocks'
import { Contact } from './content/Contact'
import { ProjectDetail } from './content/ProjectDetail'
import { Timeline } from './content/Timeline'
import { Sheet } from './Sheet'

/** What a view's sheet is showing. */
export type Detail =
  | { kind: 'project'; id: string }
  | { kind: 'about' }
  | { kind: 'craft' }
  | { kind: 'experience' }
  | { kind: 'contact' }

/** Open/close state for a view's detail sheet. Focus goes back to whatever
 * opened it (the dialog element handles that). */
export function useDetail() {
  const [detail, setDetail] = useState<Detail | null>(null)
  const [open, setOpen] = useState(false)
  const show = useCallback((d: Detail) => {
    setDetail(d)
    setOpen(true)
  }, [])
  const close = useCallback(() => setOpen(false), [])
  return { detail, open, show, close }
}

function titleFor(d: Detail | null) {
  if (!d) return ''
  switch (d.kind) {
    case 'project':
      return findProject(d.id)?.title ?? 'Project'
    case 'about':
      return profile.about.heading
    case 'craft':
      return profile.craft.heading
    case 'experience':
      return profile.experience.heading
    case 'contact':
      return profile.contact.heading
  }
}

export function DetailSheet({
  detail,
  open,
  onClose,
  tone,
}: {
  detail: Detail | null
  open: boolean
  onClose: () => void
  tone?: 'day' | 'night'
}) {
  const project = detail?.kind === 'project' ? findProject(detail.id) : undefined
  return (
    <Sheet open={open} onClose={onClose} title={titleFor(detail)} showTitle={detail?.kind !== 'project'} tone={tone}>
      {project && <ProjectDetail project={project} />}
      {detail?.kind === 'about' && <About />}
      {detail?.kind === 'craft' && <CraftList />}
      {detail?.kind === 'experience' && (
        <>
          <p style={{ marginBottom: 'var(--space-5)', color: 'var(--muted)' }}>{profile.experience.intro}</p>
          <Timeline />
        </>
      )}
      {detail?.kind === 'contact' && <Contact />}
    </Sheet>
  )
}
