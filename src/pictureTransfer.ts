// Each action uses the file from the current preview. Never include the URL of
// the squad, a second caption or an implicit link alongside the picture.
export function canOffer(file?: File): boolean {
  try {
    return (
      !!file && typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] }) === true
    )
  } catch {
    // A host can expose the API but prohibit sharing from this window.
    return false
  }
}

// The chooser can close or return control at different points on different
// devices. Neither resolution nor cancellation is a delivery receipt.
export async function offer(file: File): Promise<'returned' | 'blocked'> {
  try {
    await navigator.share({ files: [file] })
    return 'returned'
  } catch (error) {
    return (error as Error)?.name === 'AbortError' ? 'returned' : 'blocked'
  }
}

export function canCopyImage(): boolean {
  try {
    return (
      typeof navigator.clipboard?.write === 'function' &&
      typeof ClipboardItem !== 'undefined' &&
      (typeof ClipboardItem.supports !== 'function' || ClipboardItem.supports('image/png'))
    )
  } catch {
    return false
  }
}

export function copyImage(file: File) {
  return navigator.clipboard.write([new ClipboardItem({ 'image/png': file })])
}

export function saveImage(url: string, name: string): boolean {
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.appendChild(link)
  try {
    link.click()
    return true
  } catch {
    return false
  } finally {
    link.remove()
  }
}
