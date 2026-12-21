// Files live in public/photos. Each shoot is one stop on the walkthrough.
const galleryPrint = {
  file: 'gallery-print.png',
  alt: 'Two Squidward figures dancing side by side in brown and blue shirts',
};

const placeholderPhotos = (...ratios) => ratios.map((cropRatio) => ({ ...galleryPrint, cropRatio }));

export const exhibits = [
  { title: 'example 1', side: 1, photos: placeholderPhotos(1.7, .75, 1) },
  { title: 'example 2', side: -1, photos: placeholderPhotos(1.5, .8) },
  { title: 'example 3', side: 1, photos: placeholderPhotos(1.7, .75, 1, 1.5, .85) },
  { title: 'example 4', side: -1, photos: placeholderPhotos(.75, 1.65, 1.3, 1) },
];

export const photoUrl = ({ file }) => import.meta.env.BASE_URL + 'photos/' + file;
