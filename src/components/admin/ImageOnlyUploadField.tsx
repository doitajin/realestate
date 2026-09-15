'use client'

import React, { useCallback, useEffect, useRef } from 'react'
import { UploadField, toast, useLocale } from '@payloadcms/ui'
import type { FieldClientComponent } from 'payload'

/**
 * Client-side guard for image-only upload fields (logo, favicon, avatar, photo…).
 *
 * WHY THIS EXISTS
 * ---------------
 * `filterOptions` on an upload field only narrows Payload's "choose from
 * existing" drawer. It is NOT consulted for uploads: the file picker's `accept`
 * attribute and the server-side mime check both come from the *collection's*
 * `upload.mimeTypes` — and `media` legitimately allows `application/pdf` (floor
 * plans, brochures, legal documents). So a PDF picked in an image-only field is
 * written to the Media collection and only rejected afterwards, on save, by
 * `validateImageOnly`. That leaves a stray PDF in the library and shows the
 * error far too late.
 *
 * This component refuses non-images *before* anything is uploaded:
 *
 *   1. Drop / paste straight onto the field's Dropzone. Payload binds that
 *      listener natively on its own node, which sits inside this component's
 *      subtree, so React's capture-phase handlers below run first and cancel
 *      the event.
 *   2. The "Create new" button, which opens Payload's document drawer. That
 *      drawer is portalled to `document.body`, so DOM ancestry cannot be used
 *      to tell our drawer apart from another field's. Instead we "arm"
 *      ourselves on interaction with this field, and while armed we patch the
 *      file inputs of drawers as they mount.
 *
 * Arming is what keeps (2) correct: only the field that was actually clicked
 * patches the drawer that opens next, so a page mixing image-only and
 * image-or-PDF fields never cross-contaminates.
 *
 * Payload renders a custom `admin.components.Field` *instead of* the built-in
 * upload field, so this component renders `<UploadField>` itself. That is safe
 * because the default upload field reads everything it needs (`relationTo`,
 * `hasMany`, `filterOptions`, `admin.allowCreate`, `maxRows`, `displayPreview`…)
 * off `props.field`; the only props it consumes directly are `field`, `path`,
 * `readOnly` and `validate`, all of which arrive here unchanged.
 *
 * This is a UX guard, not the security boundary — `validateImageOnly` remains
 * the enforcement layer for direct API writes.
 */
const IMAGE_ACCEPT = 'image/*'

/** How long after interacting with this field we keep watching for its drawer. */
const ARM_WINDOW_MS = 10_000

const MESSAGES: Record<'en' | 'ar', string> = {
  en: 'Only image files can be used here (JPEG, PNG, WebP, SVG, GIF, ICO). Nothing was uploaded.',
  ar: 'يُسمح فقط بملفات الصور هنا (JPEG، PNG، WebP، SVG، GIF، ICO). لم يتم رفع أي ملف.',
}

/** Payload's built-in upload field, reused so the UI stays identical. */
const DefaultUploadField = UploadField as unknown as React.ComponentType<Record<string, unknown>>

/** Extensions accepted when a browser reports no MIME type for a picked file. */
const IMAGE_EXTENSION = /\.(jpe?g|png|gif|webp|avif|tiff?|svg|ico|bmp)$/i

function isImage(file: File): boolean {
  // The server validator keys off `mimeType.startsWith('image/')`, so mirror it.
  if (file.type) return file.type.startsWith('image/')
  // A few browsers hand back an empty `type`; fall back to the extension so a
  // perfectly good logo is not refused with a confusing message.
  return IMAGE_EXTENSION.test(file.name)
}

/** True when every selected file is an image. An empty selection is fine. */
function allImages(files: FileList | File[] | null | undefined): boolean {
  if (!files || files.length === 0) return true
  return Array.from(files).every(isImage)
}

export const ImageOnlyUploadField: FieldClientComponent = (props) => {
  const armedRef = useRef(false)
  const observerRef = useRef<MutationObserver | null>(null)
  const disarmTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const locale = useLocale()
  const localeCode = (locale as { code?: string } | undefined)?.code
  const message = localeCode === 'ar' ? MESSAGES.ar : MESSAGES.en

  // Held in a ref so the document-level listeners never need re-binding: they
  // are attached to nodes that outlive a locale switch.
  const messageRef = useRef(message)
  useEffect(() => {
    messageRef.current = message
  }, [message])

  const reject = useCallback(() => {
    toast.error(messageRef.current)
  }, [])

  /** A file input inside a drawer we opened: filter the dialog, then guard it. */
  const guardInput = useCallback(
    (input: HTMLInputElement) => {
      if (input.dataset.imageOnlyGuard === '1') return
      input.dataset.imageOnlyGuard = '1'
      input.setAttribute('accept', IMAGE_ACCEPT)
      input.addEventListener(
        'change',
        (event: Event) => {
          const target = event.currentTarget as HTMLInputElement
          if (allImages(target.files)) return
          // Reset first, so re-picking the same file still fires `change`.
          target.value = ''
          // React delegates `change` at the root; stopping propagation here
          // (capture phase, on the target) keeps Payload's handler from running.
          event.stopPropagation()
          reject()
        },
        true,
      )
    },
    [reject],
  )

  /** A drawer opened by this field: block drops that contain non-images. */
  const guardDropRoot = useCallback(
    (drawer: Element) => {
      if (drawer.getAttribute('data-image-only-drop') === '1') return
      drawer.setAttribute('data-image-only-drop', '1')
      drawer.addEventListener(
        'drop',
        (event: Event) => {
          const dragEvent = event as DragEvent
          if (allImages(dragEvent.dataTransfer?.files)) return
          event.preventDefault()
          event.stopPropagation()
          reject()
        },
        true,
      )
    },
    [reject],
  )

  const patchWithin = useCallback(
    (node: Node | null) => {
      if (!(node instanceof Element)) return
      if (node instanceof HTMLInputElement && node.type === 'file') guardInput(node)
      node.querySelectorAll('input[type="file"]').forEach((el) => guardInput(el as HTMLInputElement))
      // `drawer` is Payload's Drawer base class; the document drawer adds
      // `doc-drawer` on top of it.
      node.querySelectorAll('.drawer').forEach(guardDropRoot)
      const owningDrawer = node.closest('.drawer')
      if (owningDrawer) guardDropRoot(owningDrawer)
    },
    [guardInput, guardDropRoot],
  )

  const disarm = useCallback(() => {
    armedRef.current = false
    observerRef.current?.disconnect()
    if (disarmTimer.current) {
      clearTimeout(disarmTimer.current)
      disarmTimer.current = null
    }
  }, [])

  /** Runs on any interaction with this field, before its drawer mounts. */
  const arm = useCallback(() => {
    armedRef.current = true

    if (!observerRef.current) {
      observerRef.current = new MutationObserver((records) => {
        if (!armedRef.current) return
        for (const record of records) {
          record.addedNodes.forEach(patchWithin)
        }
      })
    }
    // Payload's Drawer renders nothing while closed, so the drawer that this
    // interaction opens is always a *new* subtree — the observer alone is
    // enough, and we never have to sweep the whole document (which could
    // otherwise reach into another field's drawer).
    observerRef.current.observe(document.body, { childList: true, subtree: true })

    if (disarmTimer.current) clearTimeout(disarmTimer.current)
    disarmTimer.current = setTimeout(disarm, ARM_WINDOW_MS)
  }, [disarm, patchWithin])

  useEffect(() => disarm, [disarm])

  const onDropCapture = useCallback(
    (event: React.DragEvent) => {
      if (allImages(event.dataTransfer?.files)) return
      event.preventDefault()
      event.stopPropagation()
      reject()
    },
    [reject],
  )

  const onPasteCapture = useCallback(
    (event: React.ClipboardEvent) => {
      const files = event.clipboardData?.files
      if (!files || files.length === 0) return
      if (allImages(files)) return
      event.preventDefault()
      event.stopPropagation()
      reject()
    },
    [reject],
  )

  return (
    <div
      onDropCapture={onDropCapture}
      onPasteCapture={onPasteCapture}
      onPointerDownCapture={arm}
      onClickCapture={arm}
    >
      <DefaultUploadField {...(props as unknown as Record<string, unknown>)} />
    </div>
  )
}

export default ImageOnlyUploadField
