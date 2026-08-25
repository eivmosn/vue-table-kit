const warnedMessages = new Set()

export function warnOnce(location: string, message: string): void {
  const mergedMessage = `[table-kit/${location}]: ${message}`
  if (warnedMessages.has(mergedMessage))
    return
  warnedMessages.add(mergedMessage)
  console.error(mergedMessage)
}

export function warn(location: string, message: string): void {
  console.error(`[table-kit/${location}]: ${message}`)
}
