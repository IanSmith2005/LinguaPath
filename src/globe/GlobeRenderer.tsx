import type { GlobeViewComponent, GlobeViewProps } from './IGlobeView'
import { FlatMapView } from './FlatMapView'
// import { GlobeView } from './GlobeView'

/**
 * Swap this one constant to change the globe style across the entire app.
 * Options:
 *   FlatMapView  — 2D equirectangular SVG world map (default)
 *   GlobeView    — 3D WebGL globe (stub, implement with react-globe.gl)
 */
const ACTIVE_GLOBE: GlobeViewComponent = FlatMapView

export function GlobeRenderer(props: GlobeViewProps) {
  return <ACTIVE_GLOBE {...props} />
}
