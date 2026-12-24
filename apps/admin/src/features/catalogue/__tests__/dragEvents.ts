import { act } from '@testing-library/react'

const ROW_HEIGHT = 40

function fire(target: Element, type: string, clientY: number, dataTransfer: object) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientY })
  Object.defineProperty(event, 'dataTransfer', { value: dataTransfer })
  act(() => {
    target.dispatchEvent(event)
  })
}

export function dragTo(source: Element, target: Element, position: 'before' | 'inside' | 'after') {
  const offset = { before: 2, inside: ROW_HEIGHT / 2, after: ROW_HEIGHT - 2 }[position]
  target.getBoundingClientRect = () => new DOMRect(0, 0, 200, ROW_HEIGHT)
  const dataTransfer = { setData: () => undefined, effectAllowed: 'none', dropEffect: 'none' }
  fire(source, 'dragstart', 0, dataTransfer)
  fire(target, 'dragover', offset, dataTransfer)
  fire(target, 'drop', offset, dataTransfer)
  fire(source, 'dragend', 0, dataTransfer)
}
