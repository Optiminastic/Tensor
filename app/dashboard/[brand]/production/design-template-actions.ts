'use server'

import { revalidatePath } from 'next/cache'

import { resolveBackendToken } from '@/lib/backend-token'
import type { DesignTemplate } from '@/lib/validators/registry'
import {
  deleteDesignTemplate,
  setTemplateSection,
  setTemplateSelfColour,
  uploadDesignTemplate,
} from '@/services/design-templates.service'
import { RegistryServiceError } from '@/services/registry.service'

import type { ActionResult } from './actions'

/**
 * Replaces the OpenSCAD template a product renders from.
 *
 * The three plank templates are compiled into the backend, so changing one has
 * always meant a developer and a deploy - and the embedded copies drifted five
 * days behind the shop's own masters without anyone noticing. An upload here
 * becomes the file the renderer uses, immediately and for every plank after it.
 *
 * FormData rather than typed arguments because a File cannot cross the server
 * action boundary any other way.
 */
export async function uploadDesignTemplateAction(
  brand: string,
  key: string,
  form: FormData,
): Promise<ActionResult<DesignTemplate>> {
  const file = form.get('file')
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: 'Choose a .scad or .3mf file to upload.' }
  }
  // Two kinds of design file: a .scad template built for each order, or a
  // .3mf ready model printed as it is (a product nothing personalises).
  // Checked here as well as in the backend so a wrong file - an STL, a
  // sliced plate's .gcode - is caught without a multi-megabyte round trip.
  const name = file.name.toLowerCase()
  if (!name.endsWith('.scad') && !name.endsWith('.3mf')) {
    return {
      ok: false,
      error:
        'A design file is an OpenSCAD .scad template, or a ready-to-print .3mf for a product ' +
        'nothing personalises.',
    }
  }

  const { token, error } = await resolveBackendToken()
  if (!token) {
    return { ok: false, error: error ?? 'Your session has expired. Sign in again.' }
  }

  try {
    const template = await uploadDesignTemplate(token, key, form)
    revalidatePath(`/dashboard/${brand}/designs/registry`)
    return { ok: true, data: template }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof RegistryServiceError ? err.message : 'Could not upload the template.',
    }
  }
}

/**
 * Removes an uploaded design file.
 *
 * The backend decides whether it may go: it refuses while a product still
 * renders from the key and names which, and that sentence is what the dialog
 * shows. Checking it here as well would be a second rule to keep in step with
 * the first, and the one that matters is the one next to the database.
 */
export async function deleteDesignTemplateAction(
  brand: string,
  key: string,
): Promise<ActionResult<null>> {
  const { token, error } = await resolveBackendToken()
  if (!token) {
    return { ok: false, error: error ?? 'Your session has expired. Sign in again.' }
  }
  try {
    await deleteDesignTemplate(token, key)
    revalidatePath(`/dashboard/${brand}/designs/registry`)
    return { ok: true, data: null }
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof RegistryServiceError ? err.message : 'Could not remove the design file.',
    }
  }
}

/**
 * Files a design file under a heading on the Designs tab.
 *
 * Sorting a list, not changing a product. Which file a product prints from is
 * set on that product, and nothing here touches it.
 */
export async function setTemplateSectionAction(
  brand: string,
  key: string,
  section: string,
): Promise<ActionResult<null>> {
  const { token, error } = await resolveBackendToken()
  if (!token) {
    return { ok: false, error: error ?? 'Your session has expired. Sign in again.' }
  }
  try {
    await setTemplateSection(token, key, section)
    revalidatePath(`/dashboard/${brand}/designs/registry`)
    return { ok: true, data: null }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof RegistryServiceError ? err.message : 'Could not file that file.',
    }
  }
}

/**
 * Marks a design file as stating its own colours, or stops it being one.
 *
 * A property of the FILE, not of a product: one file assigned to five SKUs
 * paints itself in all five. The backend's refusals - a file that declares no
 * colours, or clearing one nothing has pieces configured for - come back as
 * they are, because both name what to go and do.
 */
export async function setTemplateSelfColourAction(
  brand: string,
  key: string,
  selfColoured: boolean,
): Promise<ActionResult<null>> {
  const { token, error } = await resolveBackendToken()
  if (!token) {
    return { ok: false, error: error ?? 'Your session has expired. Sign in again.' }
  }
  try {
    await setTemplateSelfColour(token, key, selfColoured)
    revalidatePath(`/dashboard/${brand}/designs/registry`)
    return { ok: true, data: null }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof RegistryServiceError ? err.message : 'Could not change that file.',
    }
  }
}
