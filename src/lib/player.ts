const STORAGE_KEY = 'offseason_player_id'

export function getStoredPlayerId(): string | null {
  return localStorage.getItem(STORAGE_KEY)
}

export function storePlayerId(id: string): void {
  localStorage.setItem(STORAGE_KEY, id)
}

export function clearStoredPlayer(): void {
  localStorage.removeItem(STORAGE_KEY)
}

export function getTodayDate(): string {
  return new Date().toISOString().split('T')[0]
}
