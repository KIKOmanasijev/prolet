/** The sign at the street that leaves the town to the north: this way up to the snow. */
import * as THREE from 'three';
import { heightAt } from '../../shared/heights.js';
import { TOWN_END } from '../../shared/ponikva.js';
import { drawn } from './assets.js';
import { Shape } from './shape.js';

export function stand(group: THREE.Group) {
  const x = TOWN_END.x + 4.6, y = TOWN_END.y - 1.5, h = heightAt(x, y), g = new THREE.Group(), s = new Shape();
  s.tint('#8d949c'); for (const q of [-0.75, 0.75]) s.pipe([q, -0.3, 0], [q, 2.75, 0], 0.045, 0.045, 8); s.tint('#c9ced4').box(-1.15, 1.72, -0.03, 1.15, 2.72, 0);
  const map = drawn(512, 224, (c) => { c.fillStyle = '#8a5a2c'; c.fillRect(0, 0, 512, 224); c.strokeStyle = '#fff'; c.lineWidth = 9; c.strokeRect(10, 10, 492, 204); c.fillStyle = '#fff'; c.font = '700 78px "Rubik Variable", sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('Пониква', 34, 82); c.font = '600 50px "Rubik Variable", sans-serif'; c.fillText('19 км · снег', 34, 164); c.beginPath(); c.moveTo(440, 40); c.lineTo(478, 96); c.lineTo(454, 96); c.lineTo(454, 180); c.lineTo(426, 180); c.lineTo(426, 96); c.lineTo(402, 96); c.fill(); });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1), new THREE.MeshStandardMaterial({ map, roughness: 0.5 })); board.position.set(0, 2.22, 0.006); const poles = new THREE.Mesh(s.geometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 })); poles.castShadow = true;
  g.add(poles, board); g.position.set(x, h, y); g.rotation.y = -0.18; group.add(g);
}
