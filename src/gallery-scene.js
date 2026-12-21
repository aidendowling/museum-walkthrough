import * as THREE from 'three';
import { exhibits, photoUrl } from './exhibits.js';
import { CONTACTS, CONTACT_TITLE } from './contact.js';

export function createGallery(viewport, { getStop, onOpenShoot, onContact, isDialogOpen, reducedMotion }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  viewport.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f5f5f3');
  scene.fog = new THREE.FogExp2('#f5f5f3', .022);
  const camera = new THREE.PerspectiveCamera(62, 1, .1, 75);
  scene.add(new THREE.HemisphereLight('#ffffff', '#dededb', 2.25));
  scene.add(new THREE.AmbientLight('#ffffff', .45));
  const wall = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .92 });
  const concrete = new THREE.MeshStandardMaterial({ color: '#f7f7f5', roughness: .65 });
  const ceiling = new THREE.MeshStandardMaterial({ color: '#f3f3f1', roughness: .96 });
  const frame = new THREE.MeshStandardMaterial({ color: '#deded9', roughness: .46 });
  const mat = new THREE.MeshStandardMaterial({ color: '#fbfbf9', roughness: .88 });

  function box(width, height, depth, material, x, y, z, parent = scene) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function mountFrame(width, height, group, material = frame) {
    const backing = box(width + .09, height + .09, .04, material, 0, 0, 0, group);
    box(width + .06, height + .06, .014, mat, 0, 0, .022, group);
    return backing;
  }

  const firstGalleryZ = -5.1;
  const gallerySpacing = 10;
  const roomEntranceZ = 5;
  const roomEndZ = firstGalleryZ - (exhibits.length - 1) * gallerySpacing - 6;
  const roomLength = roomEntranceZ - roomEndZ;
  const roomCenterZ = (roomEntranceZ + roomEndZ) / 2;
  box(8.6, .2, roomLength, concrete, 0, -.1, roomCenterZ);
  box(8.6, .2, roomLength, ceiling, 0, 4.35, roomCenterZ);
  box(.22, 4.25, roomLength, wall, -4.2, 2.125, roomCenterZ);
  box(.22, 4.25, roomLength, wall, 4.2, 2.125, roomCenterZ);
  box(8.6, 4.25, .22, wall, 0, 2.125, roomEndZ);

  const entranceWallDepth = .58;
  box(2.8, 2.8, entranceWallDepth, wall, 0, 1.4, 0);

  function wallDecal(canvas, width, height, x, y, z) {
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  }

  function wallText(text, width, height, y, z, align = 'center') {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = Math.round(canvas.width * height / width);
    const context = canvas.getContext('2d');
    context.fillStyle = '#252524';
    context.font = (canvas.height * .68) + 'px Arial, sans-serif';
    context.textAlign = align;
    context.textBaseline = 'middle';
    context.fillText(text, align === 'left' ? 0 : canvas.width / 2, canvas.height / 2);
    return wallDecal(canvas, width, height, 0, y, z);
  }

  wallText('welcome', 2.2, .46, 1.65, entranceWallDepth / 2 + .003);
  const placardFace = document.createElement('canvas');
  placardFace.width = 256;
  placardFace.height = 144;
  const placardInk = placardFace.getContext('2d');
  placardInk.fillStyle = '#f5f5f2';
  placardInk.fillRect(0, 0, 256, 144);
  placardInk.fillStyle = '#b5b5b0';
  placardInk.fillRect(24, 34, 92, 5);
  placardInk.fillStyle = '#cececa';
  placardInk.fillRect(24, 58, 190, 3);
  placardInk.fillRect(24, 74, 172, 3);
  placardInk.fillRect(24, 90, 126, 3);

  const contactZ = roomEndZ + .113;
  const contactLabelEdge = -1.2;
  const contactTitleWidth = 2.1;
  const contactTitle = wallText(CONTACT_TITLE, contactTitleWidth, .27, 1.36, contactZ, 'left');
  contactTitle.position.x = contactLabelEdge + contactTitleWidth / 2;
  box(.48, .25, .024, mat, contactLabelEdge + .24, 1.11, contactZ + .012);
  wallDecal(placardFace, .46, .23, contactLabelEdge + .24, 1.11, contactZ + .026);
  const contactButtons = CONTACTS.map(({ icon }, i) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 192;
    const context = canvas.getContext('2d');
    context.translate(40, 40);
    context.scale(112 / 24, 112 / 24);
    context.strokeStyle = '#252524';
    context.lineWidth = 1.8;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.stroke(new Path2D(icon));
    const x = (i - 1) * .82;
    const y = 1.98;
    const group = new THREE.Group();
    group.position.set(x, y, contactZ);
    scene.add(group);
    const iconSize = .67;
    const iconFrame = mountFrame(iconSize, iconSize, group);
    const print = wallDecal(canvas, iconSize, iconSize, x, y, contactZ + .031);
    print.material.opacity = .7;
    iconFrame.userData = { index: i, print };
    return iconFrame;
  });

  const loader = new THREE.TextureLoader();
  const galleryTargets = [];
  const photoFrames = [];
  const hoverFrameColor = new THREE.Color('#a5a59f');
  const stops = [{ x: 0, z: 4.5, yaw: 0 }];
  const arrangement = [
    { offset: -.92, height: 2.18, width: 2.55, depth: 1.69 },
    { offset: 1.28, height: 2.57, width: 1.38, depth: .94 },
    { offset: 1.44, height: 1.42, width: 1.68, depth: 1.08 },
    { offset: -3.15, height: 1.89, width: 1.34, depth: .98 },
    { offset: 2.98, height: 2.63, width: 1.35, depth: .86 },
    { offset: 3.12, height: 1.52, width: 1.27, depth: .78 },
  ];
  exhibits.forEach((exhibit, i) => {
    const z = firstGalleryZ - i * gallerySpacing;
    const side = exhibit.side;
    exhibit.photos.forEach((photo, photoIndex) => {
      const { offset, height, width, depth } = arrangement[photoIndex];
      const group = new THREE.Group();
      group.position.set(side * 4.045, height, z + side * offset);
      group.rotation.y = -side * Math.PI / 2;
      scene.add(group);
      const backing = mountFrame(width, depth, group, frame.clone());
      backing.userData = { i, photoIndex, backing };
      photoFrames.push(backing);
      galleryTargets.push(backing);
      const texture = loader.load(photoUrl(photo), (map) => {
        const imageAspect = map.image.width / map.image.height;
        const printAspect = width / depth;
        map.repeat.set(Math.min(1, printAspect / imageAspect), Math.min(1, imageAspect / printAspect));
        map.offset.set((1 - map.repeat.x) / 2, (1 - map.repeat.y) / 2);
      });
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const print = new THREE.Mesh(new THREE.PlaneGeometry(width, depth),
        new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
      print.position.z = .031;
      group.add(print);
      print.userData = { i, photoIndex, backing };
      galleryTargets.push(print);
    });
    // Include the wall between frames in the hit area for this shoot.
    const slots = arrangement.slice(0, exhibit.photos.length);
    const left = Math.min(...slots.map(({ offset, width }) => offset - width / 2));
    const right = Math.max(...slots.map(({ offset, width }) => offset + width / 2));
    const bottom = Math.min(...slots.map(({ height, depth }) => height - depth / 2));
    const top = Math.max(...slots.map(({ height, depth }) => height + depth / 2));
    const lead = slots[0];
    const labelEdge = lead.offset - lead.width / 2;
    const printBottom = lead.height - lead.depth / 2;
    const titleWidth = 2.1;
    const titleZ = z + side * (labelEdge + titleWidth / 2);
    const title = wallText(exhibit.title.toLowerCase(), titleWidth, .27, printBottom - .22, titleZ, 'left');
    title.position.x = side * 4.076;
    title.rotation.y = -side * Math.PI / 2;

    const placardZ = z + side * (labelEdge + .24);
    const placardY = printBottom - .47;
    box(.024, .25, .48, mat, side * 4.077, placardY, placardZ);
    const placard = wallDecal(placardFace, .46, .23, side * 4.063, placardY, placardZ);
    placard.rotation.y = -side * Math.PI / 2;

    const wallTarget = new THREE.Mesh(new THREE.PlaneGeometry(right - left + .35, top - bottom + .35));
    wallTarget.position.set(side * 4.065, (bottom + top) / 2, z + side * (left + right) / 2);
    wallTarget.rotation.y = -side * Math.PI / 2;
    wallTarget.userData = { i };
    wallTarget.visible = false;
    scene.add(wallTarget);
    galleryTargets.push(wallTarget);

    stops.push({ x: i === 0 ? -1.95 : side * -1.05, z: z + 1.55, yaw: -side * 1.27 });
  });

  stops.push({ x: 0, z: roomEndZ + 4.5, yaw: 0 });

  function resize() {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 1 ? 79 : 62;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  const ray = new THREE.Raycaster();
  function hitAt(event, targets) {
    ray.setFromCamera(new THREE.Vector2(event.clientX / innerWidth * 2 - 1, 1 - event.clientY / innerHeight * 2), camera);
    return ray.intersectObjects(targets)[0]?.object;
  }

  renderer.domElement.addEventListener('click', (event) => {
    if (getStop() === stops.length - 1) {
      const contact = hitAt(event, contactButtons);
      if (contact) onContact(contact.userData.index);
      return;
    }
    const target = hitAt(event, galleryTargets);
    if (target) onOpenShoot(target.userData.i, target.userData.photoIndex);
  });
  let pointer;
  renderer.domElement.addEventListener('pointermove', (event) => {
    pointer = event.pointerType === 'touch' ? undefined : event;
  });
  renderer.domElement.addEventListener('pointerleave', () => { pointer = undefined; });

  let current = getStop();
  renderer.setAnimationLoop(() => {
    const target = getStop();
    current = reducedMotion.matches ? target : THREE.MathUtils.lerp(current, target, .12);
    const start = Math.floor(current);
    const a = stops[start];
    const b = stops[Math.min(start + 1, stops.length - 1)];
    const mix = THREE.MathUtils.smoothstep(current - start, 0, 1);
    let x = THREE.MathUtils.lerp(a.x, b.x, mix);
    let z = THREE.MathUtils.lerp(a.z, b.z, mix);
    let yaw = THREE.MathUtils.lerp(a.yaw, b.yaw, mix);
    if (start === 0) {
      // Clear the edge of the entrance wall before moving past it.
      const step = current - start;
      const around = THREE.MathUtils.smoothstep(step, 0, .38);
      const forward = THREE.MathUtils.smoothstep(step, .20, 1);
      x = THREE.MathUtils.lerp(a.x, b.x, around);
      z = THREE.MathUtils.lerp(a.z, b.z, forward);
      yaw = THREE.MathUtils.lerp(a.yaw, b.yaw, forward);
    }
    camera.position.set(x, 1.74, z);
    camera.rotation.set(0, yaw, 0);
    const atContact = target === stops.length - 1;
    camera.updateMatrixWorld();
    const hovered = pointer && !isDialogOpen()
      ? hitAt(pointer, atContact ? contactButtons : galleryTargets)
      : undefined;
    renderer.domElement.style.cursor = hovered ? 'pointer' : '';
    const hoveredFrame = atContact ? undefined : hovered?.userData.backing;
    for (const backing of photoFrames) {
      backing.material.color.copy(backing === hoveredFrame ? hoverFrameColor : frame.color);
    }
    for (const button of contactButtons) button.userData.print.material.opacity = button === hovered ? 1 : .7;
    renderer.render(scene, camera);
  });

  return () => {
    renderer.setAnimationLoop(null);
    removeEventListener('resize', resize);
    const resources = new Set();
    scene.traverse(({ geometry, material }) => {
      if (geometry) resources.add(geometry);
      if (material) {
        resources.add(material);
        if (material.map) resources.add(material.map);
      }
    });
    for (const resource of resources) resource.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}

