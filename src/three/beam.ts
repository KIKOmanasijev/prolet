import { PlaneGeometry } from 'three';
/** Where the headlights of a car, front towards -z, light the road. In pieces, so that it bends with the ground; in one piece the road comes through it. */
export const BEAM = () => new PlaneGeometry(6.5, 13, 4, 10).rotateX(-Math.PI / 2).translate(0, 0.03, -8.6);
