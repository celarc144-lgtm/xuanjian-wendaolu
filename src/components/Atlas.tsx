import { useRef, useState, useEffect } from 'react';
import atlas from '../assets/community-atlas.png';
import { createPortal } from 'react-dom';
import './court.css';

// 原图以宋、魏等为标记。点位仅为剧本索引，不改动原图。
const places: Record<string, [number, number]> = {
  望月湖: [0.326, 0.565],
  青池宗: [0.37, 0.628],
  黎夏: [0.392, 0.657],
  边燕山: [0.395, 0.59],
  赵国: [0.3, 0.4],
  江南: [0.425, 0.605],
  北疆: [0.383, 0.46],
  吴国: [0.45, 0.579],
  越国: [0.37, 0.625],
};
export function Atlas({ place = '望月湖', small = false }: { place?: string; small?: boolean }) {
  const [open, set] = useState(false);
  const [spot, select] = useState(place);
  const [zoom, scale] = useState(1);
  const view = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [x, y] = places[spot] || places['越国'];
  const drag = useRef<number[] | null>(null);
  function center(n: number, px = x, py = y) {
    scale(n);
    requestAnimationFrame(() => {
      const v = view.current;
      if (v) {
        const map = v.querySelector('.atlas-image')?.getBoundingClientRect();
        if (map) {
          v.scrollLeft = (v.scrollWidth - v.clientWidth) / 2 + map.width * (px - 0.5);
          v.scrollTop = (v.scrollHeight - v.clientHeight) / 2 + map.height * (py - 0.5);
        }
      }
    });
  }
  function change(delta: number) {
    const v = view.current;
    if (!v) return;
    const map = v.querySelector('.atlas-image')?.getBoundingClientRect();
    if (map)
      center(
        Math.max(1, Math.min(6, zoom + delta)),
        0.5 + (v.scrollLeft - (v.scrollWidth - v.clientWidth) / 2) / map.width,
        0.5 + (v.scrollTop - (v.scrollHeight - v.clientHeight) / 2) / map.height,
      );
  }
  useEffect(() => {
    if (open) {
      dialog.current?.showModal();
      center(1);
    }
  }, [open]);
  return (
    <>
      <button
        className={small ? 'btn btn-ink py-2 px-4' : 'atlas-tease'}
        onClick={() => {
          select(place);
          set(true);
        }}
        aria-label="天下舆图"
      >
        {!small && <img src={atlas} alt="" />}
        <span>天下舆图{!small && '　＋'}</span>
      </button>
      {open &&
        createPortal(
          <dialog className="xj-atlas" ref={dialog} aria-label="天下舆图" onClose={() => set(false)}>
            <div className="atlas-tools">
              <b className="font-brush text-2xl">天下舆图</b>
              <button onClick={() => change(-0.5)} aria-label="缩小" disabled={zoom === 1}>
                －
              </button>
              <button onClick={() => center(1)}>{zoom * 100}%</button>
              <button onClick={() => change(0.5)} aria-label="放大" disabled={zoom === 6}>
                ＋
              </button>
              <button onClick={() => center(3.5)}>定位</button>
              <button style={{ marginLeft: 'auto' }} onClick={() => dialog.current?.close()}>
                收图
              </button>
            </div>
            <div
              ref={view}
              className="atlas-view"
              onPointerDown={(e) => {
                if (e.pointerType !== 'mouse') return;
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = [e.clientX, e.clientY, e.currentTarget.scrollLeft, e.currentTarget.scrollTop];
              }}
              onPointerMove={(e) => {
                if (drag.current && e.buttons) {
                  const [a, b, l, t] = drag.current;
                  e.currentTarget.scrollTo(l + a - e.clientX, t + b - e.clientY);
                }
              }}
              onLostPointerCapture={() => (drag.current = null)}
            >
              <div className="atlas-sheet" style={{ width: zoom * 100 + '%', height: zoom * 100 + '%' }}>
                <div className="atlas-image">
                  <img draggable={false} src={atlas} alt="社区版玄鉴天下舆图" />
                  <i style={{ left: x * 100 + '%', top: y * 100 + '%' }}>
                    <b>{spot}</b>
                  </i>
                </div>
              </div>
            </div>
            <div className="atlas-tools">
              {Array.from(new Set([place, '望月湖', '青池宗', '黎夏', '边燕山', '江南', '赵国'])).map((k) => (
                <button
                  key={k}
                  aria-pressed={k === spot}
                  onClick={() => {
                    select(k);
                    center(3.5, ...places[k]);
                  }}
                >
                  {k}
                </button>
              ))}
            </div>
            <p>原图取自社区版 v0.8.9　·　疆界沿用原图，朱标仅示推演方位。拖动卷面移图，点百分比复原。</p>
          </dialog>,
          document.body,
        )}
    </>
  );
}
