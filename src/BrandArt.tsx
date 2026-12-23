import { sitePrefix } from './edition'

// The brand has two ink pairs. The surface it sits on chooses the pair,
// including a blue invitation header in an otherwise light theme.
export function BrandArt() {
  return (
    <>
      <img
        className="wordmark line"
        src={sitePrefix + '/wordmark-line-on-dark.svg'}
        width="1600"
        height="441"
        alt=""
      />
      <img
        className="wordmark line on-light"
        src={sitePrefix + '/wordmark-line-on-light.svg'}
        width="1600"
        height="441"
        alt=""
      />
      <img
        className="wordmark small-mark"
        src={sitePrefix + '/racket-on-dark.svg'}
        width="172"
        height="200"
        alt=""
      />
      <img
        className="wordmark small-mark on-light"
        src={sitePrefix + '/racket-on-light.svg'}
        width="172"
        height="200"
        alt=""
      />
    </>
  )
}
export function NightWordmark({ className }: { className?: string }) {
  return (
    <img
      className={className}
      src={sitePrefix + '/wordmark-line-on-dark.svg'}
      width="1600"
      height="441"
      alt="Padel Riot"
    />
  )
}
