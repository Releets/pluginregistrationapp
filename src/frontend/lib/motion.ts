// Keep live updates quick enough that the next ticket is immediately readable.
export const reveal = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: {
    opacity: 0,
    y: -5,
    transition: { duration: 0.14, ease: 'easeOut' as const },
  },
}
