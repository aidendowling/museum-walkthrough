import React, { useLayoutEffect, useRef, useState } from 'react';
import { photoUrl } from './exhibits.js';
import { photoRows } from './photo-layout.js';

export function ShootDialog({ exhibit, selectedPhoto, reducedMotion, onDismiss }) {
  const dialog = useRef(null);
  const content = useRef(null);
  const grid = useRef(null);
  const positioned = useRef(false);
  const [measure, setMeasure] = useState(null);
  const [ratios, setRatios] = useState(() => exhibit.photos.map(({ cropRatio }) => cropRatio ?? 1));
  const [atEdge, setAtEdge] = useState(false);
  const [closing, setClosing] = useState(false);

  useLayoutEffect(() => {
    const panel = dialog.current;
    const photos = grid.current;
    panel.showModal();

    function measureGrid() {
      const width = photos.clientWidth;
      const gap = parseFloat(getComputedStyle(photos).columnGap);
      if (width) setMeasure((previous) => previous?.width === width && previous.gap === gap ? previous : { width, gap });
    }

    measureGrid();
    const observer = new ResizeObserver(measureGrid);
    observer.observe(photos);
    return () => {
      observer.disconnect();
      if (panel.open) panel.close();
    };
  }, []);

  useLayoutEffect(() => {
    if (!measure || positioned.current) return;
    positioned.current = true;
    const photo = grid.current.querySelectorAll('img')[selectedPhoto];
    if (selectedPhoto > 0 && photo) {
      content.current.scrollTop = Math.max(0, photo.getBoundingClientRect().bottom - content.current.getBoundingClientRect().bottom);
    }
  }, [measure, selectedPhoto]);

  function dismiss() {
    if (reducedMotion.matches) dialog.current.close();
    else setClosing(true);
  }

  function updateRatio(image, index) {
    if (exhibit.photos[index].cropRatio || !image.naturalHeight) return;
    const ratio = image.naturalWidth / image.naturalHeight;
    setRatios((current) => current[index] === ratio ? current : current.map((value, i) => i === index ? ratio : value));
  }

  const rows = measure ? photoRows(ratios, measure.width, measure.gap) : [];
  return (
    <dialog
      ref={dialog}
      id="photo-detail"
      className={[closing && 'closing', atEdge && 'photos-at-edge'].filter(Boolean).join(' ')}
      aria-labelledby="shoot-title"
      aria-describedby="shoot-description"
      onCancel={(event) => { event.preventDefault(); dismiss(); }}
      onClose={onDismiss}
      onAnimationEnd={(event) => {
        if (event.target === dialog.current && event.animationName === 'slide-down') dialog.current.close();
      }}
      onClick={(event) => {
        if (event.target !== dialog.current) return;
        const { left, right, top, bottom } = dialog.current.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dismiss();
      }}
    >
      <div className="shoot-heading">
        <div className="shoot-heading-copy">
          <h2 id="shoot-title">{exhibit.title.toLowerCase()}</h2>
          <p id="shoot-description">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
        </div>
        <button className="close" type="button" aria-label="Close shoot" onClick={dismiss}>×</button>
      </div>
      <div ref={content} className="shoot-content" onScroll={(event) => {
        const photoTop = grid.current.getBoundingClientRect().top;
        setAtEdge(photoTop < event.currentTarget.getBoundingClientRect().top + 10);
      }}>
        <div ref={grid} className="shoot-photos">
          {rows.map((row) => (
            <div className="shoot-row" key={row[0]}>
              {row.map((i) => (
                <img
                  key={i}
                  src={photoUrl(exhibit.photos[i])}
                  alt={exhibit.photos[i].alt}
                  data-crop-ratio={exhibit.photos[i].cropRatio}
                  style={{ '--photo-ratio': ratios[i] }}
                  onLoad={(event) => updateRatio(event.currentTarget, i)}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </dialog>
  );
}
