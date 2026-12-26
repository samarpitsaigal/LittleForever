// Route loaders shared by React.lazy and hover/intent prefetching.
const loaders = {
  '/': () => import('../Pages/Home'),
  '/birthday': () => import('../Pages/Birthday'),
  '/anniversary': () => import('../Pages/Anniversary'),
  '/apology': () => import('../Pages/Apology'),
  '/gift': () => import('../Pages/GiftView'),
  '/anniversary/gift': () => import('../Pages/AnniversaryGiftView'),
  '/apology/gift': () => import('../Pages/ApologyGiftView'),
}

const prefetched = new Set()

export function prefetchPage(path) {
  if (!path) return
  const key = path.startsWith('/anniversary/gift')
      ? '/anniversary/gift'
      : path.startsWith('/apology/gift')
        ? '/apology/gift'
        : path.startsWith('/m') || path.startsWith('/gift')
          ? '/gift'
          : path
  const loader = loaders[key]
  if (!loader || prefetched.has(key)) return
  prefetched.add(key)
  // Fire-and-forget: Vite caches the resolved module for React.lazy.
  loader().catch(() => {
    prefetched.delete(key)
  })
}

export const pageLoaders = loaders
