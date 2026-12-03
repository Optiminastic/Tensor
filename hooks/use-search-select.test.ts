import { describe, expect, it } from 'vitest'

import { filterOptions } from '@/hooks/use-search-select'

const files = [
  { value: '', label: 'Nothing prints this' },
  { value: 'docter_desk_name_plank', label: 'docter_desk_name_plank', detail: 'v1 · .scad' },
  { value: 'cct_gingerbread', label: 'cct_gingerbread', detail: 'v2 · .3mf' },
  { value: 'cct_tree_text_topper', label: 'cct_tree_text_topper', detail: 'v2 · .scad' },
]

describe('filterOptions', () => {
  it('keeps everything for an empty search', () => {
    expect(filterOptions(files, '  ')).toHaveLength(4)
  })

  it('matches part of a file name, ignoring case', () => {
    expect(filterOptions(files, 'DESK').map(o => o.value)).toEqual(['docter_desk_name_plank'])
  })

  it('needs every word, in the name or the details', () => {
    expect(filterOptions(files, 'cct 3mf').map(o => o.value)).toEqual(['cct_gingerbread'])
    expect(filterOptions(files, 'cct scad').map(o => o.value)).toEqual(['cct_tree_text_topper'])
  })

  it('finds nothing for a name that is not there', () => {
    expect(filterOptions(files, 'lotus')).toEqual([])
  })
})
