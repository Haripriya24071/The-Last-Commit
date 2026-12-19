import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
const catalog = {
  ornate: 'fancy_picture_frame_02',
  classic: 'fancy_picture_frame_01',
  console: 'chinese_console_table',
  stand: 'side_table_tall_01',
  bust: 'marble_bust_01',
  urn: 'brass_vase_02',
  crystal: 'Chandelier_02',
  wheelchair: 'wheelchair_01',
  fauteuil: 'chinese_armchair',
  keepsake: 'standing_picture_frame_01',
  chair: 'Rockingchair_01',
  vase: 'antique_ceramic_vase_01',
  books: 'book_encyclopedia_set_01',
  brass: 'brass_candleholders',
  trunk: 'dead_tree_trunk_02',
  angel: 'gothic_statue',
  chandelier: 'lantern_chandelier_01',
  clock: 'mantel_clock_01',
  mirror: 'ornate_mirror_01',
  seat: 'painted_wooden_chair_01',
  bed: 'vintage_day_bed',
  tall: 'vintage_grandfather_clock_01',
  scope: 'vintage_microscope',
  lamp: 'vintage_oil_lamp',
  case: 'vintage_suitcase',
  drawer: 'vintage_wooden_drawer_01',
  basket: 'wicker_basket_01',
  barrel: 'wine_barrel_01',
  bottles: 'wine_bottles_01',
  shelf: 'wooden_bookshelf_worn',
  crate: 'wooden_crate_01',
  ladder: 'wooden_ladder',
  lantern: 'wooden_lantern_01',
  table: 'wooden_table_02'
}
const loader = new GLTFLoader(),
  models = {}
export const loaded = Promise.all(
  Object.entries(catalog).map(async ([id, file]) => {
    const { scene } = await loader.loadAsync('/manor/' + file + '.glb')
    const bounds = new T.Box3().setFromObject(scene),
      center = bounds.getCenter(new T.Vector3()),
      size = bounds.getSize(new T.Vector3())
    scene.position.sub(new T.Vector3(center.x, bounds.min.y, center.z))
    scene.traverse((m) => {
      if (m.isMesh) {
        m.castShadow = m.receiveShadow = true
      }
    })
    models[id] = { scene, size }
  })
)
// Fit scanned props to their actual floor or tabletop footprint.
export function prop(host, id, x, y, z, w, h, d, angle = 0) {
  const { scene, size } = models[id]
  const g = new T.Group()
  host.add(g)
  g.add(scene.clone())
  g.position.set(x, y, z)
  g.rotation.y = angle
  g.scale.set(w / size.x, h / size.y, d / size.z)
  return g
}
export function surface(name, repeatX = 1, repeatY = 1) {
  const loader = new T.TextureLoader()
  function tex(s) {
    const t = loader.load('/manor/' + name + '_' + s + '.jpg')
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.repeat.set(repeatX, repeatY)
    t.anisotropy = 4
    return t
  }
  const t = tex('diff')
  t.colorSpace = T.SRGBColorSpace
  t.userData.normal = tex('nor_gl')
  return t
}
