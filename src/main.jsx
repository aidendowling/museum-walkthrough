import React, { useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CONTACTS, CONTACT_TITLE } from './contact.js';
import { exhibits, photoUrl } from './exhibits.js';
import { createGallery } from './gallery-scene.js';
import { ShootDialog } from './ShootDialog.jsx';
import './style.css';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const stopNames = ['welcome', ...exhibits.map(({ title }) => title.toLowerCase()), 'contact'];
const lastStop = stopNames.length - 1;
const previewOptions = {
  exhibition: { title: 'welcome', enter: 'enter gallery' },
  studio: { title: 'selected shoots', enter: 'view shoots' },
  minimal: { title: 'photography', enter: 'enter' },
};
const requestedPreview = new URLSearchParams(location.search).get('ui');
const preview = Object.hasOwn(previewOptions, requestedPreview) ? requestedPreview : 'exhibition';

function GalleryNavigation({ currentStop, navigate }) {
  return (
    <nav className="gallery-nav" aria-label="museum stops">
      <ul id="gallery-stops">
        {stopNames.map((name, i) => (
          <li key={name}>
            <button type="button" aria-current={currentStop === i ? 'true' : undefined} onClick={() => navigate(i)}>{name}</button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function ContactWall({ hidden, links }) {
  return (
    <section id="contact" className="contact" aria-labelledby="contact-title" hidden={hidden}>
      <h2 id="contact-title">{CONTACT_TITLE}</h2>
      <div className="contact-links">
        {CONTACTS.map(({ label, href, external, icon }, i) => (
          <a
            key={label}
            ref={(node) => { links.current[i] = node; }}
            aria-label={label}
            href={href}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
          >
            <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d={icon} />
            </svg>
          </a>
        ))}
      </div>
    </section>
  );
}

function Museum() {
  const viewport = useRef(null);
  const scrollStops = useRef(null);
  const contactLinks = useRef([]);
  const stop = useRef(0);
  const dialogOpen = useRef(false);
  const [percent, setPercent] = useState(0);
  const [currentStop, setCurrentStop] = useState(0);
  const [hasScene, setHasScene] = useState(false);
  const [shoot, setShoot] = useState(null);

  const exhibit = exhibits[currentStop - 1];
  const option = previewOptions[preview];

  function navigate(i) {
    scrollStops.current.children[i].scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }

  function openShoot(index, selectedPhoto = 0) {
    if (dialogOpen.current) return;
    dialogOpen.current = true;
    setShoot({ index, selectedPhoto });
  }

  function closeShoot() {
    dialogOpen.current = false;
    setShoot(null);
  }

  useLayoutEffect(() => {
    function updateScroll() {
      const range = document.documentElement.scrollHeight - innerHeight;
      const fraction = Math.min(1, Math.max(0, scrollY / Math.max(range, 1)));
      stop.current = Math.round(fraction * lastStop);
      setCurrentStop(stop.current);
      setPercent(Math.round(fraction * 100));
    }

    updateScroll();
    addEventListener('scroll', updateScroll, { passive: true });
    addEventListener('resize', updateScroll);
    let dispose;
    try {
      dispose = createGallery(viewport.current, {
        getStop: () => stop.current,
        onOpenShoot: openShoot,
        onContact: (i) => contactLinks.current[i]?.click(),
        isDialogOpen: () => dialogOpen.current,
        reducedMotion,
      });
      setHasScene(true);
    } catch (error) {
      console.warn('The 3D gallery could not start. Showing the photo gallery instead.', error);
    }

    return () => {
      dispose?.();
      removeEventListener('scroll', updateScroll);
      removeEventListener('resize', updateScroll);
    };
  }, []);

  useLayoutEffect(() => {
    document.body.dataset.ui = preview;
    document.body.classList.toggle('wall-content', hasScene);
    document.body.classList.toggle('inside', Boolean(exhibit));
    document.body.classList.toggle('end-wall', !exhibit);
  }, [hasScene, exhibit]);

  return (
    <>
      <main id="walkthrough">
        <div
          id="viewport"
          ref={viewport}
          aria-hidden="true"
          style={!hasScene && exhibit ? { backgroundImage: 'url(' + photoUrl(exhibit.photos[0]) + ')' } : undefined}
        />
        <header>
          <a className="brand" href="#entrance" onClick={(event) => { event.preventDefault(); navigate(0); }}>abi goy</a>
        </header>
        <section id="entrance" className="intro" aria-labelledby="title" hidden={currentStop !== 0}>
          <h1 id="title">{option.title}</h1>
          <button id="enter" className="primary" type="button" onClick={() => navigate(1)}>{option.enter}</button>
        </section>
        <ContactWall hidden={currentStop !== lastStop} links={contactLinks} />
        {exhibit && (preview !== 'exhibition' || !hasScene) && (
          <aside className="label" id="current-work">
            {preview === 'studio' && <p className="eyebrow" id="work-number">{exhibit.photos.length} photographs</p>}
            {preview === 'minimal' ? (
              <h2 id="work-title"><button id="view-work" type="button" onClick={() => openShoot(currentStop - 1)}>{exhibit.title.toLowerCase()}</button></h2>
            ) : (
              <>
                <h2 id="work-title">{exhibit.title.toLowerCase()}</h2>
                <button id="view-work" type="button" onClick={() => openShoot(currentStop - 1)}>view shoot</button>
              </>
            )}
          </aside>
        )}
        <GalleryNavigation currentStop={currentStop} navigate={navigate} />
        <div id="scroll-stops" aria-hidden="true" ref={scrollStops}>{stopNames.map((name) => <div key={name} />)}</div>
        <footer>
          <div className="progress" id="progress" role="progressbar" aria-label="walkthrough progress" aria-valuenow={percent}>
            <div className="track"><div id="fill" style={{ width: percent + '%' }} /></div>
          </div>
        </footer>
      </main>
      {shoot && <ShootDialog exhibit={exhibits[shoot.index]} selectedPhoto={shoot.selectedPhoto} reducedMotion={reducedMotion} onDismiss={closeShoot} />}
    </>
  );
}

createRoot(document.getElementById('root')).render(<Museum />);
