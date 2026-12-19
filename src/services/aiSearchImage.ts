let pendingImage: File | null = null
export function setSearchImage(file: File) { pendingImage = file }
export function getSearchImage() { return pendingImage }
export function clearSearchImage() { pendingImage = null }
