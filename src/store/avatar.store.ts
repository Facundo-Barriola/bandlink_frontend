import { create } from 'zustand'

/**
 * Versión de la foto de cada usuario. Al subir una foto nueva se hace bump(userId)
 * y todos los <UserAvatar> de ese usuario recargan la imagen (cache busting).
 */
type AvatarState = {
  versions: Record<string, number>
  bump: (userId: string) => void
}

export const useAvatarStore = create<AvatarState>((set) => ({
  versions: {},
  bump: (userId) => set((s) => ({ versions: { ...s.versions, [userId]: Date.now() } })),
}))
